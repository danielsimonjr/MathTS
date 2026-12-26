/** Exact differential samples for the model in MathTS.Num.Fraction and Euclid. */
import { execFileSync } from 'node:child_process';
import { Fraction } from '@danielsimonjr/mathts-core';
import { gcdBigInt } from '../../core/src/types/bigint-gcd.js';

const source = ['import MathTS.Num.Fraction', 'import MathTS.Num.Euclid', 'open MathTS.Num'];
const cases = [
  0n,
  1n,
  -1n,
  ...[-1n, 0n, 1n].flatMap((delta) => [(1n << 53n) + delta, -(1n << 53n) - delta]),
];
let seed = 3036n;
for (let i = 0; i < 12; i++) {
  seed = (seed * 6364136223846793005n + 1n) % (1n << 128n);
  cases.push(seed - (1n << 127n));
}
function literal(x: Fraction) {
  return '(Rat.divInt (' + x.numerator + ') ' + x.denominator + ')';
}
for (const a of cases) {
  for (const b of cases.slice(0, 9)) {
    source.push(`#guard Euclid.gcdBigInt (${a}) (${b}) == ${gcdBigInt(a, b)}`);
  }
  const x = new Fraction(a, 7n);
  const y = new Fraction(5n, a === 0n ? 1n : a);
  const pair = literal(x) + ' ' + literal(y);
  for (const [op, result] of [
    ['add', x.add(y)],
    ['subtract', x.sub(y)],
    ['multiply', x.mul(y)],
  ] as const) {
    source.push(`#guard Fraction.${op} ${pair} == ${literal(result)}`);
  }
  source.push(`#guard Fraction.divide ${pair} == some ${literal(x.div(y))}`);
  source.push(`#guard Fraction.compare ${pair} == (${x.compare(y)})`);
  for (const op of ['floor', 'ceil', 'round', 'trunc'] as const) {
    source.push(`#guard Fraction.${op} ${literal(x)} == (${x[op]().numerator})`);
  }
  for (const n of [-3, 0, 3]) {
    const expected = n < 0 && a === 0n ? 'none' : 'some ' + literal(x.pow(n));
    source.push(`#guard Fraction.pow ${literal(x)} (${n}) == ${expected}`);
  }
}
source.push(
  '#guard Fraction.make 1 0 == none',
  '#guard Fraction.divide 1 0 == none',
  '#guard Fraction.inverse 0 == none'
);
execFileSync('lean', ['--stdin'], {
  env: process.env,
  input: source.join('\n'),
  timeout: 90000,
  stdio: ['pipe', 'inherit', 'inherit'],
});
console.log('Checked ' + (source.length - 3) + ' numeric samples with seed 3036');
