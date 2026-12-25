import { readFileSync } from 'node:fs';
const lines = readFileSync('docs/api/API.md', 'utf8').split(/\r?\n/);
const names = new Set();
for (let i = 10558; i < 11934; i++) {
  const m = /^-\s+\[`([A-Za-z0-9_]+)`\]/.exec(lines[i]);
  if (m) names.add(m[1]);
}
console.log('API names: ' + names.size);
const inv = JSON.parse(readFileSync('docs/Architecture/function-inventory.json', 'utf8'));
const cats = [
  'statistics/statistical-models',
  'statistics/stochastic-processes',
  'statistics/statistical-inference',
  'statistics/spatial-clustering',
];
const sel = inv.records.filter(
  (r) =>
    cats.includes(`${r.package}/${r.category}`) &&
    r.classification === 'function' &&
    r.surfaces &&
    r.surfaces.functionsExport
);
console.log('selected: ' + sel.length);
const miss = sel.filter((r) => !names.has(r.name));
console.log('not in API.md root: ' + miss.length);
for (const r of miss) console.log('  ' + r.name + ' (' + r.category + ')');
