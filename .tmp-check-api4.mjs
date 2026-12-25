import { readFileSync } from 'node:fs';
const lines = readFileSync('docs/api/API.md', 'utf8').split(/\r?\n/);
// Collect all `- [`name`]` entries per ## package section.
const sections = new Map(); // pkgName -> Set(names)
let current = null;
for (const line of lines) {
  let m = /^## (@danielsimonjr\/[^\s:]+)/.exec(line);
  if (m) {
    current = m[1];
    if (!sections.has(current)) sections.set(current, new Set());
    continue;
  }
  if (current && /^### /.test(line)) continue;
  if (current) {
    const e = /^-\s+\[`([A-Za-z0-9_]+)`\]/.exec(line);
    if (e) sections.get(current).add(e[1]);
  }
}
console.log('sections: ' + sections.size);
for (const [k, v] of sections) console.log(k + ': ' + v.size);
// Now: for every record selected by CATEGORIES, is its name in its package's API section?
const { CATEGORIES, selectedFunctions, packageNpmName } = await import('./tools/function-pages/generate-function-pages.mjs');
const inv = JSON.parse(readFileSync('docs/Architecture/function-inventory.json', 'utf8'));
const sel = selectedFunctions(inv);
const missing = [];
for (const r of sel) {
  const pkg = packageNpmName(r.package);
  const names = sections.get(pkg);
  if (!names || !names.has(r.name)) missing.push(`${r.package}/${r.category}/${r.name} (npm=${pkg}${names ? '' : ', NO SECTION'})`);
}
console.log('selected ' + sel.length + ', not listed in API.md for their package: ' + missing.length);
for (const s of missing) console.log('  ' + s);
