/**
 * Taylor-series continuation of a solution of a linear ODE with polynomial coefficients,
 * `Σ_k P_k(z) y^(k)(z) = 0`, along a path in the complex plane.
 *
 * One step sums the local Taylor series, whose coefficients follow from the ODE, inside a fraction
 * of the distance to the nearest singular point. A second bound on the step keeps the terms of the
 * series small, so that a fast growing solution loses no digits to cancellation.
 *
 * @packageDocumentation
 */

import {
  cxAbs,
  cxAdd,
  cxDiv,
  cxIsFinite,
  cxMul,
  cxScale,
  cxSub,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { distanceToSingular, pathAround, type SingularPoint } from './analytic-path.js';

/** A polynomial, coefficients in ascending order. */
export type CxPoly = readonly Cx[];

/** The equation: `coefficients[k]` multiplies the derivative of order `k`. */
export interface HolonomicOde {
  readonly coefficients: readonly CxPoly[];
  readonly singular: readonly SingularPoint[];
}

const ZERO: Cx = { re: 0, im: 0 };
/** Step length as a fraction of the distance to the nearest singular point. */
const STEP_FRACTION = 0.4;
/** Bound on `(|P_k| / |P_m|)^(1/(m-k)) |h|`: the largest term is then about `e^2`. */
const STEP_GROWTH = 2;
const MAX_TERMS = 300;
const MAX_STEPS = 200_000;

/** The polynomial `p(z0 + t)` in `t`. */
function shiftPoly(p: CxPoly, z0: Cx): Cx[] {
  const c = p.slice();
  for (let i = 0; i < c.length - 1; i++) {
    for (let j = c.length - 2; j >= i; j--) c[j] = cxAdd(c[j], cxMul(z0, c[j + 1]));
  }
  return c;
}

/** `Σ |c_j| r^j`. */
function normOnDisc(p: CxPoly, r: number): number {
  let sum = 0;
  for (let j = p.length - 1; j >= 0; j--) sum = sum * r + cxAbs(p[j]);
  return sum;
}

/** The largest step from the expansion point that satisfies both bounds. */
function stepLength(local: readonly CxPoly[], toSingular: number, remaining: number): number {
  const m = local.length - 1;
  let r = Math.min(remaining, STEP_FRACTION * toSingular);
  const lead = cxAbs(local[m][0]);
  for (let i = 0; i < 200; i++) {
    let growth = 0;
    for (let k = 0; k < m; k++) {
      growth = Math.max(growth, Math.pow(normOnDisc(local[k], r) / lead, 1 / (m - k)) * r);
    }
    if (!(growth > STEP_GROWTH)) break;
    r *= Math.max(0.1, Math.min(0.9, STEP_GROWTH / growth));
  }
  return r;
}

/**
 * `y^(k)(h) h^k / k!` for `k < m` from the scaled derivatives at 0 of the shifted equation, where
 * `m` is the order.
 */
function taylorStep(local: readonly CxPoly[], state: readonly Cx[], h: Cx): Cx[] {
  const m = local.length - 1;
  const width = Math.max(...local.map((p, k) => p.length + m - k));
  // scaled[k][j] = P_k[j] h^(j - k + m)
  const powers: Cx[] = [{ re: 1, im: 0 }];
  for (let i = 1; i <= width + m; i++) powers.push(cxMul(powers[i - 1], h));
  const scaled = local.map((p, k) => p.map((c, j) => cxMul(c, powers[j - k + m])));
  const terms = state.slice();
  const sums = state.map((_, k) => {
    let sum = ZERO;
    for (let n = k; n < m; n++) sum = cxAdd(sum, cxScale(terms[n], binomial(n, k)));
    return sum;
  });
  let quiet = 0;
  for (let n = 0; n < MAX_TERMS && quiet < width; n++) {
    let rhs = ZERO;
    for (let k = 0; k <= m; k++) {
      const p = scaled[k];
      for (let j = k === m ? 1 : 0; j < p.length && j <= n; j++) {
        // falling factorial (n-j+k)! / (n-j)!
        let factor = 1;
        for (let i = 1; i <= k; i++) factor *= n - j + i;
        rhs = cxAdd(rhs, cxScale(cxMul(p[j], terms[n - j + k]), factor));
      }
    }
    let factor = 1;
    for (let i = 1; i <= m; i++) factor *= n + i;
    const next = cxDiv({ re: -rhs.re, im: -rhs.im }, cxScale(scaled[m][0], factor));
    terms.push(next);
    let small = true;
    for (let k = 0; k < m; k++) {
      const t = cxScale(next, binomial(n + m, k));
      if (cxAbs(t) > 1e-17 * cxAbs(sums[k])) small = false;
      sums[k] = cxAdd(sums[k], t);
    }
    quiet = small ? quiet + 1 : 0;
  }
  return sums;
}

function binomial(n: number, k: number): number {
  let b = 1;
  for (let i = 1; i <= k; i++) b = (b * (n - k + i)) / i;
  return b;
}

/**
 * Continue `y, y', ..., y^(m-1)` from `from` to `to` along the straight path, or around a singular
 * point on it.
 *
 * @returns The same derivatives at `to`; NaN when the solution leaves the double range
 */
export function continueSolution(ode: HolonomicOde, state: readonly Cx[], from: Cx, to: Cx): Cx[] {
  let y = state.slice();
  let z = from;
  let steps = 0;
  for (const target of pathAround(from, to, ode.singular)) {
    for (;;) {
      const rest = cxSub(target, z);
      const remaining = cxAbs(rest);
      if (remaining === 0) break;
      if (++steps > MAX_STEPS || !y.every(cxIsFinite)) return y.map(() => ({ re: NaN, im: NaN }));
      const local = ode.coefficients.map((p) => shiftPoly(p, z));
      const r = stepLength(local, distanceToSingular(z, ode.singular), remaining);
      const last = r >= remaining;
      const h = last ? rest : cxScale(rest, r / remaining);
      // Derivatives to scaled Taylor coefficients and back.
      let factor: Cx = { re: 1, im: 0 };
      const scales = y.map((_, k) => {
        if (k > 0) factor = cxScale(cxMul(factor, h), 1 / k);
        return factor;
      });
      y = taylorStep(
        local,
        y.map((v, k) => cxMul(v, scales[k])),
        h
      );
      y = y.map((v, k) => cxDiv(v, scales[k]));
      z = last ? target : cxAdd(z, h);
      if (last) break;
    }
  }
  return y;
}
