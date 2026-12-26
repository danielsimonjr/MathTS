import { expect, it } from 'vitest';
import {
  addLaurent,
  laurent,
  multiplyLaurent,
  type LaurentPolynomial,
} from '@danielsimonjr/mathts-algebra';
import { vectorRMatrix } from '../src/index.js';

// Sparse vectors keyed by triples of zero-based indices, for n = 2 or 3.
type Vector = Map<string, LaurentPolynomial>;
function add(v: Vector, key: string, value: LaurentPolynomial): void {
  const old = v.get(key);
  const sum = old ? addLaurent(old, value) : value;
  if (sum.terms.length) v.set(key, sum);
  else v.delete(key);
}
for (const n of [2, 3])
  for (const kind of ['gl', 'sl'] as const)
    it(kind + '(' + n + ') exact Yang–Baxter, braid and Hecke relations', () => {
      const r = vectorRMatrix(n, kind);
      const variable = kind === 'gl' ? 'q' : 'u';
      const monomial = (e: number, sign = 1n) => laurent([variable], [[[e], sign]]);
      const minusFirst = monomial(kind === 'gl' ? 1 : n - 1, -1n);
      const minusSecond = monomial(kind === 'gl' ? -1 : -n - 1);
      function apply(
        v: Vector,
        left: number,
        right: number,
        flip = false,
        shift?: LaurentPolynomial
      ): Vector {
        const output: Vector = new Map();
        for (const [key, c] of v) {
          if (shift) add(output, key, multiplyLaurent(shift, c));
          const a = Number(key[left]) * n + Number(key[right]);
          for (const { column, row, value } of r.entries) {
            if (column !== a) continue;
            const out = key.split('');
            out[flip ? right : left] = String(Math.floor(row / n));
            out[flip ? left : right] = String(row % n);
            add(output, out.join(''), multiplyLaurent(value, c));
          }
        }
        return output;
      }
      const checked = (v: Vector, i: number) => apply(v, i, i + 1, true);
      let rawFails = false;
      for (let a = 0; a < n; a++)
        for (let b = 0; b < n; b++)
          for (let c = 0; c < n; c++) {
            const v = new Map([[String(a) + b + c, monomial(0)]]);
            expect(apply(apply(apply(v, 1, 2), 0, 2), 0, 1)).toEqual(
              apply(apply(apply(v, 0, 1), 0, 2), 1, 2)
            );
            expect(checked(checked(checked(v, 0), 1), 0)).toEqual(
              checked(checked(checked(v, 1), 0), 1)
            );
            expect(apply(apply(v, 0, 1, true, minusFirst), 0, 1, true, minusSecond).size).toBe(0);
            if (apply(apply(v, 0, 1, false, minusFirst), 0, 1, false, minusSecond).size)
              rawFails = true;
          }
      expect(rawFails).toBe(true);
    });
it('limits the matrix size', () => {
  expect(() => vectorRMatrix(1)).toThrow();
  expect(() => vectorRMatrix(33)).toThrow();
});
