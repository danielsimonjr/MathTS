/** Seeded identity corpus for the installed MathTS CAS. Equality does not imply irreducibility. */
import { appendFileSync } from 'node:fs';
import {
  casFactor,
  casExpand,
  expand,
  factor,
  Factor,
  FactorList,
  FactorSquareFree,
  apart,
  ApartSquareFree,
  partialFractionElements,
  integrate,
  Resultant,
  simplify,
} from '@danielsimonjr/mathts-functions';
import { checkCorpus } from './check-certificates.mjs';

const weekly = process.env.GITHUB_EVENT_NAME === 'schedule';
let seed = weekly ? Number(new Date().toISOString().slice(0, 10).replaceAll('-', '')) : 3030;
const draw = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) % 19) - 9;
const batch = [];
const calls = {
  casFactor,
  casExpand,
  expand,
  factor,
  Factor,
  FactorList,
  FactorSquareFree,
  apart,
  ApartSquareFree,
  partialFractionElements,
  integrate,
  Resultant,
  simplify,
};
function record(fn, ...args) {
  const value = calls[fn](...args);
  const result = fn === 'simplify' ? value.toString() : value;
  const witness = ['apart', 'ApartSquareFree', 'partialFractionElements'].includes(fn)
    ? { x: '3' }
    : {};
  batch.push({ version: 1, kind: 'polynomial-identity', call: { fn, args, result }, witness });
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
for (const fn of ['expand', 'factor', 'Factor', 'FactorList', 'FactorSquareFree', 'simplify']) {
  record(fn, '-12*x^2+12');
  record(fn, '(x-1)^3');
}
for (const p of ['0', '1', 'x/2+1/3', '(x+2)^2*(x-1)^3']) record('FactorList', p);
// Reuse the content and repeated powers example from parity-1624-cas-core.test.ts.
record('FactorList', '6*(x^2 - 1)^2*(x + 3)');
// Regression #3144. Near-roots used to split off a false linear factor and introduce a pole.
record('factor', '11*x^7+11*x-1');
record('apart', '1/(1000003*x^2+1000003*x-1)', 'x');
record('FactorSquareFree', 'x^4 - 2*x^2 + 1', 'x');
record('expand', '(x+y+z)^4');
record('expand', '1000000000001*x^2 - 1000000000001');
for (const fn of ['apart', 'ApartSquareFree', 'partialFractionElements']) {
  record(fn, '1/(x^2-1)', 'x');
  record(fn, '(2*x+3)/(x*(x+1))', 'x');
}
for (const p of ['0', '1', '(x-1)^3', 'x/2+1/3', '-12*x^2+12']) record('integrate', p, 'x');
for (const [p, q] of [
  ['x', 'x-1'],
  ['x-1', 'x'],
  ['2', '3'],
  ['0', 'x'],
  ['x^2+1', 'x-2'],
  ['(x-1)^2', 'x-1'],
  ['x^2-y', 'x-z'],
  ['x^3', 'x-2'],
])
  record('Resultant', p, q, 'x');

// Each of these claims fails at x=2. A Bezout combination could wrongly
// accept Resultant(x,x-1)=5, while the Sylvester determinant is -1.
const controls = [];
for (const fn of Object.keys(calls)) {
  const args =
    fn === 'Resultant'
      ? ['x', 'x-1', 'x']
      : fn === 'integrate'
        ? ['x', 'x']
        : ['apart', 'ApartSquareFree', 'partialFractionElements'].includes(fn)
          ? ['1/(x-1)', 'x']
          : ['x^4-1'];
  const result =
    fn === 'Resultant'
      ? '5'
      : fn === 'FactorList'
        ? [
            ['1', 1],
            ['x-1', 2],
          ]
        : fn === 'partialFractionElements'
          ? ['2/(x-1)']
          : fn === 'integrate'
            ? 'x^2'
            : '(x+1)^2';
  controls.push({
    version: 1,
    kind: 'polynomial-identity',
    call: { fn, args, result },
    witness: { x: '2' },
  });
}
const start = Date.now();
const status = checkCorpus(batch, controls);
if (status !== 'proved') throw new Error('Polynomial corpus ' + status);
const summary =
  'Verified ' +
  batch.length +
  ' polynomial calls and ' +
  controls.length +
  ' counterexamples in ' +
  (Date.now() - start) +
  ' ms.\n';
console.log(summary);
if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);
