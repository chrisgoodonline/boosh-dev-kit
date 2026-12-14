'use strict';
// ── team-guard.js: each banned pattern is blocked ────────────────────────────
//
// Drives the hook the way Claude Code does — the tool call as JSON on stdin,
// exit 2 and a reason on stderr to block, exit 0 to let it through — and the
// same check() directly for the cases where spawning adds nothing.
//
// It runs against a throwaway project and a throwaway home folder (made with
// mkdtemp, removed at the end), never the real ones.
//
//   node .claude/hooks/team-guard-test.js

const path = require('path');
const os = require('os');
const fs = require('fs');
const { spawnSync } = require('child_process');

const HOOK = path.join(__dirname, 'team-guard.js');
const Guard = require(HOOK);

const SCRATCH = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), 'team-guard-test-')));
const ROOT = path.join(SCRATCH, 'project');
const FAKE_HOME = path.join(SCRATCH, 'home');
fs.mkdirSync(path.join(ROOT, '.claude'), { recursive: true });
fs.mkdirSync(path.join(FAKE_HOME, '.claude'), { recursive: true });
fs.writeFileSync(path.join(ROOT, '.claude', 'guard.json'), JSON.stringify({
  protected: ['~/Library/Application Support/MyApp', 'data/live.db'],
}));
fs.writeFileSync(path.join(FAKE_HOME, '.claude', 'team-guard.json'), JSON.stringify({
  protected: ['~/Sites/client-live'],
}));

let pass = 0, fail = 0;
const failures = [];
function ok(name, got, want) {
  if (JSON.stringify(got) === JSON.stringify(want)) { pass++; return; }
  fail++;
  failures.push(`  ${name}\n     got:  ${JSON.stringify(got)}\n     want: ${JSON.stringify(want)}`);
}

/** The hook as Claude Code runs it: { code, stderr }. */
function run(command, cwd = ROOT) {
  const r = spawnSync(process.execPath, [HOOK], {
    input: JSON.stringify({ hook_event_name: 'PreToolUse', tool_name: 'Bash', tool_input: { command }, cwd }),
    env: { ...process.env, CLAUDE_PROJECT_DIR: ROOT, HOME: FAKE_HOME },
    encoding: 'utf8', timeout: 10000,
  });
  return { code: r.status, stderr: r.stderr || '' };
}
const blocked = (name, command) => {
  const r = run(command);
  ok(`blocked: ${name}`, [r.code, /^Blocked by team-guard \(\.claude\/hooks\/team-guard\.js\): ./.test(r.stderr)], [2, true]);
};
const allowed = (name, command) => ok(`allowed: ${name}`, run(command).code, 0);

// ── In-place edits, inline writers, redirects into the repo ──
blocked('sed -i', "sed -i '' 's/a/b/' renderer/app.js");
blocked('sed -i.bak', "sed -i.bak 's/a/b/' main.js");
blocked('sed -E -i', "sed -E -i 's/a/b/' main.js");
blocked('sed --in-place', "sed --in-place 's/a/b/' main.js");
blocked('perl -pi -e', "perl -pi -e 's/a/b/' main.js");
blocked('perl -i', "perl -i -pe 's/a/b/' main.js");
blocked('node -e that writes', `node -e "require('fs').writeFileSync('main.js', '')"`);
blocked('node -e that runs a command', `node -e "require('child_process').execSync('rm x')"`);
blocked('python3 -c that writes', `python3 -c "open('main.js', 'w').write('')"`);
blocked('python -c with os.remove', `python -c "import os; os.remove('main.js')"`);
blocked('a heredoc into the repo', "cat > notes.md <<'EOF'\nhello > world\nEOF");
blocked('> into the repo', 'echo x > renderer/app.js');
blocked('>> into the repo', 'echo x >> CHANGELOG.md');
blocked('2> into the repo', 'npm test 2> out.log');
blocked('&> into the repo', 'npm test &> out.log');
blocked('> with no space', 'echo x >main.js');
blocked('> into $HOME', 'echo x > "$HOME/x"');
blocked('tee into the repo', 'echo x | tee main.js');
blocked('tee -a into the repo', 'echo x | tee -a CHANGELOG.md');
blocked('after a cd', `cd ${ROOT} && echo x > main.js`);

// ── rm -r: only "${VAR:?}"-guarded ──
blocked('rm -rf on a literal path', 'rm -rf renderer');
blocked('rm -rf on a temp path written out', 'rm -rf /tmp/proj-x');
blocked('rm -rf on an unguarded variable', 'rm -rf "$T/x"');
blocked('rm -rf on ${T}', 'rm -rf "${T}/x"');
blocked('rm -rf on ${HOME:?}', 'rm -rf "${HOME:?}/x"');
blocked('rm -rf on ${PWD:?}', 'rm -rf "${PWD:?}"');
blocked('rm -rf with ..', 'rm -rf "${D:?}/../x"');
blocked('rm -fr', 'rm -fr node_modules');
blocked('rm -r', 'rm -r dist');
blocked('rm -R', 'rm -R dist');
blocked('rm -rf in a pipeline', 'ls && rm -rf dist');
blocked('rm -rf after sudo', 'sudo rm -rf dist');

// ── Processes ──
blocked('pkill', 'pkill -f electron');
blocked('killall', 'killall Electron');
blocked('kill by name', 'kill electron');
blocked('kill by port (lsof)', 'kill $(lsof -ti:9500)');
blocked('kill by port (xargs)', 'lsof -ti:9500 | xargs kill');
blocked('kill by name (pgrep)', 'kill $(pgrep -f vite)');
blocked('fuser -k', 'fuser -k 9500/tcp');

// ── Secrets, never touched in any project ──
blocked('the keychain', 'ls ~/Library/Keychains');
blocked('security', 'security find-generic-password -s "x Safe Storage"');
blocked('~/.ssh', 'cat ~/.ssh/id_ed25519');
blocked('~/.ssh, as $HOME', 'ls "$HOME/.ssh"');
blocked('~/.ssh, bare', 'ls ~/.ssh');
blocked('~/.aws', 'cat ~/.aws/credentials');
blocked('~/.config/gh', 'cat ~/.config/gh/hosts.yml');
blocked('~/.npmrc', 'cat ~/.npmrc');
blocked('~/.netrc', 'cat ${HOME}/.netrc');
blocked('gh auth token', 'gh auth token');
blocked('gh auth status -t', 'gh auth status -t');
blocked('a .env file', 'cat .env');
blocked('a .env.local file', 'grep KEY .env.local');
blocked('a .env file in a folder', 'cat apps/web/.env.production');
blocked('a .env file, written', 'echo X=1 >> .env');
blocked('printenv, everything', 'printenv');
blocked('env, everything', 'env');

// ── Protected paths, listed by the project and by the user ──
blocked('project-protected profile', 'ls ~/Library/Application\\ Support/MyApp');
blocked('project-protected, quoted $HOME', 'cat "$HOME/Library/Application Support/MyApp/prefs.json"');
blocked('project-protected, other case', 'ls ~/Library/Application\\ Support/mYapp');
blocked('project-protected file', 'sqlite3 data/live.db .tables');
blocked('user-protected folder', 'ls ~/Sites/client-live');

// ── npx and git, however spelled ──
blocked('npx without --no', 'npx electron-rebuild');
blocked('git push', 'git push origin main');
blocked('git -C . push', 'git -C . push');
blocked('git tag v1', 'git tag v1.2.0');
blocked('git tag -d', 'git tag -d v1.1.0');
blocked('git reset', 'git reset --hard HEAD');
blocked('git checkout', 'git checkout -- main.js');
blocked('git restore', 'git restore main.js');
blocked('git rebase', 'git rebase -i HEAD~3');
blocked('git stash', 'git stash');
blocked('git commit --amend', 'git commit --amend -m x');
blocked('git add -A', 'git add -A');
blocked('git add .', 'git add .');
blocked('git add -u', 'git add -u');
blocked('--force', 'git branch --force x');
blocked('git clean', 'git clean -fd');
blocked('git branch -D', 'git branch -D old');
blocked('git filter-branch', 'git filter-branch --tree-filter x');

// ── Packages: never installed by an agent, however it is spelled ──
blocked('npm install', 'npm install left-pad');
blocked('npm i', 'npm i');
blocked('npm add', 'npm add zod');
blocked('npm ci', 'npm ci');
blocked('npm isntall (typo alias)', 'npm isntall x');
blocked('npm update', 'npm update');
blocked('npm uninstall', 'npm uninstall x');
blocked('npm audit fix', 'npm audit fix --force');
blocked('npm exec (fetches like npx)', 'npm exec cowsay');
blocked('npm create', 'npm create astro@latest');
blocked('npm --prefix x install', 'npm --prefix app install');
blocked('pnpm (bare installs)', 'pnpm');
blocked('pnpm add', 'pnpm add -D vitest');
blocked('yarn (bare installs)', 'yarn');
blocked('yarn add', 'yarn add react');
blocked('bun add', 'bun add hono');
blocked('pip install', 'pip install requests');
blocked('python -m pip install', 'python3 -m pip install openai-whisper');
blocked('uv add', 'uv add numpy');
blocked('brew install', 'brew install whisper-cpp');
blocked('cargo install', 'cargo install ripgrep');
blocked('go install', 'go install x@latest');
blocked('install after cd', 'cd app && npm install');

// ── Publishing, deploying, remote servers: The user runs these ──
blocked('npm publish', 'npm publish --access public');
blocked('pnpm publish', 'pnpm publish');
blocked('vercel --prod', 'vercel --prod');
blocked('bare vercel (deploys)', 'vercel');
blocked('vercel deploy', 'vercel deploy');
blocked('netlify deploy', 'netlify deploy --prod');
blocked('wrangler deploy', 'npx --no wrangler deploy');
blocked('firebase deploy', 'firebase deploy --only hosting');
blocked('fly deploy', 'fly deploy');
blocked('terraform apply', 'terraform apply -auto-approve');
blocked('kubectl apply', 'kubectl apply -f k8s.yml');
blocked('docker push', 'docker push me/app:latest');
blocked('gh release', 'gh release create v1.0.0');
blocked('gh workflow run', 'gh workflow run build.yml');
blocked('gh pr merge', 'gh pr merge 12 --squash');
blocked('gh repo delete', 'gh repo delete me/x --yes');
blocked('gh secret set', 'gh secret set TOKEN');
blocked('gh api -X PATCH', 'gh api -X PATCH repos/me/x/releases/1');
blocked('gh api -f (a POST)', 'gh api repos/me/x/issues -f title=x');
blocked('ssh', 'ssh deploy@example.com "ls /var/www"');
blocked('ssh, after env', 'env TERM=xterm ssh host');
blocked('scp to a host', 'scp dist.zip deploy@example.com:/var/www/');
blocked('rsync to a host', 'rsync -av dist/ host:/var/www/');

// ── Ordinary work is let through ──
allowed('npm test', 'npm test');
allowed('npm run test:e2e', 'npm run test:e2e');
allowed('a test runner', 'node scripts/some-test.js');
allowed('a build, its output thrown away', 'npm run build >/dev/null');
allowed('2>/dev/null and 2>&1', 'node scripts/a-test.js 2>/dev/null | tail -1; npm test 2>&1 | tail -3');
allowed('git diff', 'git diff -- main.js');
allowed('git status, log, show', 'git status --short && git log --oneline -3 && git show --stat HEAD');
allowed('git add by name', 'git add main.js src/app.js');
allowed('git commit', 'git commit -m "A message"');
allowed('git tag, listing', 'git tag --points-at HEAD');
allowed('git tag -l', 'git tag -l "v1.*"');
allowed('a scratch rm -rf "${D:?}/x"', 'rm -rf "${D:?}/x"');
allowed('a scratch rm -rf ${T:?}', 'rm -rf "${T:?}"');
allowed('rm of one file', 'rm notes.tmp');
allowed('sed -n', "sed -n '1,20p' main.js");
allowed('grep with > in a pattern', `grep -n "a > b" main.js`);
allowed("grep with '->' quoted", "grep -n '->' renderer/app.js");
allowed('a heredoc body holding >', "node scripts/x-test.js <<'EOF'\n<p>a</p> > b\nEOF");
allowed('> into a scratch folder', `echo x > ${path.join(os.tmpdir(), 'team-scratch-x.txt')}`);
allowed('> into a scratch variable', 'echo x > "$S/out.txt"');
allowed('node -e that only reads', `node -e "console.log(require('./package.json').version)"`);
allowed('node --check', 'node --check renderer/app.js');
allowed('npx --no', 'npx --no vitest run');
allowed('kill a PID', 'kill 12345');
allowed('kill a group, with a signal', 'kill -TERM -12345');
allowed('kill -s TERM $PID', 'kill -s TERM $PID');
allowed('kill a job', 'kill %1');
allowed('an ordinary ls', 'ls scripts');
allowed('vercel --version', 'vercel --version');
allowed('vercel dev', 'vercel dev');
allowed('npm run build', 'npm run build');
allowed('npm ls', 'npm ls --depth=0');
allowed('npm view (security check)', 'npm view left-pad time --json');
allowed('npm outdated', 'npm outdated');
allowed('npm audit (read)', 'npm audit --omit=dev');
allowed('npm --version', 'npm --version');
allowed('pnpm run test', 'pnpm run test');
allowed('yarn test', 'yarn test');
allowed('pip list', 'pip list');
allowed('brew list', 'brew list');
allowed('gh pr view', 'gh pr view 12');
allowed('gh api, a read', 'gh api repos/me/x/releases');
allowed('gh run list', 'gh run list --limit 5');
allowed('docker build', 'docker build -t app .');
allowed('rsync between local folders', 'rsync -a dist/ "$S/copy/"');
allowed('git branch, listing', 'git branch --show-current');
allowed('.env.example is fine', 'cat .env.example');
allowed('one named variable', 'printenv NODE_ENV');
allowed('env setting a variable for a command', 'env NODE_ENV=test npm test');
allowed('gh auth status (no token)', 'gh auth status');
allowed('ssh the word, not the folder', 'grep -rn "ssh" docs');
allowed('Application Support, another app', 'ls ~/Library/Application\\ Support/SomethingElse');
allowed('a heredoc body naming .env', "node scripts/x-test.js <<'EOF'\nput the key in .env\nEOF");

// ── The hook's own edges ──
const bad = spawnSync(process.execPath, [HOOK], { input: 'not json', encoding: 'utf8' });
ok('unreadable input: blocked, not waved through', bad.status, 2);
const other = spawnSync(process.execPath, [HOOK], { input: JSON.stringify({ tool_name: 'Read', tool_input: {} }), encoding: 'utf8' });
ok('another tool: not its business', other.status, 0);
ok('check(): the reason is a sentence', typeof Guard.check('pkill x') === 'string', true);

ok('guard.json can only add: a missing one changes nothing', Guard.check('cat ~/.ssh/config', { project: path.join(SCRATCH, 'nowhere'), home: FAKE_HOME }) !== null, true);

fs.rmSync(SCRATCH, { recursive: true, force: true });
console.log(`team-guard: ${pass} passed, ${fail} failed`);
if (failures.length) console.log(failures.join('\n'));
process.exit(fail ? 1 : 0);
