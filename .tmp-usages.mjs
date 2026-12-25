import { readFileSync } from 'node:fs';
import { loadInventory, selectedFunctions, buildContext, usageLines, pagePath, seeAlsoNames } from './tools/function-pages/generate-function-pages.mjs';
const inv = loadInventory();
const ctx = buildContext(inv);
const file = process.argv[2] ?? 'statistics/src/spatial-clustering/distance-metrics.ts';
const recs = selectedFunctions(inv).filter((r) => r.sourceFile === file);
console.log('count: ' + recs.length);
for (const r of recs) {
  const c = ctx.contexts.get(`${r.package}/${r.category}`);
  console.log('## ' + r.name + ' -> ' + pagePath(r, c));
  console.log(JSON.stringify(usageLines(r)));
  console.log('seeAlso: ' + seeAlsoNames(r, c.functions).join(', '));
}
