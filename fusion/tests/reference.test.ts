import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { Fraction } from '@danielsimonjr/mathts-core';
import { CyclotomicNumber as C } from '@danielsimonjr/mathts-algebra';
import { su2Category, verlindeDimension } from '../src/index.js';

type Sparse = [power: number, numerator: number, denominator: number][];
type RecordRow = [
  tag: 3,
  level: number,
  channels: number[][][],
  s: Sparse[][],
  t: Sparse[],
  closed: number[],
  punctured: number[],
];

const rows = readFileSync(new URL('./fixtures/gap.jsonl', import.meta.url), 'utf8')
  .trim()
  .split('\n')
  .map((line) => JSON.parse(line) as RecordRow);

function exact(n: number, terms: Sparse): C {
  const coefficients = Array.from({ length: n }, () => new Fraction(0));
  for (const [i, a, b] of terms) coefficients[i] = new Fraction(a, b);
  return new C(n, coefficients);
}

it('covers all supported levels', () => {
  expect(rows.map((row) => row[1])).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
});
for (const [, level, channels, s, t, closed, punctured] of rows) {
  it(
    'GAP 4.14.0 exact SU(2) data and sewn dimensions at level ' + level,
    () => {
      const model = su2Category(level);
      const order = 8 * (level + 2);
      // GAP computes every coefficient from normalized S by the modular Verlinde
      // formula (#3048 result 565). MathTS uses the truncated labels (result 338).
      expect(model.N).toEqual(channels);
      model.S.forEach((row, i) => {
        expect(model.T[i].equals(exact(order, t[i]))).toBe(true);
        row.forEach((x, j) => expect(x.equals(exact(order, s[i][j]))).toBe(true));
      });
      // Contract pairs of self-dual labels in the GAP fixture. The implementation
      // under test instead raises first-row S entries to the Euler characteristic.
      closed.forEach((value, g) => expect(verlindeDimension(model, g)).toBe(BigInt(value)));
      punctured.forEach((value, g) =>
        expect(verlindeDimension(model, g, [1, 1, 1, 1])).toBe(BigInt(value))
      );
    },
    30000
  );
}
