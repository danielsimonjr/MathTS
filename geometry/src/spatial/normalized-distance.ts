/**
 * Normalized squared Euclidean distance.
 *
 * @packageDocumentation
 */

/**
 * Squared Euclidean distance of two centred vectors relative to their squared lengths,
 * matching Mathematica `NormalizedSquaredEuclideanDistance[u, v]`:
 * `|(u - mean(u)) - (v - mean(v))|^2 / (2 (|u - mean(u)|^2 + |v - mean(v)|^2))`.
 *
 * The result lies in `[0, 1]`; it is 0 when both vectors are constant.
 *
 * @param u - First numeric vector
 * @param v - Second numeric vector of the same length
 * @returns Normalized distance (`NaN` if any element is not finite)
 */
export function normalizedSquaredEuclideanDistance(
  u: readonly number[] | Float64Array,
  v: readonly number[] | Float64Array
): number {
  const fn = 'normalizedSquaredEuclideanDistance';
  for (const x of [u, v]) {
    if (!Array.isArray(x) && !(x instanceof Float64Array)) {
      throw new TypeError(`${fn}: both arguments must be numeric arrays`);
    }
    if (Array.from(x).some((t) => typeof t !== 'number')) {
      throw new TypeError(`${fn}: vector elements must be numbers`);
    }
  }
  if (u.length !== v.length) {
    throw new RangeError(`${fn}: vectors must have equal length (${u.length} vs ${v.length})`);
  }
  const n = u.length;
  if (n === 0) return 0;
  // Scaling by the largest element keeps the squares in range.
  let top = 0;
  for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(u[i]), Math.abs(v[i]));
  if (top === 0) return 0;
  let [mu, mv] = [0, 0];
  for (let i = 0; i < n; i++) {
    mu += u[i] / top / n;
    mv += v[i] / top / n;
  }
  let [gap, spread] = [0, 0];
  for (let i = 0; i < n; i++) {
    const a = u[i] / top - mu;
    const b = v[i] / top - mv;
    gap += (a - b) ** 2;
    spread += a * a + b * b;
  }
  // Rounding of the means leaves about (4 eps)^2 per element for constant vectors.
  if (spread <= n * 1e-30) return 0;
  return gap / (2 * spread);
}
