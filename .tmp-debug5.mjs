import { readFileSync } from 'node:fs';
const lines = readFileSync('docs/api/API.md', 'utf8').split('\n');
const re = new RegExp('^-\s+`([^`]+)`');
let n = 0;
for (const l of lines) if (re.test(l)) n++;
console.log('RegExp ctor matches: ' + n);
const re2 = /^-\s+\`([^\`]+)\`/;
let n2 = 0;
for (const l of lines) if (re2.test(l)) n2++;
console.log('literal matches: ' + n2);
// what does the generator module export?
const m = await import('./tools/function-pages/generate-function-pages.mjs');
console.log('parseApiSections source:');
console.log(String(m.parseApiSections).slice(0, 400));
