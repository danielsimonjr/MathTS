/** Exact differential samples for the model in MathTS.Num.Fraction and Euclid. */
import { strict as assert } from 'node:assert';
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
  // Rat.divInt would silently normalize an unreduced pair before comparison.
  assert.ok(x.denominator > 0n);
  assert.equal(gcdBigInt(x.numerator, x.denominator), 1n);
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
  source.push(`#guard Fraction.negate ${literal(x)} == ${literal(x.negate())}`);
  source.push(`#guard Fraction.mod ${pair} == some ${literal(x.mod(y))}`);
  source.push(
    `#guard Fraction.inverse ${literal(x)} == ${a === 0n ? 'none' : 'some ' + literal(x.inverse())}`
  );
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
  '#guard Fraction.inverse 0 == none',
  '#guard Fraction.mod 1 0 == none',
  '#guard Fraction.pow 0 (-1) == none',
  '#guard Fraction.pow 0 0 == some 1',
  '#guard Fraction.round (Rat.divInt (-3) 2) == -1'
);
execFileSync('lean', ['--stdin'], {
  env: process.env,
  input: source.join('\n'),
  timeout: 90000,
  stdio: ['pipe', 'inherit', 'inherit'],
});
console.log('Checked ' + (source.length - 3) + ' numeric samples with seed 3036');

const zero = new Fraction(0n);
const one = new Fraction(1n);
for (const fail of [
  () => new Fraction(1n, 0n),
  () => one.div(zero),
  () => one.mod(zero),
  () => zero.inverse(),
  () => zero.pow(-1),
  () => one.pow(0.5),
  () => one.round(0.5),
  () => Fraction.fromContinuedFraction([1n, 0n]),
])
  assert.throws(fail);
assert.equal(new Fraction(-3n, 2n).round().numerator, -1n);
assert.equal(zero.pow(0).numerator, 1n);
assert.equal(Fraction.fromContinuedFraction([]).numerator, 0n);
assert.deepEqual(Fraction.fromContinuedFraction([0n, 1n, 1n]).toContinuedFraction(), [0n, 2n]);

const requests: string[] = [],
  expected: string[] = [];
function show(x: Fraction) {
  return x.numerator + '/' + x.denominator;
}
function continued(x: Fraction) {
  const terms = x.toContinuedFraction();
  assert.ok(terms.slice(1).every((t) => t > 0n));
  assert.ok(Fraction.fromContinuedFraction(terms).equals(x));
  requests.push('cf ' + x.numerator + ' ' + x.denominator);
  expected.push(terms.join(',') + ' ' + show(x));
}
for (const [n, d] of [
  [-3n, 2n],
  [-7n, 3n],
  [-1n, 2n],
  [-5n, 1n],
  [0n, 1n],
  [415n, 93n],
])
  continued(new Fraction(n, d));
// Keep the generator identical to the round trips in fraction-coverage.test.ts.
let state = 3062n;
function next(limit: bigint) {
  state = (state * 6364136223846793005n + 1442695040888963407n) % (1n << 64n);
  return (state * state) % limit;
}
for (let i = 0; i < 500; i++) {
  const limit = 10n ** BigInt(1 + (i % 30));
  continued(new Fraction(next(2n * limit) - limit, 1n + next(limit)));
}
const bits = new DataView(new ArrayBuffer(8));
function sample(x: number, cap: bigint) {
  bits.setFloat64(0, x);
  requests.push('float ' + bits.getBigUint64(0) + ' ' + cap);
  if (!Number.isFinite(x)) {
    assert.throws(() => Fraction.fromNumber(x, cap));
    expected.push('error');
    return;
  }
  const f = Fraction.fromNumber(x, cap);
  if (cap >= 1n) assert.ok(f.denominator <= cap);
  expected.push(show(f));
}
for (const x of [
  0,
  -0,
  Number.MIN_VALUE,
  Number.MAX_VALUE,
  0.4,
  -0.4,
  3.695,
  1 / 3,
  Math.PI,
  -Math.sqrt(2),
  NaN,
  -Infinity,
  Infinity,
]) {
  for (const cap of [1n, 3n, 64n, 1000000n]) sample(x, cap);
}
for (let i = 0; i < 96; i++)
  sample((Number(next(1n << 32n)) - 2 ** 31) * 2 ** -(i % 56), 1n + next(1000000n));
assert.equal(show(Fraction.fromNumber(0.4, 3n)), '1/2');
const actual = execFileSync(
  'lean',
  ['-DwarningAsError=true', '--run', 'lean/tools/FractionFixtures.lean'],
  {
    input: requests.join('\n') + '\n',
    encoding: 'utf8',
    timeout: 90000,
  }
)
  .trim()
  .split('\n');
assert.equal(actual.length, requests.length);
actual.forEach((line, i) => assert.equal(line, expected[i], requests[i]));
console.log('Checked ' + actual.length + ' fraction conversions with seed 3062.');
