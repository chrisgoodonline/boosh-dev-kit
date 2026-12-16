#!/usr/bin/env node
// make-sbom.js: DBC Secure Dev Kit.
//
// Writes the app's software bill of materials (SBOM): every package that ships
// inside it, with its version and licence. Reads package-lock.json only; no
// network, no installs.
//
//   node .claude/kit/make-sbom.js
//
// Writes docs/release/<version>/sbom.cdx.json (CycloneDX 1.5, the standard
// format other tools read) and docs/release/<version>/sbom.md (for people).
// Dev-only packages (build tools, test runners) are left out: they don't ship.

'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = process.cwd();
const lockPath = path.join(root, 'package-lock.json');
const pkgPath = path.join(root, 'package.json');
if (!fs.existsSync(lockPath) || !fs.existsSync(pkgPath)) {
  console.error('make-sbom: needs package.json and package-lock.json in the project root. For other stacks, list the shipped dependencies by hand in docs/release/<version>/sbom.md.');
  process.exit(1);
}
const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf8'));
const lock = JSON.parse(fs.readFileSync(lockPath, 'utf8'));
if (!lock.packages) {
  console.error('make-sbom: package-lock.json is an old format (v1). Ask the user to run `npm install --package-lock-only` with a current npm to update it.');
  process.exit(1);
}
const version = pkg.version || '0.0.0';

const comps = [];
for (const [p, meta] of Object.entries(lock.packages)) {
  if (!p) continue; // the app itself
  if (meta.dev || meta.devOptional || meta.link) continue;
  const name = meta.name || p.slice(p.lastIndexOf('node_modules/') + 'node_modules/'.length);
  const license = typeof meta.license === 'string' ? meta.license : Array.isArray(meta.license) ? meta.license.join(' OR ') : '';
  comps.push({ name, version: meta.version || '', license, path: p, resolved: meta.resolved || '', integrity: meta.integrity || '', hasInstallScript: !!meta.hasInstallScript });
}
comps.sort((a, b) => a.name.localeCompare(b.name) || a.version.localeCompare(b.version));

const COPYLEFT = /\b(A?GPL|LGPL|SSPL|EUPL|OSL|CC-BY-SA|MPL)\b/i;
const purl = (c) => `pkg:npm/${c.name.startsWith('@') ? '%40' + c.name.slice(1) : c.name}@${c.version}`;
const bom = {
  bomFormat: 'CycloneDX', specVersion: '1.5', version: 1,
  serialNumber: 'urn:uuid:' + crypto.randomUUID(),
  metadata: {
    timestamp: new Date().toISOString(),
    tools: [{ vendor: 'DBC Secure Dev Kit', name: 'make-sbom.js', version: '1.0' }],
    component: { type: 'application', name: pkg.name || path.basename(root), version, licenses: pkg.license ? [{ expression: pkg.license }] : undefined },
  },
  components: comps.map((c) => ({
    type: 'library', name: c.name, version: c.version, purl: purl(c), 'bom-ref': purl(c),
    licenses: c.license ? [{ expression: c.license }] : undefined,
    hashes: c.integrity.startsWith('sha512-') ? [{ alg: 'SHA-512', content: Buffer.from(c.integrity.slice(7), 'base64').toString('hex') }] : undefined,
    externalReferences: c.resolved ? [{ type: 'distribution', url: c.resolved }] : undefined,
  })),
};

const dir = path.join(root, 'docs', 'release', version);
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'sbom.cdx.json'), JSON.stringify(bom, null, 2) + '\n');

const unknown = comps.filter((c) => !c.license);
const copyleft = comps.filter((c) => COPYLEFT.test(c.license));
const scripts = comps.filter((c) => c.hasInstallScript);
const L = [
  `# What ships inside ${pkg.name || 'this app'} ${version}`, '',
  `Generated ${bom.metadata.timestamp} from package-lock.json by make-sbom.js. ${comps.length} packages ship with the app; build and test tools are left out.`,
  'Machine-readable version: `sbom.cdx.json` (CycloneDX 1.5).', '',
  '## Licences to check', '',
  copyleft.length ? copyleft.map((c) => `- **${c.name} ${c.version}: ${c.license}.** A share-alike licence: check it fits how you share the app (especially closed source).`).join('\n') : '- No share-alike (copyleft) licences.',
  unknown.length ? unknown.map((c) => `- ${c.name} ${c.version}: no licence listed. Check the package's page.`).join('\n') : '- Every package lists a licence.',
  '', '## Packages with install scripts', '',
  scripts.length ? scripts.map((c) => `- ${c.name} ${c.version}`).join('\n') : '- None.',
  '', '## Every shipped package', '', '| Package | Version | Licence |', '|---|---|---|',
  ...comps.map((c) => `| ${c.name} | ${c.version} | ${c.license || '?'} |`), '',
];
fs.writeFileSync(path.join(dir, 'sbom.md'), L.join('\n'));
console.log(`make-sbom: ${comps.length} shipped packages (${copyleft.length} share-alike, ${unknown.length} without a licence, ${scripts.length} with install scripts). Wrote docs/release/${version}/sbom.cdx.json and sbom.md`);
