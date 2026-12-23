/**
 * Conditions on the knots of a least-squares spline.
 *
 * @internal
 */

/**
 * Check the knots of a least-squares spline: ordered, distinct inside the base
 * interval, and the Schoenberg-Whitney condition (a data point inside the
 * support of every basis function).
 *
 * @internal
 */
export function checkSplineKnots(
  fnName: string,
  x: readonly number[],
  t: readonly number[],
  k: number,
  periodic = false
): void {
  const m = x.length;
  const n = t.length;
  const coefs = n - k - 1;
  const most = periodic ? m + k - 1 : m;
  if (coefs < k + 1 || coefs > most) {
    throw new RangeError(
      `${fnName}: need ${k + 1} <= t.length - k - 1 <= ${most}, got ${coefs} coefficients`
    );
  }
  for (let i = 1; i < n; i++) {
    if (!(t[i] >= t[i - 1])) throw new RangeError(`${fnName}: knots must be non-decreasing`);
  }
  for (let i = k + 1; i < n - k; i++) {
    if (!(t[i] > t[i - 1])) {
      throw new RangeError(`${fnName}: interior knots must be strictly increasing`);
    }
  }
  if (x[0] < t[k] || x[m - 1] > t[n - k - 1]) {
    throw new RangeError(`${fnName}: the data must lie between t[k] and t[n - k - 1]`);
  }
  const violated = (): never => {
    throw new RangeError(
      `${fnName}: the knots do not satisfy the Schoenberg-Whitney conditions for the data`
    );
  };
  if (periodic) {
    const per = t[n - k - 1] - t[k];
    for (let shift = 1; shift < m; shift++) {
      let i = shift;
      let ok = true;
      for (let j = k; j < coefs && ok; j++) {
        // x values are cyclic; take the first one behind t[j] that is not used yet
        ok = false;
        for (; i <= shift + m - 1; i++) {
          const xi = i < m ? x[i] : x[i - m] + per;
          if (xi > t[j]) {
            ok = xi < t[j + k + 1];
            break;
          }
        }
        i++;
      }
      if (ok) return;
    }
    violated();
  }
  let i = 0;
  for (let j = 0; j < coefs; j++) {
    const atStart = j === 0;
    const atEnd = j === coefs - 1;
    while (i < m && !(x[i] > t[j] || (atStart && x[i] >= t[j]))) i++;
    if (i >= m) violated();
    if (!(x[i] < t[j + k + 1] || (atEnd && x[i] <= t[j + k + 1]))) violated();
    i++;
  }
}
