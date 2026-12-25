import { readFileSync } from 'node:fs';
import { loadInventory, selectedFunctions } from './tools/function-pages/generate-function-pages.mjs';
const inv = loadInventory();
const cats = ['statistics/statistical-models', 'statistics/stochastic-processes', 'statistics/statistical-inference', 'statistics/spatial-clustering'];
const byFile = new Map();
for (const r of selectedFunctions(inv)) {
  if (!cats.includes(`${r.package}/${r.category}`)) continue;
  const k = `${r.package}/${r.category}` + ' :: ' + r.sourceFile;
  byFile.set(k, (byFile.get(k) ?? 0) + 1);
}
for (const [k, n] of [...byFile.entries()].sort()) console.log(n + '\t' + k);
const total = [...byFile.values()].reduce((a, b) => a + b, 0);
console.log('TOTAL: ' + total);
