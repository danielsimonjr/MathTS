import { readFileSync } from 'node:fs';
import { parseApiSections } from './tools/function-pages/generate-function-pages.mjs';
const s = parseApiSections(readFileSync('docs/api/API.md', 'utf8'));
const st = s.get('@danielsimonjr/mathts-statistics');
console.log('statistics: ' + (st ? st.length : 'absent'));
const core = s.get('@danielsimonjr/mathts-core');
console.log('core: ' + (core ? core.length : 'absent'));
const fn = s.get('@danielsimonjr/mathts-functions');
console.log('functions: ' + (fn ? fn.length : 'absent'));
// total across all sections
let total = 0;
for (const [, v] of s) total += v.length;
console.log('total names: ' + total);
