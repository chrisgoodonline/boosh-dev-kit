#!/usr/bin/env node
'use strict';

// ── PreToolUse guard for Bash: the standing rules, enforced ──────────────────
//
// Claude Code runs this before every Bash command in this project
// (.claude/settings.json), and passes the call as JSON on stdin. Exit 2
// blocks the command; what is written to stderr is shown to Claude as the
// reason. Exit 0 lets it through to the ordinary permission rules, which
// still apply (manual mode: The user is asked).
//
// The standing rules, for any agent in any project:
//   - files are edited with the Edit tool, never sed -i / perl -i, never a
//     node -e / python -c that writes, never a shell redirect or tee into the
//     repo (scratch and mktemp folders are fine);
//   - rm -r only on a "${VAR:?}"-guarded path (a mktemp folder), never a
//     literal path, never $HOME / $PWD / the project;
//   - processes are stopped by their own PID or group, never by name or port;
//   - git push / reset / checkout / restore / rebase / stash / tag / --force /
//     commit --amend / add -A are never run by an agent (the user pushes and tags);
//   - npx only with --no (never fetch and run a package);
//   - secrets are never touched: the keychain, ~/.ssh, ~/.aws, ~/.gnupg,
//     ~/.config/gh, ~/.netrc, ~/.npmrc, .env files, `gh auth token`, a full
//     dump of the environment;
//   - plus each project's own protected paths (a real app profile, a token
//     file), listed in .claude/guard.json (and, optionally, ~/.claude/team-guard.json for
//     every project):
//       { "protected": ["~/Library/Application Support/MyApp", "data/live.db"] }
//     A guard.json can only add protections; the built-in ones always apply.
//
// It is a guard, not a sandbox: it reads the command as text. The permission
// deny list (git push, npm install, curl, …) sits beside it.
//
// team-guard-test.js (next to this file) drives it: node team-guard-test.js

const os = require('os');
const path = require('path');

// ── Reading the command ──────────────────────────────────────────────────────

/** The command with heredoc bodies removed (their text is data, not shell). */
function withoutHeredocBodies(cmd) {
  const lines = cmd.split('\n');
  const out = [];
  let end = null;
  for (const line of lines) {
    if (end !== null) { if (line.trim() === end) end = null; continue; }
    out.push(line);
    const m = /<<-?\s*(['"]?)([A-Za-z_][A-Za-z0-9_]*)\1/.exec(line);
    if (m) end = m[2];
  }
  return out.join('\n');
}

/**
 * Shell-ish words, split on whitespace and on ; && || | outside quotes. Each
 * word keeps its raw spelling (quotes included) and its unquoted text.
 * Returns segments: arrays of { raw, text } — one segment per simple command.
 */
function segments(cmd) {
  const segs = [[]];
  let raw = '', text = '', quote = null, any = false;
  const flush = () => { if (any) segs[segs.length - 1].push({ raw, text }); raw = ''; text = ''; any = false; };
  for (let i = 0; i < cmd.length; i++) {
    const c = cmd[i];
    if (quote) {
      raw += c;
      if (c === quote) { quote = null; continue; }
      if (c === '\\' && quote === '"' && i + 1 < cmd.length) { raw += cmd[++i]; text += cmd[i]; continue; }
      text += c;
      continue;
    }
    if (c === "'" || c === '"') { quote = c; raw += c; any = true; continue; }
    if (c === '\\' && i + 1 < cmd.length) { raw += c + cmd[i + 1]; text += cmd[++i]; any = true; continue; }
    if (/\s/.test(c)) { flush(); if (c === '\n') segs.push([]); continue; }
    if (c === ';' || c === '|' || c === '&' || c === '(' || c === ')' || c === '`') {
      flush();
      // A redirect's & (2>&1, &>) stays with its word.
      if (c === '&' && (cmd[i - 1] === '>' || cmd[i + 1] === '>')) { raw += c; text += c; any = true; continue; }
      segs.push([]);
      continue;
    }
    raw += c; text += c; any = true;
  }
  flush();
  return segs.filter(s => s.length);
}

/** The command words of a segment, after any VAR=value assignments and sudo/env/command/exec/xargs. */
function commandWords(seg) {
  let i = 0, moved = true;
  while (moved) {
    moved = false;
    while (i < seg.length && /^[A-Za-z_][A-Za-z0-9_]*=/.test(seg[i].text)) { i++; moved = true; }
    while (i < seg.length && /^(sudo|env|command|exec|nohup|time|xargs|nice|timeout)$/.test(path.basename(seg[i].text))) {
      const w = path.basename(seg[i].text);
      i++; moved = true;
      while (i < seg.length && /^-/.test(seg[i].text)) i++;
      if (w === 'timeout' && i < seg.length && /^[0-9.]+[smhd]?$/.test(seg[i].text)) i++;
    }
  }
  return seg.slice(i);
}

// ── Where a path is ──────────────────────────────────────────────────────────

const HOME = os.homedir();
const SCRATCH_ROOTS = [os.tmpdir(), '/tmp', '/private/tmp', '/var/folders', '/private/var/folders']
  .filter(Boolean).map(p => path.resolve(p));

function inside(parent, child) {
  const rel = path.relative(parent, child);
  return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel));
}

/** A literal path, resolved against `cwd`; null when it depends on a variable or a glob of $(). */
function literalPath(text, cwd) {
  if (/[$`]/.test(text)) return null;
  const expanded = text.startsWith('~/') ? path.join(HOME, text.slice(2)) : text === '~' ? HOME : text;
  return path.resolve(cwd, expanded);
}

const isScratch = p => SCRATCH_ROOTS.some(r => inside(r, p));
const SPECIAL_SINKS = new Set(['/dev/null', '/dev/stdout', '/dev/stderr', '/dev/tty']);

// Variables that never name a scratch folder.
const NOT_SCRATCH_VARS = /^(HOME|PWD|OLDPWD|USER|CLAUDE_PROJECT_DIR|PROJECT|REPO|ROOT)$/;

// ── The rules ────────────────────────────────────────────────────────────────

const WRITE_API = /\b(writeFile|writeFileSync|appendFile|appendFileSync|createWriteStream|copyFile|copyFileSync|rename|renameSync|unlink|unlinkSync|rmSync|rmdirSync|truncate|truncateSync|mkdir|mkdirSync|symlink|symlinkSync|child_process|execSync|spawnSync|open\s*\([^)]*['"][wax+]|os\.(system|remove|rename|replace)|shutil\.|subprocess|\.write\s*\(|write_text|write_bytes)\b/;

// ── Secrets and protected paths ──────────────────────────────────────────────

/**
 * A command (or a listed path) in one spelling: ~ and $HOME expanded, an
 * escaped or %20 space as a plain space, quotes dropped, lower case.
 */
function normalise(s, home = HOME) {
  return String(s)
    .replace(/\\ /g, ' ').replace(/%20/g, ' ')
    .replace(/["']/g, '')
    .replace(/\$\{HOME\}|\$HOME\b/g, home)
    .replace(/(^|[\s=:(])~(?=\/|$|\s)/g, `$1${home}`)
    .toLowerCase();
}

// Secrets in the home folder, never touched by any agent in any project.
const HOME_SECRETS = ['.ssh', '.aws', '.gnupg', '.config/gh', '.netrc', '.npmrc', '.docker/config.json', '.kube/config', '.azure', '.config/gcloud'];

/** The protected paths listed in a guard.json; [] when there is none or it does not read. */
function listedProtected(file) {
  try {
    const list = JSON.parse(require('fs').readFileSync(file, 'utf8')).protected;
    return Array.isArray(list) ? list.filter(p => typeof p === 'string' && p.trim().length >= 3) : [];
  } catch { return []; }
}

/** The project's and the user's protected paths. */
function protectedPaths(project, home = HOME) {
  return [
    ...listedProtected(path.join(project, '.claude', 'guard.json')),
    ...listedProtected(path.join(home, '.claude', 'team-guard.json')),
  ];
}

/** A .env file that holds real values (not .env.example / .sample / .template / .dist). */
const isEnvFile = text => {
  const b = path.basename(text);
  return /^\.env(\..+)?$/i.test(b) && !/\.(example|sample|template|dist|defaults)$/i.test(b);
};

/** Why this command touches a secret or a protected path, or null. */
function secretReason(cmd, segs, { project, home = HOME, extra = [] }) {
  const flat = normalise(cmd, home);
  if (/\bkeychains?\b|login\.keychain|\.keychain-db\b/.test(flat)) return 'the keychain is never touched.';
  const h = normalise(home, home);
  for (const s of HOME_SECRETS) {
    const esc = `${h}/${s}`.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`${esc}(?=$|[\\s/;|&)])`).test(flat)) {
      return `~/${s} holds credentials and is never touched.`;
    }
  }
  for (const listed of [...protectedPaths(project, home), ...extra]) {
    const p = normalise(listed, home).replace(/\/+$/, '');
    if (p && flat.includes(p)) return `${listed} is protected for this project (.claude/guard.json) and is never touched.`;
  }
  for (const seg of segs) {
    const words = commandWords(seg);
    const first = seg[0] && path.basename(seg[0].text);
    // A bare `env` or `printenv` prints every variable, tokens included.
    if (!words.length && first === 'env') return 'a full dump of the environment shows tokens: print one named variable that is not a secret.';
    if (!words.length) continue;
    const name = path.basename(words[0].text);
    const args = words.slice(1).map(w => w.text);
    if (name === 'security') return 'the keychain is never touched (security).';
    if (name === 'printenv' && !args.length) return 'a full dump of the environment shows tokens: print one named variable that is not a secret.';
    if (name === 'gh' && args[0] === 'auth' && (args[1] === 'token' || args.some(a => a === '--show-token' || a === '-t'))) {
      return 'gh auth token prints the GitHub token: never shown or copied.';
    }
    const envWord = words.slice(1).find(w => isEnvFile(w.text.replace(/^[<>]+/, '')));
    if (envWord) return `${envWord.text} holds real secrets and is never read or written by an agent: ask the user.`;
  }
  return null;
}

/**
 * Why this command is blocked, or null. `cwd` resolves relative paths;
 * `project` is the repo the rules protect.
 */
function check(command, { cwd = process.cwd(), project = cwd, home = HOME, extraProtected = [] } = {}) {
  const cmd = String(command || '');
  const shell = withoutHeredocBodies(cmd);
  const segs = segments(shell);
  const projectReal = path.resolve(project);
  // A scratch folder inside the project is still scratch; a project that itself
  // lives under a temp folder is still the project.
  const inRepo = p => inside(projectReal, p) && (isScratch(projectReal) || !isScratch(p));

  // Secrets and protected paths, anywhere in the command (heredoc text included).
  const secret = secretReason(cmd, segs, { project: projectReal, home, extra: extraProtected });
  if (secret) return secret;

  for (const seg of segs) {
    let words = commandWords(seg);
    if (!words.length) continue;
    // npx --no <bin> / bunx / pnpm exec: the rules below apply to <bin> as well.
    const runner = path.basename(words[0].text);
    if (runner === 'npx' && !words.slice(1).some(w => w.text === '--no' || w.text === '--no-install')) {
      return 'npx without --no could download and run a package: use npx --no <bin>.';
    }
    if (runner === 'bunx' || (runner === 'pnpm' && words[1] && words[1].text === 'dlx') || (runner === 'yarn' && words[1] && words[1].text === 'dlx')) {
      return `${runner} ${runner === 'bunx' ? '' : 'dlx '}downloads and runs a package: run the installed bin instead.`;
    }
    if (runner === 'npx' || (runner === 'pnpm' && words[1] && words[1].text === 'exec')) {
      let k = runner === 'npx' ? 1 : 2;
      while (k < words.length && /^-/.test(words[k].text)) k++;
      if (k < words.length) words = words.slice(k);
    }
    const name = path.basename(words[0].text);
    const args = words.slice(1).map(w => w.text);

    // In-place edits.
    if (name === 'sed' && args.some(a => /^-[a-zA-Z]*i/.test(a) || /^--in-place/.test(a))) return 'sed -i edits a file in place: use the Edit tool.';
    if (name === 'perl' && args.some(a => /^-[a-zA-Z]*i/.test(a))) return 'perl -i edits a file in place: use the Edit tool.';

    // Inline programs that write.
    if (name === 'node' || name === 'nodejs') {
      const i = args.findIndex(a => a === '-e' || a === '--eval' || a === '-p' || a === '--print');
      if (i >= 0 && WRITE_API.test(args[i + 1] || '')) return 'node -e that writes or runs commands: edit files with the Edit tool.';
    }
    if (/^python[0-9.]*$/.test(name)) {
      const i = args.indexOf('-c');
      if (i >= 0 && WRITE_API.test(args[i + 1] || '')) return 'python -c that writes or runs commands: edit files with the Edit tool.';
    }

    // tee into the repo.
    if (name === 'tee') {
      for (const a of args.filter(a => !a.startsWith('-'))) {
        const p = literalPath(a, cwd);
        if (p && inRepo(p)) return `tee into the repo (${a}): use the Edit or Write tool.`;
      }
    }

    // rm -r: only a "${VAR:?}"-guarded scratch path.
    if (name === 'rm' && args.some(a => /^-[a-zA-Z]*[rR]/.test(a) || a === '--recursive')) {
      const targets = words.slice(1).filter(w => !/^-/.test(w.text) && w.text !== '--');
      if (!targets.length) return 'rm -r with no target.';
      for (const t of targets) {
        const m = /^"?\$\{([A-Za-z_][A-Za-z0-9_]*):\?[^}]*\}/.exec(t.raw);
        if (!m) return `rm -r on ${t.raw}: only a "\${VAR:?}"-guarded scratch path (from mktemp) may be removed.`;
        if (NOT_SCRATCH_VARS.test(m[1])) return `rm -r on \${${m[1]}}: that is never a scratch folder.`;
        if (/(^|\/)\.\.(\/|$)/.test(t.text)) return `rm -r on ${t.raw}: no .. in a removed path.`;
      }
    }

    // Processes: by their own PID or group only.
    if (name === 'pkill' || name === 'killall') return `${name} stops processes by name: stop only your own, by PID or group.`;
    if (name === 'fuser' && args.some(a => /^-[a-zA-Z]*k/.test(a))) return 'fuser -k stops processes by port: stop only your own, by PID or group.';
    if (name === 'kill') {
      // A PID, a group (-PID), a job (%1), a $VAR holding one, or a signal.
      const fine = a => /^-?[0-9]+$/.test(a) || /^%/.test(a) || /^\$\{?[A-Za-z_]/.test(a)
        || /^-([A-Z]+[0-9]*|SIG[A-Z]+)$/.test(a) || a === '-s' || a === '-l' || a === '--';
      for (let j = 0; j < args.length; j++) {
        if (args[j] === '-s') { j++; continue; }                     // -s SIGNAL
        if (!fine(args[j])) return `kill ${args[j]}: stop only your own processes, by PID or group.`;
      }
    }

    // npx only with --no: never fetch and run a package (`npx --no <bin>` runs the installed one).
    if (name === 'npx' && !args.includes('--no') && !args.includes('--no-install')) {
      return 'npx without --no could download and run a package: use npx --no <bin>.';
    }

    // Installing, upgrading or removing packages: never by an agent. The main session
    // brings it to the user with security's check (7 days old, install scripts
    // read), and the user runs it.
    {
      // The first word that is not a flag or a flag's value (npm --prefix app install).
      const VALUE_FLAGS = /^(--prefix|-C|--dir|--cwd|-w|--workspace|--filter|-F|--cache|--registry|--userconfig|--global-style)$/;
      let a0 = '';
      for (let k = 0; k < args.length; k++) {
        if (VALUE_FLAGS.test(args[k])) { k++; continue; }
        if (!args[k].startsWith('-')) { a0 = args[k]; break; }
      }
      const NPM = /^(install|i|in|ins|inst|insta|instal|isnt|isnta|isntal|isntall|add|ci|clean-install|ic|install-clean|isntall-clean|install-test|it|install-ci-test|cit|update|up|upgrade|udpate|uninstall|unlink|un|remove|rm|r|link|ln|dedupe|ddp|prune|rebuild|rb|exec|x|create|init)$/;
      const viaPythonPip = /^python[0-9.]*$/.test(name) && args[0] === '-m' && /^(pip|pip3|ensurepip)$/.test(args[1] || '') && /^(install|uninstall|download)$/.test(args[2] || '');
      const installs =
        (name === 'npm' && (NPM.test(a0) || (a0 === 'audit' && args.includes('fix')))) ||
        (name === 'pnpm' && (a0 === '' || /^(install|i|add|update|up|upgrade|remove|rm|un|uninstall|link|ln|import|rebuild|rb|fetch|create|patch-commit|approve-builds)$/.test(a0))) ||
        (name === 'yarn' && (a0 === '' || /^(install|add|upgrade|up|remove|link|unlink|create|import|set)$/.test(a0))) ||
        (name === 'bun' && /^(install|i|add|a|remove|rm|update|link|create|x|pm)$/.test(a0)) ||
        (/^(pip|pip3|pipx)$/.test(name) && /^(install|uninstall|download|inject|upgrade|reinstall)$/.test(a0)) ||
        viaPythonPip ||
        (name === 'uv' && (/^(add|remove|sync|lock|tool)$/.test(a0) || (a0 === 'pip' && /^(install|uninstall|sync)$/.test(args[1] || '')))) ||
        (name === 'brew' && /^(install|reinstall|upgrade|uninstall|remove|rm|tap|untap|bundle|link)$/.test(a0)) ||
        (/^(port|apt|apt-get|dnf|yum)$/.test(name) && /^(install|upgrade|remove|selfupdate)$/.test(a0)) ||
        (name === 'cargo' && /^(install|add|remove|update|uninstall)$/.test(a0)) ||
        (name === 'go' && /^(install|get)$/.test(a0)) ||
        (/^(gem|bundle)$/.test(name) && /^(install|update|add)$/.test(a0)) ||
        (name === 'composer' && /^(require|install|update|remove)$/.test(a0)) ||
        (/^(corepack)$/.test(name) && /^(enable|install|use|prepare)$/.test(a0));
      if (installs) {
        return `${name} ${a0 || '(install)'}: packages are never installed, upgraded or removed by an agent. The main session asks the user first, with security's check (out at least 7 days, install scripts read), and the user runs it.`;
      }
    }

    // Publishing, deploying, remote servers: The user runs these, one command at a time.
    const sub0 = args.find(a => !a.startsWith('-')) || '';
    const deploy =
      (/^(npm|pnpm|yarn|bun)$/.test(name) && /^(publish|unpublish|deprecate|dist-tag|owner|token|login|adduser)$/.test(sub0)) ||
      (name === 'vercel' && (sub0 === 'deploy' || (sub0 === '' && !args.some(a => /^(-v|--version|-h|--help)$/.test(a))) || /^(promote|rollback|remove|rm|env|secrets?)$/.test(sub0) || args.includes('--prod'))) ||
      (name === 'netlify' && /^(deploy|env:set|env:unset|sites:delete)$/.test(sub0)) ||
      (/^(wrangler|firebase|fly|flyctl|railway|heroku|amplify|sst|serverless|sls|eb|cdk|pulumi)$/.test(name) && /^(deploy|publish|up|destroy|remove|delete|secret|secrets|apply|release|rollback)$/.test(sub0)) ||
      (/^(terraform|tofu)$/.test(name) && /^(apply|destroy|import|state)$/.test(sub0)) ||
      (/^(kubectl|helm)$/.test(name) && /^(apply|create|delete|replace|patch|scale|rollout|install|upgrade|uninstall|edit|exec)$/.test(sub0)) ||
      (/^(docker|podman)$/.test(name) && /^(push|login)$/.test(sub0)) ||
      (name === 'gh' && /^(release|workflow|secret|variable|ssh-key|gpg-key)$/.test(sub0)) ||
      (name === 'gh' && sub0 === 'pr' && /^(merge|close)$/.test(args[1] || '')) ||
      (name === 'gh' && sub0 === 'repo' && /^(delete|archive|rename|edit|create)$/.test(args[1] || '')) ||
      (name === 'gh' && sub0 === 'api' && args.some(a => /^(-X|--method)$/.test(a) || /^-X[A-Z]/.test(a) || /^--method=/.test(a) || /^(-f|-F|--field|--raw-field|--input)$/.test(a)));
    if (deploy) return `${name} ${sub0}: publishing, deploying and changing remote services is done by the user. Claude gives them the command.`;
    if (name === 'ssh' || name === 'mosh' || name === 'sftp') return `${name}: remote servers are reached by the user, not an agent. Claude gives them the command and what to look for.`;
    if ((name === 'scp' || name === 'rsync') && args.some(a => /^[^/\s-][^\s/]*:/.test(a) || /^rsync:\/\//.test(a))) return `${name} to or from a remote host is run by the user.`;

    // git, however it is spelled (git -C dir push …): a backstop for the deny list,
    // which matches command text and so not `git -C . push`.
    if (name === 'git') {
      let j = 0;
      while (j < args.length && /^-/.test(args[j])) { if (/^-[Cc]$/.test(args[j]) || /^--(git-dir|work-tree|namespace)$/.test(args[j])) j++; j++; }
      const sub = args[j], rest = args.slice(j + 1);
      if (['push', 'reset', 'checkout', 'restore', 'rebase', 'stash', 'clean', 'filter-branch', 'filter-repo', 'update-ref', 'reflog'].includes(sub)) return `git ${sub} is not run by an agent here.`;
      if (sub === 'branch' && rest.some(a => a === '-D' || a === '-d' || a === '--delete' || a === '-M' || a === '-m' || a === '--move')) return 'git branch delete / rename is not run by an agent here.';
      // Listing tags (git tag, git tag -l / --list …) reads; anything else makes, moves or deletes one.
      if (sub === 'tag' && rest.length && !/^(-l|--list|--points-at|--contains|--no-contains|--merged|--no-merged|-n[0-9]*|--sort=.*|--format=.*)$/.test(rest[0])) {
        return 'git tag (making, moving or deleting a tag) is not run by an agent here.';
      }
      if (sub === 'commit' && rest.includes('--amend')) return 'git commit --amend rewrites a commit: make a new one.';
      if (sub === 'add' && rest.some(a => a === '-A' || a === '--all' || a === '.' || a === ':/' || a === '-u')) return 'git add by name only, never -A, -u or .';
      if (rest.some(a => /^--force/.test(a))) return `git ${sub} --force is not run by an agent here.`;
    }
  }
  // kill fed by lsof / pgrep / ps: by port or by name.
  if (/\b(lsof|pgrep|pidof)\b[\s\S]*\bkill\b|\bkill\b[^\n]*\$\((\s*)(lsof|pgrep|pidof)\b|\bxargs\s+(-\S+\s+)*kill\b/.test(shell)) {
    return 'kill by port or name (lsof / pgrep): stop only your own processes, by PID or group.';
  }

  // Redirects (> and >>, also &> and N>) into the repo.
  for (const seg of segs) {
    for (let i = 0; i < seg.length; i++) {
      const w = seg[i].text;
      const m = /^(?:[0-9]*|&)(>>?|>\|)(.*)$/.exec(w);
      if (!m || w.startsWith('>&') || /^[0-9]*>&/.test(w)) continue;
      const target = m[2] || (seg[i + 1] && seg[i + 1].text) || '';
      if (!target || target.startsWith('&')) continue;
      if (SPECIAL_SINKS.has(target)) continue;
      const p = literalPath(target, cwd);
      if (p === null) {
        const v = /^\$\{?([A-Za-z_][A-Za-z0-9_]*)/.exec(target);
        if (v && NOT_SCRATCH_VARS.test(v[1])) return `a redirect into \$${v[1]} (${target}): use the Edit or Write tool.`;
        continue;
      }
      if (inRepo(p)) return `a redirect into the repo (${target}): use the Edit or Write tool.`;
    }
  }
  return null;
}

module.exports = { check, segments, withoutHeredocBodies, normalise };

if (require.main === module) {
  let input = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', d => { input += d; });
  process.stdin.on('end', () => {
    let call;
    try { call = JSON.parse(input); } catch {
      process.stderr.write('team-guard: could not read the tool call, so the command was not run.\n');
      process.exit(2);
    }
    if (!call || call.tool_name !== 'Bash') process.exit(0);
    const command = call.tool_input && call.tool_input.command;
    const cwd = call.cwd || process.cwd();
    const project = process.env.CLAUDE_PROJECT_DIR || cwd;
    const why = check(command, { cwd, project });
    if (why) {
      process.stderr.write(`Blocked by team-guard (.claude/hooks/team-guard.js): ${why} If this step is really needed, Claude explains it to the user and the user runs it.\n`);
      process.exit(2);
    }
    process.exit(0);
  });
}
