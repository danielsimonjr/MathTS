/**
 * Kronecker delta function `delta_{m, n}` (Mathcad `kronecker(m, n)` / Mathematica `KroneckerDelta`).
 *
 * Returns `1` when `m === n`, `0` when `m !== n`, and `NaN` when either argument is `NaN`.
 *
 * @packageDocumentation
 */

/**
 * Kronecker delta `delta_{m, n}`: returns `1` if `m === n`, `0` otherwise, and `NaN`
 * if either argument is `NaN`.
 *
 * @param m - First index/value
 * @param n - Second index/value
 * @returns `1`, `0`, or `NaN`
 */
export function kroneckerDelta(m: number, n: number, ...rest: number[]): number {
  if (typeof m !== 'number' || typeof n !== 'number') {
    throw new TypeError('kroneckerDelta: expected numeric arguments');
  }
  if (Number.isNaN(m) || Number.isNaN(n)) return NaN;
  let eq = m === n;
  for (let i = 0; i < rest.length; i++) {
    const v = rest[i];
    if (typeof v !== 'number') {
      throw new TypeError('kroneckerDelta: expected numeric arguments');
    }
    if (Number.isNaN(v)) return NaN;
    if (v !== m) eq = false;
  }
  return eq ? 1 : 0;
}
