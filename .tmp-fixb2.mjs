import { readFileSync, writeFileSync } from 'node:fs';
const jobs = JSON.parse(readFileSync('.tmp-jobs-b2.json', 'utf8'));
for (const j of jobs) {
  j.prose = j.prose.replace('](i-p/...placeholder)', '](i-p/inconsistent.md)');
  j.prose = j.prose.replace('[`ClusterNode`](r-y/...)', '`ClusterNode`');
}
writeFileSync('.tmp-jobs-b2.json', JSON.stringify(jobs, null, 1) + '\n');
console.log('fixed');
