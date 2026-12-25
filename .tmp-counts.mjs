import { selectedFunctions, loadInventory, PUBLIC_API_ONLY_CATEGORIES } from './tools/function-pages/generate-function-pages.mjs';
const inv = loadInventory();
const sel = selectedFunctions(inv);
const counts = {};
for (const r of sel) {
  const k = `${r.package}/${r.category}`;
  counts[k] = (counts[k] ?? 0) + 1;
}
for (const k of Object.keys(counts)) console.log(k + ': ' + counts[k]);
console.log('total: ' + sel.length);
console.log('outside: ' + sel.filter((r) => !PUBLIC_API_ONLY_CATEGORIES.has(`${r.package}/${r.category}`)).length);
