import { readFileSync } from 'node:fs';
const lines = readFileSync('docs/api/API.md', 'utf8').split(/\r?\n/);
const probes = ['adfuller', 'chi2Contingency', 'circmean', 'cohensD', 'gstd', 'wilsonInterval', 'runsTest', 'noncentralChi2CDF', 'pacf', 'theilSen', 'jackknife', 'mcnemar', 'multipleTest', 'tTestPower', 'vonMisesPDF'];
for (const p of probes) {
  const hits = [];
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].includes('`' + p + '`')) hits.push(i + 1);
  }
  console.log(p + ': lines ' + hits.join(','));
  for (const h of hits.slice(0, 3)) console.log('   ' + lines[h - 1].slice(0, 120));
}
