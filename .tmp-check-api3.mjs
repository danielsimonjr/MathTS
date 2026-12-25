import { readFileSync } from 'node:fs';
const lines = readFileSync('docs/api/API.md', 'utf8').split(/\r?\n/);
function sectionOf(n) {
  for (let i = n; i >= 0; i--) {
    if (/^##? /.test(lines[i])) return i + ': ' + lines[i];
  }
  return '?';
}
for (const n of [5461, 5883, 5943, 6050, 6106, 6747, 7246]) console.log(n + ' -> ' + sectionOf(n) + ' : ' + lines[n - 1].slice(0, 80));
