/**
 * Taylor-series integration of a second-order linear ODE with polynomial coefficients,
 * `P(x) y'' + Q(x) y' + R(x) y = F(x)`.
 *
 * The special functions of this directory use it to carry a solution from a point where an
 * expansion is accurate to a point where none is. One step sums the local Taylor series, whose
 * coefficients follow from the ODE itself, so a step inside a fraction of the radius of convergence
 * is exact to rounding.
 *
 * @packageDocumentation
 */

/** The ODE `P y'' + Q y' + R y = F`; the polynomials hold ascending coefficients in `x`. */
export interface PolynomialOde {
  p: readonly number[];
  q: readonly number[];
  r: readonly number[];
  /** Scaled Taylor coefficients `R^(k)(x0) h^k / k!` of an `R` that is not a polynomial (replaces `r`). */
  rSeries?: (x0: number, h: number, count: number) => Float64Array;
  /** Scaled Taylor coefficients `F^(k)(x0) h^k / k!` for `k < count` of the right-hand side. */
  forcing?: (x0: number, h: number, count: number) => Float64Array;
}

/** A solution value and its derivative. */
export type ValueAndSlope = [number, number];

/** Taylor coefficients `poly^(k)(x0) h^k / k!`. */
function shiftPolynomial(poly: readonly number[], x0: number, h: number): Float64Array {
  const c = Float64Array.from(poly);
  const n = c.length;
  for (let i = 0; i < n - 1; i++) {
    for (let j = n - 2; j >= i; j--) c[j] += x0 * c[j + 1];
  }
  let scale = 1;
  for (let i = 0; i < n; i++) {
    c[i] *= scale;
    scale *= h;
  }
  return c;
}

/** Largest number of Taylor terms of one step. */
const MAX_TERMS = 160;

/** One Taylor step of length `h` from `x0`. */
function taylorStep(ode: PolynomialOde, x0: number, y: ValueAndSlope, h: number): ValueAndSlope {
  const p = shiftPolynomial(ode.p, x0, h);
  const q = shiftPolynomial(ode.q, x0, h);
  const r = ode.rSeries?.(x0, h, MAX_TERMS) ?? shiftPolynomial(ode.r, x0, h);
  const f = ode.forcing?.(x0, h, MAX_TERMS);
  const c = new Float64Array(MAX_TERMS + 2);
  c[0] = y[0];
  c[1] = y[1] * h;
  let value = c[0] + c[1];
  let slope = c[1];
  let small = 0;
  for (let n = 0; n < MAX_TERMS; n++) {
    let s = f === undefined ? 0 : f[n] * h * h;
    for (let j = 1; j < p.length && j <= n; j++)
      s -= p[j] * (n - j + 2) * (n - j + 1) * c[n - j + 2];
    for (let j = 0; j < q.length && j <= n; j++) s -= h * q[j] * (n - j + 1) * c[n - j + 1];
    for (let j = 0; j < r.length && j <= n; j++) s -= h * h * r[j] * c[n - j];
    const k = n + 2;
    c[k] = s / (p[0] * k * (k - 1));
    value += c[k];
    slope += k * c[k];
    small =
      Math.abs(c[k]) <= 1e-18 * Math.abs(value) && k * Math.abs(c[k]) <= 1e-18 * Math.abs(slope)
        ? small + 1
        : 0;
    if (small > 5) break;
  }
  return [value, slope / h];
}

/**
 * Integrate the ODE from `x0` to `x1`. `stepAt(x)` gives the largest step length at `x`; it must
 * stay inside the radius of convergence (the distance to the nearest zero of `P`).
 */
export function integrateLinearOde(
  ode: PolynomialOde,
  x0: number,
  y0: ValueAndSlope,
  x1: number,
  stepAt: (x: number) => number
): ValueAndSlope {
  let x = x0;
  let y = y0;
  const direction = Math.sign(x1 - x0);
  while (x !== x1) {
    const h = stepAt(x);
    if (!(h > 0)) return [NaN, NaN];
    const left = Math.abs(x1 - x);
    const next = left <= h * 1.0001 ? x1 : left < 2 * h ? x + (x1 - x) / 2 : x + direction * h;
    y = taylorStep(ode, x, y, next - x);
    x = next;
  }
  return y;
}
