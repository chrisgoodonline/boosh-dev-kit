#!/usr/bin/env node
// render-map.js: DBC Secure Dev Kit.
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
//
// What it does to the diagrams, so they draw cleanly and read at a glance:
// - In sequence diagrams, a ";" ends a line for Mermaid and breaks the whole
//   diagram, so it is written as "#59;" (which still shows as ";").
// - Flowchart parts are coloured by their shape: ([person]), [part],
//   [(stored data)], {{outside service}}. Mark AI parts with :::ai and
//   hostile actors or zones with :::hostile (see map-it and secure-me).
// - An id called "end" breaks Mermaid: it is reported here as a warning.
// - If a diagram still can't be drawn, the page says which line is wrong
//   instead of showing Mermaid's bomb.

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

// Get a Mermaid block ready to draw (see the notes at the top).
const warnings = [];
function prepDiagram(src, where) {
  const lines = src.split('\n');
  const first = (lines.find((l) => l.trim() && !/^\s*%%/.test(l)) || '').trim();
  if (/^sequenceDiagram\b/.test(first)) {
    lines.forEach((l, n) => {
      if (/^\s*(participant|actor)\s+end\b/i.test(l)) warnings.push(`${where}: a participant is called "end", which Mermaid can't draw. Rename it (for example "finish").`);
      if (/^\s*%%/.test(l)) return;
      lines[n] = l.replace(/(#\w+;)|;/g, (m, ent) => ent || '#59;');
    });
    return { text: lines.join('\n'), flowchart: false };
  }
  if (!/^(flowchart|graph)\b/.test(first)) return { text: src, flowchart: false };
  // Brackets inside a label end the label early and break the diagram, so
  // quote any arrow label |...| or box label [...] that contains them.
  lines.forEach((l, n) => {
    if (/^\s*%%/.test(l)) return;
    lines[n] = l
      .replace(/\|([^|"]*[[\]{}()][^|"]*)\|/g, '|"$1"|')
      .replace(/([\w-])\[(?![(/\\"])([^\]"]*[(){}][^\]"]*)\](?!\))/g, '$1["$2"]');
  });
  // Colour each part by its shape, unless it already has a class.
  const shapes = { '([': 'person', '[(': 'store', '{{': 'ext', '[': 'part' };
  const found = {}, classed = new Set();
  for (const l of lines) {
    if (/^\s*%%/.test(l)) continue;
    const c = l.match(/^\s*class\s+([\w,\s-]+?)\s+\w+\s*;?\s*$/);
    if (c) c[1].split(',').forEach((id) => classed.add(id.trim()));
    // A part marked by hand (id[Label]:::ai) keeps its own class.
    for (const m of l.matchAll(/([A-Za-z_][\w-]*)\s*(\(\[.*?\]\)|\[\(.*?\)\]|\{\{.*?\}\}|\[.*?\]|\(.*?\))?:::\w+/g)) classed.add(m[1]);
    if (/^\s*(subgraph|class|classDef|style|linkStyle)\b/.test(l)) continue;
    // Leave out arrow labels and quoted text, so words in them aren't read as parts.
    const scan = l.replace(/\|[^|]*\|/g, ' ').replace(/"[^"]*"/g, '""');
    for (const m of scan.matchAll(/(^|[\s&>-])([A-Za-z_][\w-]*)\s*(\(\[|\[\(|\{\{|\[(?![(/\\]))/g)) {
      const id = m[2];
      if (/^end$/i.test(id)) { warnings.push(`${where}: a part has the id "end", which Mermaid can't draw. Rename it (for example "finish").`); continue; }
      if (!found[id]) found[id] = shapes[m[3]];
    }
  }
  const groups = {};
  for (const [id, cls] of Object.entries(found)) if (!classed.has(id)) (groups[cls] = groups[cls] || []).push(id);
  const add = Object.entries(groups).map(([cls, ids]) => `  class ${ids.join(',')} ${cls}`);
  return { text: lines.concat(add).join('\n'), flowchart: true };
}

const KEY = '<div class="key"><span class="k person">Person</span><span class="k part">Part of the app</span><span class="k store">Stored data</span><span class="k ext">Outside service</span><span class="k ai">AI part</span><span class="k hostile">Hostile</span><span class="k zone">Trust zone</span></div>';

// Small markdown renderer: headings, paragraphs, lists, tables, code blocks,
// task boxes. Mermaid blocks become diagrams. Enough for the kit's docs.
function render(md, where) {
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
        const d = prepDiagram(body.join('\n'), `${where}, diagram ${diagrams}`);
        out.push(`<div class="diagram"><div class="zoom"><button data-z="-1" title="Zoom out">−</button><button data-z="0" title="Fit">⟲</button><button data-z="1" title="Zoom in">+</button></div><div class="canvas"><pre class="mermaid">${esc(d.text)}</pre></div></div>${d.flowchart ? KEY : ''}`);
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
const arch = render(parts.rest, 'docs/architecture.md, Parts map');
const flow = parts.flow ? render(parts.flow, 'docs/architecture.md, Main flow') : null;
const hasThreat = fs.existsSync(threatPath);
const threat = hasThreat ? render(fs.readFileSync(threatPath, 'utf8'), 'docs/threat-model.md') : null;
const title = (archSrc.match(/^#\s+(.*)/m) || [, 'Architecture'])[1];
const stamp = new Date().toISOString().replace('T', ' ').slice(0, 16) + ' UTC';

const page = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="generator" content="DBC Secure Dev Kit render-map.js">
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
.key{display:flex;flex-wrap:wrap;gap:6px 14px;font-size:12px;color:var(--muted);margin:-4px 0 16px}
.k{display:inline-flex;align-items:center;gap:6px}.k::before{content:"";width:14px;height:10px;border-radius:3px;border:1.5px solid}
.k.person::before{background:var(--person-f);border-color:var(--person-s);border-radius:6px}.k.part::before{background:var(--part-f);border-color:var(--part-s)}
.k.store::before{background:var(--store-f);border-color:var(--store-s)}.k.ext::before{background:var(--ext-f);border-color:var(--ext-s)}
.k.ai::before{background:var(--ai-f);border-color:var(--ai-s)}.k.hostile::before{background:var(--hostile-f);border-color:var(--hostile-s);border-style:dashed}
.k.zone::before{background:transparent;border-color:var(--muted);border-style:dashed}
.broken{border:1px solid var(--sec);border-radius:10px;padding:12px 16px;background:var(--card)}.broken p{margin:4px 0}
.broken pre{white-space:pre-wrap;font-size:12px;background:var(--bg);border-radius:6px;padding:8px;margin:6px 0 0}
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
  // One palette for the diagrams and their key: [fill, stroke] for each kind of part.
  var P = dark ? {
    ink:'#ececef', line:'#8a8a92', zone:'#77777f',
    person:['#10273d','#4dabf7'], part:['#25262b','#adb5bd'], store:['#2c2e33','#868e96'],
    ext:['#3a2410','#ff922b'], ai:['#2a1f4d','#9775fa'], hostile:['#3b1414','#ff6b6b']
  } : {
    ink:'#1d1d1f', line:'#6b6b70', zone:'#9a9aa2',
    person:['#e7f5ff','#1c7ed6'], part:['#ffffff','#495057'], store:['#f1f3f5','#868e96'],
    ext:['#fff4e6','#e8590c'], ai:['#f3f0ff','#7048e8'], hostile:['#fff5f5','#e03131']
  };
  var defs = '';
  ['person','part','store','ext','ai','hostile'].forEach(function(k){
    document.documentElement.style.setProperty('--' + k + '-f', P[k][0]);
    document.documentElement.style.setProperty('--' + k + '-s', P[k][1]);
    defs += '\\n  classDef ' + k + ' fill:' + P[k][0] + ',stroke:' + P[k][1] + ',stroke-width:1.5px,color:' + P.ink +
      (k === 'hostile' ? ',stroke-dasharray:5 3' : '');
  });
  if (ok) {
    mermaid.initialize({
      startOnLoad:false, securityLevel:'strict', theme:'base',
      themeVariables:{
        darkMode:dark, fontFamily:'-apple-system,BlinkMacSystemFont,"Segoe UI",Inter,sans-serif', fontSize:'14px',
        background:'transparent', primaryColor:P.part[0], primaryBorderColor:P.part[1], primaryTextColor:P.ink,
        lineColor:P.line, textColor:P.ink, clusterBkg:'transparent', clusterBorder:P.zone,
        edgeLabelBackground:dark ? '#1c1c1f' : '#ffffff', actorBkg:P.part[0], actorBorder:P.part[1],
        actorTextColor:P.ink, signalColor:P.line, signalTextColor:P.ink, noteBkgColor:P.store[0],
        noteBorderColor:P.store[1], noteTextColor:P.ink, labelBoxBkgColor:P.store[0], labelBoxBorderColor:P.store[1]
      },
      themeCSS:'.cluster rect{stroke-dasharray:6 4;rx:12px;ry:12px;stroke-width:1.5px}.cluster-label{font-weight:600}.node rect,.node polygon,.node path{rx:6px;ry:6px}',
      flowchart:{curve:'basis', nodeSpacing:45, rankSpacing:60, padding:14, wrappingWidth:180},
      sequence:{mirrorActors:false, messageAlign:'center', actorMargin:60, wrap:true}
    });
  }
  function esc(s){ return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
  var drawn = {};
  async function draw(id){
    if (!ok || drawn[id]) return; drawn[id] = true;
    var good = [];
    for (var p of document.querySelectorAll('#' + id + ' pre.mermaid')) {
      var src = p.textContent;
      if (/^\\s*(%%[^\\n]*\\n\\s*)*(flowchart|graph)\\b/.test(src)) src += defs;
      try {
        await mermaid.parse(src);
        p.textContent = src;
        good.push(p);
      } catch (e) {
        var msg = String((e && e.message) || e);
        var line = (msg.match(/line (\\d+)/) || [])[1];
        var where = id === 'sec' ? 'docs/threat-model.md (secure-me)' : 'docs/architecture.md (map-it)';
        var box = p.closest('.diagram');
        var key = box.nextElementSibling;
        if (key && key.classList.contains('key')) key.remove();
        box.outerHTML = '<div class="broken"><p><strong>This diagram has a mistake' + (line ? ' on its line ' + line : '') +
          ', so it can\\'t be drawn.</strong></p><p>Ask Claude to fix the diagram in ' + where +
          ', then run <code>node .claude/kit/render-map.js</code> again.</p><details><summary>What Mermaid said</summary><pre>' +
          esc(msg) + '</pre><pre>' + esc(p.textContent) + '</pre></details></div>';
      }
    }
    if (good.length) await mermaid.run({nodes: good});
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
for (const w of warnings) console.log(`render-map: WARNING ${w}`);
