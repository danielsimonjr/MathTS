import { readFileSync, writeFileSync } from 'node:fs';
for (const rel of ['docs/reference/functions/statistics/spatial-clustering/i-p/linkage.md', 'docs/reference/functions/statistics/spatial-clustering/r-y/toTree.md', 'docs/reference/functions/statistics/spatial-clustering/r-y/ward.md']) {
  let md = readFileSync(rel, 'utf8');
  md = md.replace('../i-p/cutTree.md', '../a-h/cutTree.md').replace('../i-p/dendrogram.md', '../a-h/dendrogram.md');
  writeFileSync(rel, md);
}
console.log('patched');
