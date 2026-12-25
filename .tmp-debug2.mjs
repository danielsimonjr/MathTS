import { readFileSync } from 'node:fs';
const lines = readFileSync('docs/api/API.md', 'utf8').split('\n');
let found = 0;
for (let i = 10555; i < 10605; i++) {
  const l = lines[i] ?? '';
  if (l.startsWith('- [')) {
    console.log(i + ': ' + JSON.stringify(l.slice(0, 60)));
    console.log('codes: ' + [...l.slice(0, 12)].map((c) => String(c.codePointAt(0))).join(' '));
    found++;
    if (found > 2) break;
  }
}
console.log('found ' + found);
