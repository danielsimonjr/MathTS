/** Seeded identity corpus for the installed MathTS CAS. Equality does not imply irreducibility. */
import { appendFileSync } from 'node:fs';
import { casFactor, casExpand } from '@danielsimonjr/mathts-functions';
import { checkBatch } from './check-certificates.mjs';

const weekly = process.env.GITHUB_EVENT_NAME === 'schedule';
let seed = weekly ? Number(new Date().toISOString().slice(0, 10).replaceAll('-', '')) : 3030;
const draw = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) % 19) - 9;
const batch = [];
function record(fn, source) {
  const result = fn === 'casFactor' ? casFactor(source) : casExpand(source);
  batch.push({
    version: 1,
    kind: 'polynomial-identity',
    call: { fn, args: [source], result },
    witness: {},
  });
}
console.log('Seed', seed);
for (const s of ['0', '1', 'x^2-1', '2*x+4*y', 'x^2-2*x+1', '-12*x^4+24*x^2'])
  record('casFactor', s);
for (const s of ['(x+1)*(x+2)', '(x+1)^2', '(x+y+z)^3', '(x-1)^6', '(100000*x-1)*(100000*x+1)'])
  record('casExpand', s);
for (let n = 0; n < (weekly ? 128 : 12); n++) {
  const a = draw(),
    b = draw();
  record('casExpand', `(x+(${a}))*(y+(${b}))`);
  record('casFactor', `x^2-${a * a}`);
}
const start = Date.now();
const results = checkBatch(batch);
for (const r of results) if (r.status !== 'proved') console.error(batch[r.index].call, r);
const proved = results.filter((r) => r.status === 'proved').length;
const summary = `Verified ${proved} of ${batch.length} polynomial certificates in ${Date.now() - start} ms.\n`;
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
if (proved !== batch.length) process.exitCode = 1;
