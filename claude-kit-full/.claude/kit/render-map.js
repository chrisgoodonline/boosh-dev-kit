#!/usr/bin/env node
// render-map.js: Claude team kit.
//
// Builds docs/architecture.html from docs/architecture.md (the map, plus its
// "## Main flow" section, shown in its own tab) and, if it exists,
// docs/threat-model.md (the security view). The .md files are the
// single source of truth; the .html is a generated view for humans. Never edit
// the .html by hand: change the .md and run this again.
//
//   node .claude/kit/render-map.js
//
// No dependencies. Reads two files, writes one. The page loads Mermaid (the
// diagram drawer) from a pinned version on the jsDelivr CDN when you open it,
// checked against its fingerprint (subresource integrity).

'use strict';
const fs = require('fs');
const path = require('path');

const MERMAID_URL = 'https://cdn.jsdelivr.net/npm/mermaid@11.4.1/dist/mermaid.min.js';
// Fingerprint of the genuine file: the browser refuses to run anything else.
// Change it only together with the version, after checking the new file.
const MERMAID_SRI = 'sha384-rbtjAdnIQE/aQJGEgXrVUlMibdfTSa4PQju4HDhN3sR2PmaKFzhEafuePsl9H/9I';

const root = process.cwd();
const archPath = path.join(root, 'docs', 'architecture.md');
const threatPath = path.join(root, 'docs', 'threat-model.md');
const outPath = path.join(root, 'docs', 'architecture.html');

if (!fs.existsSync(archPath)) {
  console.error('render-map: docs/architecture.md not found. Run map-it first.');
  process.exit(1);
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function inline(s) {
  let t = esc(s);
  t = t.replace(/`([^`]+)`/g, '<code>$1</code>');
  t = t.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  t = t.replace(/(^|[^*])\*([^*]+)\*/g, '$1<em>$2</em>');
  t = t.replace(/\[\[([^\]]+)\]\]/g, '$1');
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (m, txt, href) =>
    /^(https?:|\.{0,2}\/|[\w.-]+\.md)/.test(href) ? `<a href="${href}">${txt}</a>` : txt);
  return t;
}

// Small markdown renderer: headings, paragraphs, lists, tables, code blocks,
// task boxes. Mermaid blocks become diagrams. Enough for the kit's docs.
function render(md) {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out = [];
  let i = 0;
  let diagrams = 0;
  while (i < lines.length) {
    const line = lines[i];
    const fence = line.match(/^```(\w*)/);
    if (fence) {
      const lang = fence[1];
      const body = [];
      i++;
      while (i < lines.length && !/^```/.test(lines[i])) body.push(lines[i++]);
      i++;
      if (lang === 'mermaid') {
        diagrams++;
        out.push(`<div class="diagram"><div class="zoom"><button data-z="-1" title="Zoom out">−</button><button data-z="0" title="Reset">⟲</button><button data-z="1" title="Zoom in">+</button></div><div class="canvas"><pre class="mermaid">${esc(body.join('\n'))}</pre></div></div>`);
      } else {
        out.push(`<pre class="code">${esc(body.join('\n'))}</pre>`);
      }
      continue;
    }
    const h = line.match(/^(#{1,4})\s+(.*)/);
    if (h) { out.push(`<h${h[1].length}>${inline(h[2])}</h${h[1].length}>`); i++; continue; }
    if (/^\s*\|/.test(line)) {
      const rows = [];
      while (i < lines.length && /^\s*\|/.test(lines[i])) rows.push(lines[i++]);
      const cells = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
      const body = rows.filter((r) => !/^\s*\|[\s|:-]+\|\s*$/.test(r));
      const [head, ...rest] = body;
      out.push('<div class="table"><table><thead><tr>' + cells(head).map((c) => `<th>${inline(c)}</th>`).join('') +
        '</tr></thead><tbody>' + rest.map((r) => '<tr>' + cells(r).map((c) => `<td>${inline(c)}</td>`).join('') + '</tr>').join('') +
        '</tbody></table></div>');
      continue;
    }
    if (/^\s*([-*]|\d+\.)\s+/.test(line)) {
      const ordered = /^\s*\d+\./.test(line);
      const items = [];
      while (i < lines.length && (/^\s*([-*]|\d+\.)\s+/.test(lines[i]) || (/^\s{2,}\S/.test(lines[i]) && items.length))) {
        const l = lines[i++];
        if (/^\s*([-*]|\d+\.)\s+/.test(l)) items.push(l.replace(/^\s*([-*]|\d+\.)\s+/, ''));
        else items[items.length - 1] += ' ' + l.trim();
      }
      const tag = ordered ? 'ol' : 'ul';
      out.push(`<${tag}>` + items.map((it) => {
        const box = it.match(/^\[( |x|X)\]\s+(.*)/);
        return box ? `<li class="task"><span class="box">${box[1] === ' ' ? '☐' : '☑'}</span> ${inline(box[2])}</li>` : `<li>${inline(it)}</li>`;
      }).join('') + `</${tag}>`);
      continue;
    }
    if (!line.trim()) { i++; continue; }
    const para = [];
    while (i < lines.length && lines[i].trim() && !/^(```|#{1,4}\s|\s*\||\s*([-*]|\d+\.)\s)/.test(lines[i])) para.push(lines[i++]);
    out.push(`<p>${inline(para.join(' '))}</p>`);
  }
  return { html: out.join('\n'), diagrams };
}

// Split out the "## Main flow" section (up to the next "## " heading) so it
// gets its own tab. Fenced code is skipped when looking for headings.
function splitFlow(src) {
  const lines = src.split('\n');
  let start = -1, end = lines.length, fence = false;
  for (let k = 0; k < lines.length; k++) {
    if (/^```/.test(lines[k])) { fence = !fence; continue; }
    if (fence) continue;
    if (start < 0 && /^##\s+main flow\b/i.test(lines[k])) { start = k; continue; }
    if (start >= 0 && /^##\s/.test(lines[k])) { end = k; break; }
  }
  if (start < 0) return { rest: src, flow: null };
  return { rest: lines.slice(0, start).concat(lines.slice(end)).join('\n'), flow: lines.slice(start, end).join('\n') };
}
const archSrc = fs.readFileSync(archPath, 'utf8');
const parts = splitFlow(archSrc);
const arch = render(parts.rest);
const flow = parts.flow ? render(parts.flow) : null;
const hasThreat = fs.existsSync(threatPath);
const threat = hasThreat ? render(fs.readFileSync(threatPath, 'utf8')) : null;
const title = (archSrc.match(/^#\s+(.*)/m) || [, 'Architecture'])[1];
const stamp = new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';

const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="Claude team kit render-map.js">
<title>${esc(title)}</title>
<style>
:root{--bg:#f7f7f5;--card:#fff;--ink:#1d1d1f;--muted:#6b6b70;--line:#e3e3e0;--accent:#3b5bdb;--sec:#c92a2a}
@media (prefers-color-scheme:dark){:root{--bg:#141416;--card:#1c1c1f;--ink:#ececef;--muted:#9a9aa2;--line:#2e2e33;--accent:#7b93ff;--sec:#ff6b6b}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:15px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI",Inter,sans-serif}
header{position:sticky;top:0;z-index:2;background:var(--bg);border-bottom:1px solid var(--line);padding:14px 24px;display:flex;gap:16px;align-items:center;flex-wrap:wrap}
header h1{font-size:17px;margin:0;font-weight:650}header .note{color:var(--muted);font-size:12px;margin-left:auto}
.tabs{display:flex;gap:6px}.tabs button{border:1px solid var(--line);background:var(--card);color:var(--ink);padding:6px 14px;border-radius:999px;cursor:pointer;font:inherit;font-size:13px}
.tabs button.on{background:var(--accent);border-color:var(--accent);color:#fff}.tabs button.sec.on{background:var(--sec);border-color:var(--sec)}
main{max-width:1100px;margin:0 auto;padding:24px}section{display:none}section.on{display:block}
.card{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:8px 28px 24px}
h1{font-size:24px}h2{font-size:19px;margin-top:32px;padding-top:12px;border-top:1px solid var(--line)}h3{font-size:16px}
code{background:var(--bg);border:1px solid var(--line);border-radius:4px;padding:0 4px;font-size:.9em}
pre.code{background:var(--bg);border:1px solid var(--line);border-radius:8px;padding:12px;overflow:auto}
.table{overflow:auto}table{border-collapse:collapse;width:100%;font-size:14px;margin:8px 0}th,td{border:1px solid var(--line);padding:6px 10px;text-align:left;vertical-align:top}th{background:var(--bg)}
.diagram{position:relative;border:1px solid var(--line);border-radius:10px;background:var(--bg);margin:12px 0;overflow:auto;max-height:80vh}
.canvas{padding:16px;transform-origin:0 0}.zoom{position:sticky;top:8px;float:right;margin:8px;z-index:1;display:flex;gap:4px}
.zoom button{width:30px;height:30px;border-radius:8px;border:1px solid var(--line);background:var(--card);color:var(--ink);cursor:pointer}
pre.mermaid{margin:0;background:none;border:0;text-align:center}li.task{list-style:none;margin-left:-20px}.box{color:var(--muted)}
.empty{color:var(--muted);padding:24px}a{color:var(--accent)}
</style>
</head>
<body>
<header>
  <h1>${esc(title)}</h1>
  <div class="tabs">
    <button class="on" data-tab="flow">Main flow</button>
    <button data-tab="arch">Parts map</button>
    <button class="sec" data-tab="sec">Security view</button>
  </div>
  <div class="note">Generated ${stamp} from docs/architecture.md${hasThreat ? ' and docs/threat-model.md' : ''}. Edit those, not this page.</div>
</header>
<main>
  <section id="flow" class="on"><div class="card">${flow ? flow.html : '<p class="empty">No main flow yet. Add a <code>## Main flow</code> section with a sequence diagram to docs/architecture.md (run <code>map-it</code>), then render the map again.</p>'}</div></section>
  <section id="arch"><div class="card">${arch.html}</div></section>
  <section id="sec"><div class="card">${threat ? threat.html : '<p class="empty">No threat model yet. Run <code>secure-me</code>, then render the map again.</p>'}</div></section>
</main>
<script src="${MERMAID_URL}" integrity="${MERMAID_SRI}" crossorigin="anonymous"></script>
<script>
(function(){
  var dark = window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
  var ok = typeof mermaid !== 'undefined';
  if (ok) { mermaid.initialize({startOnLoad:false, securityLevel:'strict', theme: dark ? 'dark' : 'default'}); }
  var drawn = {};
  function draw(id){
    if (!ok || drawn[id]) return; drawn[id] = true;
    mermaid.run({nodes: document.querySelectorAll('#' + id + ' pre.mermaid')});
  }
  document.querySelectorAll('.tabs button').forEach(function(b){
    b.addEventListener('click', function(){
      document.querySelectorAll('.tabs button').forEach(function(x){x.classList.toggle('on', x===b)});
      document.querySelectorAll('section').forEach(function(s){s.classList.toggle('on', s.id===b.dataset.tab)});
      draw(b.dataset.tab);
    });
  });
  document.querySelectorAll('.diagram').forEach(function(d){
    var z = 1, c = d.querySelector('.canvas');
    d.querySelectorAll('.zoom button').forEach(function(b){
      b.addEventListener('click', function(){
        var s = +b.dataset.z; z = s === 0 ? 1 : Math.max(0.4, Math.min(3, z + s * 0.2));
        c.style.transform = 'scale(' + z + ')';
      });
    });
  });
  if (!ok) { document.querySelectorAll('pre.mermaid').forEach(function(p){ p.style.textAlign='left'; p.insertAdjacentHTML('beforebegin','<p class="empty">Diagram drawer could not load (offline, or the file failed its fingerprint check). Showing the diagram source.</p>'); }); }
  draw('flow');
})();
</script>
</body>
</html>
`;

fs.writeFileSync(outPath, page);
console.log(`render-map: wrote docs/architecture.html (${flow ? flow.diagrams : 0} in the main flow, ${arch.diagrams} in the parts map${hasThreat ? `, ${threat.diagrams} in the security view` : ', no threat model yet'}).`);
