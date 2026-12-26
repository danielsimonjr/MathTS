import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { operation } from './finite.mjs';
const names = Object.keys(
  JSON.parse(readFileSync(new URL('./operations.json', import.meta.url), 'utf8'))
);
const covered = new Set();
function op(name) {
  covered.add(name);
  return operation(name);
}
const range = op('Finset.range'),
  univ = op('Finset.univ'),
  card = op('Finset.card'),
  filter = op('Finset.filter'),
  sum = op('Finset.sum'),
  prod = op('Finset.prod'),
  T = op('LaurentPolynomial.T'),
  mul = op('Matrix.mul');
assert.deepEqual(covered, new Set(names));
const r = range(5n);
const row = [
  card(r),
  card(univ(3n)),
  card(range(0n)),
  card(filter(r, (x) => x < 3n)),
  sum(r, (x) => x * x),
  prod(r, (x) => x + 1n),
  prod([], (x) => x),
  mul([[9007199254740993n, -1n]], [[2n], [3n]])[0][0],
];
assert.equal(row.join(','), '5,3,0,3,30,120,1,18014398509481983');
if (process.argv.includes('--live')) assert.equal(readFileSync(0, 'utf8').trim(), row.join(','));
for (const m of [-2n, 0n, 5n])
  for (const n of [-2n, 0n, 5n]) assert.equal(T(n).get(m) ?? 0n, m === n ? 1n : 0n);
assert.deepEqual(
  mul(
    [
      [1n, 2n],
      [3n, 4n],
    ],
    [
      [0n, 1n],
      [1n, 0n],
    ]
  ),
  [
    [2n, 1n],
    [4n, 3n],
  ]
);
assert.throws(() => range(-1n));
assert.throws(() => univ(65537n));
assert.throws(() => card([1n, 1n]));
assert.throws(() => filter([1n], (x) => x));
assert.throws(() => sum([1n], Number));
assert.throws(() => mul([[1n], [2n, 3n]], [[1n]]));
assert.throws(() => mul([[1n]], [[1n], [2n]]));
assert.throws(() => operation('Finset.unknown'), /Finset.unknown/);
assert.throws(() => operation('__proto__'), /__proto__/);
