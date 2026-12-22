/** Helper: compute shape-preserving Fritsch-Carlson three-point endpoint slope. */
export function pchipEndSlope(
  x0: number,
  x1: number,
  _x2: number,
  _y0: number,
  _y1: number,
  _y2: number,
  d0: number,
  d1: number
): number {
  const h0 = x1 - x0;
  const h1 = _x2 - x1;
  let slope = ((2 * h0 + h1) * d0 - h0 * d1) / (h0 + h1);

  if (Math.sign(slope) !== Math.sign(d0)) {
    slope = 0;
  } else if (Math.sign(d0) !== Math.sign(d1) && Math.abs(slope) > 3 * Math.abs(d0)) {
    slope = 3 * d0;
  }

  return slope;
}

/**
 * Evaluate the Fritsch-Carlson shape-preserving piecewise cubic Hermite
 * interpolating polynomial (PCHIP) at `x`.
 *
 * Shared single source of truth for both `pchip` and `pchipInterp`, matching
 * SciPy's `PchipInterpolator` end-slope formula (#1599, #1683).
 */
export function pchipEvaluate(xs: readonly number[], ys: readonly number[], x: number): number {
  const n = xs.length;
  if (n !== ys.length || n < 2) {
    throw new Error('pchip requires at least 2 data points with matching lengths');
  }
  if (Number.isNaN(x)) return NaN;

  const delta: number[] = new Array<number>(n - 1);
  for (let i = 0; i < n - 1; i++) {
    delta[i] = (ys[i + 1] - ys[i]) / (xs[i + 1] - xs[i]);
  }

  const m: number[] = new Array<number>(n);
  if (n === 2) {
    m[0] = delta[0];
    m[1] = delta[0];
  } else {
    for (let i = 1; i < n - 1; i++) {
      if (delta[i - 1] * delta[i] <= 0) {
        m[i] = 0;
      } else {
        const h1 = xs[i] - xs[i - 1];
        const h2 = xs[i + 1] - xs[i];
        const w1 = 2 * h2 + h1;
        const w2 = h2 + 2 * h1;
        m[i] = (w1 + w2) / (w1 / delta[i - 1] + w2 / delta[i]);
      }
    }
    m[0] = pchipEndSlope(xs[0], xs[1], xs[2], ys[0], ys[1], ys[2], delta[0], delta[1]);
    m[n - 1] = pchipEndSlope(
      xs[n - 1],
      xs[n - 2],
      xs[n - 3],
      ys[n - 1],
      ys[n - 2],
      ys[n - 3],
      delta[n - 2],
      delta[n - 3]
    );
  }

  let idx = n - 2;
  if (x <= xs[0]) {
    idx = 0;
  } else if (x >= xs[n - 1]) {
    idx = n - 2;
  } else {
    for (let i = 0; i < n - 1; i++) {
      if (x >= xs[i] && x <= xs[i + 1]) {
        idx = i;
        break;
      }
    }
  }

  const h = xs[idx + 1] - xs[idx];
  const t = (x - xs[idx]) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * ys[idx] +
    (t3 - 2 * t2 + t) * h * m[idx] +
    (-2 * t3 + 3 * t2) * ys[idx + 1] +
    (t3 - t2) * h * m[idx + 1]
  );
}
