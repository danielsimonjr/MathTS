import { readFileSync } from 'node:fs';
import { parseApiSections, apiRootExportNames } from './tools/function-pages/generate-function-pages.mjs';
const text = readFileSync('docs/api/API.md', 'utf8');
const s = parseApiSections(text);
console.log('keys: ' + s.size);
for (const [k, v] of s) if (k.includes('statistics')) console.log(k + ' -> ' + v.length);
const names = apiRootExportNames('@danielsimonjr/mathts-statistics');
console.log('apiRootExportNames: ' + (names === null ? 'null' : names.length));
