/**
 * Dense number product of mathjs `multiply` on the native `backendManager.multiply` of
 * `@danielsimonjr/mathts-matrix` (#2669 part 1, multiply row: "rarely differs").
 *
 * Measured against mathjs 15.3.0 (`compat/tests/multiply-native-oracle-2669.test.ts`): the
 * native JS kernel sums each entry from 0 and adds the products in index order, and the
 * WASM kernel (after `backendManager.initialize()`) gives the same digits, so the only
 * difference is the sign of a zero entry. mathjs starts each sum with the first product,
 * so an entry is `-0` exactly when every product of its row and column is `-0`; the native
 * sum `0 + -0` is `+0`. That one case is recomputed here. Every other input (a non-number
 * entry, an empty inner dimension, a declared non-number datatype) stays on the port.
 */
import { backendManager, DenseMatrix } from '@danielsimonjr/mathts-matrix';

const isNumberRows = (data: unknown[]): data is number[][] =>
  data.length > 0 &&
  data.every(
    (row) => Array.isArray(row) && row.length > 0 && row.every((v) => typeof v === 'number')
  );

/**
 * `A · B` of two rectangular number arrays, or `undefined` when an entry is not a number
 * or a dimension is empty.
 */
export function nativeNumberProduct(
  a: unknown[],
  b: unknown[],
  inner: number
): number[][] | undefined {
  if (inner === 0 || !isNumberRows(a) || !isNumberRows(b)) return undefined;
  const c = backendManager.multiply(new DenseMatrix(a), new DenseMatrix(b)).toArray();
  for (let i = 0; i < c.length; i++) {
    const ci = c[i];
    for (let j = 0; j < ci.length; j++) {
      // mathjs sums from the first product: -0 when every product is -0
      if (ci[j] === 0 && a[i].every((v, x) => Object.is(v * b[x][j], -0))) ci[j] = -0;
    }
  }
  return c;
}
