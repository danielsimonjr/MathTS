import { readFileSync, writeFileSync } from 'node:fs';
const file = process.argv[2];
const raw = JSON.parse(readFileSync(file, 'utf8'));
for (const job of raw) {
  // Cross-bucket page links are relative to the page's own directory.
  job.prose = job.prose.replaceAll('](a-h/', '](../a-h/').replaceAll('](i-p/', '](../i-p/').replaceAll('](r-y/', '](../r-y/');
}
writeFileSync(file, JSON.stringify(raw, null, 1) + '\n');
console.log('patched ' + raw.length + ' jobs');
