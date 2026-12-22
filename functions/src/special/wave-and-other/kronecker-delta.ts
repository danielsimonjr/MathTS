/**
 * Kronecker delta function `delta_{m, n}` (Mathcad `kronecker(m, n)` / Mathematica `KroneckerDelta`).
 *
 * Returns `1` when `m === n`, `0` when `m !== n`, and `NaN` when either argument is `NaN`.
 *
 * @packageDocumentation
 */

/**
 * Kronecker delta function `delta_{i, j, ...}` (Mathcad `kronecker(m, n)` / Mathematica `KroneckerDelta`).
 *
 * - 1 argument `kroneckerDelta(i)`: returns `1` if `i === 0`, `0` otherwise.
 * - 2+ arguments `kroneckerDelta(i, j, ...)`: returns `1` if all arguments are equal, `0` otherwise.
 * - Returns `NaN` if any argument is `NaN`.
 *
 * @param args - One or more numeric or `bigint` arguments
 * @returns `1`, `0`, or `NaN`
 * @throws TypeError if called with no arguments or a non-numeric argument
 */
export function kroneckerDelta(...args: Array<number | bigint>): number {
  if (args.length === 0) {
    throw new TypeError('kroneckerDelta: expected at least one numeric argument');
  }
  for (let i = 0; i < args.length; i++) {
    const v = args[i];
    if (typeof v !== 'number' && typeof v !== 'bigint') {
      throw new TypeError(`kroneckerDelta: expected number or bigint at argument ${i}`);
    }
    if (typeof v === 'number' && Number.isNaN(v)) return NaN;
  }
  if (args.length === 1) {
    const v = args[0];
    return v === 0 || v === 0n ? 1 : 0;
  }
  const first = args[0];
  for (let i = 1; i < args.length; i++) {
    const cur = args[i];
    if (typeof first === 'bigint' && typeof cur === 'bigint') {
      if (first !== cur) return 0;
    } else if (Number(first) !== Number(cur)) {
      return 0;
    }
  }
  return 1;
}
