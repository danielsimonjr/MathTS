import { readFileSync } from 'node:fs';
const inv = JSON.parse(readFileSync('docs/Architecture/function-inventory.json', 'utf8'));
const pick = (name) => inv.records.filter((r) => r.name === name && r.package === 'statistics').map((r) => ({ name: r.name, cat: r.category, sigs: r.signatures, src: r.sourceFile, cls: r.classification, fxe: r.surfaces?.functionsExport }));
for (const n of ['fitlm', 'TimeSeries', 'linkage', 'ModelFit', 'predict', 'HnswSearcher', 'ErlangB', 'Association']) console.log(JSON.stringify(pick(n), null, 1));
