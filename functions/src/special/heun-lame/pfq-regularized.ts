/**
 * The regularized generalized hypergeometric function (Wolfram Language
 * `HypergeometricPFQRegularized`).
 *
 * @packageDocumentation
 */

import type { Complex } from '@danielsimonjr/mathts-core';
import {
  cxAbs,
  cxAdd,
  cxDiv,
  cxIsFinite,
  cxIsNaN,
  cxMul,
  cxRgamma,
  cxScale,
  cxSub,
  isNonPosInt,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { fromCx, toCx, type ScalarOrComplex } from '../elementwise-args.js';
import { hyp0f1, hyp1f1, hyp2f1 } from '../integrals-and-elliptic/hypergeometric.js';
import type { SingularPoint } from './analytic-path.js';
import { continueSolution, type CxPoly } from './holonomic-ode.js';

const ZERO: Cx = { re: 0, im: 0 };
const ONE: Cx = { re: 1, im: 0 };
const FN = 'HypergeometricPFQRegularized';
/** Modulus up to which the series is summed; the ODE continues the function beyond it. */
const SERIES_RADIUS = 0.5;

const same = (a: Cx, b: Cx): boolean => a.re === b.re && a.im === b.im;
const shift = (a: Cx, k: number): Cx => ({ re: a.re + k, im: a.im });
const isZero = (a: Cx): boolean => a.re === 0 && a.im === 0;

/** `z^k` for an integer `k >= 0`. */
function power(z: Cx, k: number): Cx {
  let out = ONE;
  for (let i = 0; i < k; i++) out = cxMul(out, z);
  return out;
}

/** `Σ Π(a)_k / (Π(b)_k k!) z^k`; a terminating series is summed to its end. */
function series(a: readonly Cx[], b: readonly Cx[], z: Cx): Cx {
  let sum = ONE;
  let term = ONE;
  for (let k = 0; k < 100_000; k++) {
    for (const p of a) term = cxMul(term, shift(p, k));
    for (const p of b) term = cxDiv(term, shift(p, k));
    term = cxScale(cxMul(term, z), 1 / (k + 1));
    if (isZero(term)) break;
    sum = cxAdd(sum, term);
    const pastPeak = [...a, ...b].every((p) => k > cxAbs(p));
    if (pastPeak && cxAbs(term) < 1e-17 * cxAbs(sum)) break;
  }
  return sum;
}

/** Coefficients in `θ` of `Π (θ + c)`, ascending. */
function thetaPolynomial(shifts: readonly Cx[]): Cx[] {
  let p: Cx[] = [ONE];
  for (const c of shifts) {
    const next: Cx[] = [...p.map((v) => cxMul(v, c)), ZERO];
    p.forEach((v, i) => (next[i + 1] = cxAdd(next[i + 1], v)));
    p = next;
  }
  return p;
}

/**
 * The equation `[θ Π(θ + b_j - 1) - z Π(θ + a_i)] y = 0` with `θ = z d/dz`, as coefficients of
 * `d^i/dz^i`: `θ^k = Σ S(k, i) z^i d^i/dz^i` with the Stirling numbers `S` of the second kind.
 */
function hypergeometricOde(a: readonly Cx[], b: readonly Cx[]): Cx[][] {
  const left = thetaPolynomial([ZERO, ...b.map((v) => shift(v, -1))]);
  const right = thetaPolynomial(a);
  const order = b.length + 1;
  const stirling: number[][] = [[1]];
  for (let k = 1; k <= order; k++) {
    stirling.push(
      Array.from({ length: k + 1 }, (_, i) =>
        i === 0 ? 0 : (stirling[k - 1][i - 1] ?? 0) + i * (stirling[k - 1][i] ?? 0)
      )
    );
  }
  const gather = (p: CxPoly, i: number): Cx =>
    p.reduce((sum, c, k) => cxAdd(sum, cxScale(c, stirling[k][i] ?? 0)), ZERO);
  return Array.from({ length: order + 1 }, (_, i) => {
    const poly = new Array<Cx>(i + 2).fill(ZERO);
    poly[i] = gather(left, i);
    poly[i + 1] = cxScale(gather(right, i), -1);
    return poly;
  });
}

/** Continuation through the ODE from the disc of the series to `z`. */
function byOde(a: readonly Cx[], b: readonly Cx[], z: Cx): Cx {
  const from = cxScale(z, SERIES_RADIUS / cxAbs(z));
  let factor = ONE;
  const state = Array.from({ length: b.length + 1 }, (_, k) => {
    if (k > 0) {
      for (const p of a) factor = cxMul(factor, shift(p, k - 1));
      for (const p of b) factor = cxDiv(factor, shift(p, k - 1));
    }
    return cxMul(
      factor,
      series(
        a.map((p) => shift(p, k)),
        b.map((p) => shift(p, k)),
        from
      )
    );
  });
  const singular: SingularPoint[] = [{ at: ZERO, side: -1 }];
  if (a.length === b.length + 1) singular.push({ at: ONE, side: -1 });
  return continueSolution({ coefficients: hypergeometricOde(a, b), singular }, state, from, z)[0];
}

/**
 * The value at `z = 1` for `p = q + 1`. The tail after `N` terms is `t_N u(N)`, and the recurrence
 * `u(N) - r(N) u(N+1) = 1`, `r(N) = t_{N+1}/t_N`, determines `u(N) = Σ e_j N^{1-j}` order by order.
 */
function atOne(a: readonly Cx[], b: readonly Cx[]): Cx {
  const excess = cxSub(b.reduce(cxAdd, ZERO), a.reduce(cxAdd, ZERO));
  if (!(excess.re > 0)) return { re: Infinity, im: 0 };
  const largest = Math.max(1, ...a.map(cxAbs), ...b.map(cxAbs));
  const cut = Math.ceil(30 + 8 * largest);
  let sum = ZERO;
  let term = ONE;
  for (let k = 0; k < cut; k++) {
    sum = cxAdd(sum, term);
    for (const p of a) term = cxMul(term, shift(p, k));
    for (const p of b) term = cxDiv(term, shift(p, k));
    term = cxScale(term, 1 / (k + 1));
  }
  const terms = 18;
  // r as a series in x = 1/N: Π(1 + a x) / (Π(1 + b x)(1 + x))
  const r: Cx[] = Array.from({ length: terms + 2 }, (_, i) => (i === 0 ? ONE : ZERO));
  for (const p of a) for (let i = terms + 1; i > 0; i--) r[i] = cxAdd(r[i], cxMul(p, r[i - 1]));
  for (const p of [...b, ONE]) {
    for (let i = 1; i < r.length; i++) r[i] = cxSub(r[i], cxMul(p, r[i - 1]));
  }
  // rows[j] = r(x) (1 + x)^(1-j): the image of N^{1-j} is N^{1-j} (1 - rows[j]).
  const rows: Cx[][] = [];
  for (let j = 0; j < terms; j++) {
    const row = (rows[j - 1] ?? r).slice();
    if (j === 0) for (let i = row.length - 1; i > 0; i--) row[i] = cxAdd(row[i], row[i - 1]);
    else for (let i = 1; i < row.length; i++) row[i] = cxSub(row[i], row[i - 1]);
    rows.push(row);
  }
  const e: Cx[] = [];
  let tail = ZERO;
  for (let j = 0; j < terms; j++) {
    // The coefficient of N^{-j} in u(N) - r(N) u(N+1) is 1 for j = 0 and 0 after that.
    let rest = j === 0 ? ONE : ZERO;
    for (let i = 0; i < j; i++) rest = cxAdd(rest, cxMul(e[i], rows[i][j + 1 - i]));
    e.push(cxDiv(rest, cxScale(rows[j][1], -1)));
    tail = cxAdd(tail, cxScale(e[j], cut ** (1 - j)));
  }
  return cxAdd(sum, cxMul(term, tail));
}

/** The function without the factor `Π 1/Γ(b_j)`; no `b_j` is a non-positive integer. */
function unregularized(a: readonly Cx[], b: readonly Cx[], z: Cx): Cx {
  const terminates = a.some((p) => isNonPosInt(p, 0));
  const [p, q] = [a.length, b.length];
  if (isZero(z)) return ONE;
  if (p === 0 && q === 1) return toCx(FN, 'z', hyp0f1(fromCx(b[0]), fromCx(z)));
  if (p === 1 && q === 1) return toCx(FN, 'z', hyp1f1(fromCx(a[0]), fromCx(b[0]), fromCx(z)));
  if (p === 2 && q === 1) {
    return toCx(FN, 'z', hyp2f1(fromCx(a[0]), fromCx(a[1]), fromCx(b[0]), fromCx(z)));
  }
  if (terminates || cxAbs(z) <= SERIES_RADIUS) {
    if (!terminates && p > q + 1) {
      throw new RangeError(`${FN}: the series diverges for p > q + 1 (p = ${p}, q = ${q})`);
    }
    return series(a, b, z);
  }
  if (p > q + 1) {
    throw new RangeError(`${FN}: the series diverges for p > q + 1 (p = ${p}, q = ${q})`);
  }
  if (p === q + 1 && same(z, ONE)) return atOne(a, b);
  return byOde(a, b, z);
}

/** `pFq~` for any `b`. */
function regularized(a: readonly Cx[], b: readonly Cx[], z: Cx): Cx {
  const poles = b.filter((v) => isNonPosInt(v, 0));
  if (poles.length === 0) {
    // Equal upper and lower parameters cancel.
    const upper = a.slice();
    const lower: Cx[] = [];
    let factor = ONE;
    for (const v of b) {
      factor = cxMul(factor, cxRgamma(v));
      const i = upper.findIndex((u) => same(u, v));
      if (i >= 0) upper.splice(i, 1);
      else lower.push(v);
    }
    return cxMul(factor, unregularized(upper, lower, z));
  }
  // 1/Γ(b + k) is 0 for k <= -b, so the series starts at K = 1 - min(b).
  const start = 1 - Math.min(...poles.map((v) => v.re));
  let factor = power(z, start);
  for (const v of a) for (let k = 0; k < start; k++) factor = cxMul(factor, shift(v, k));
  if (isZero(factor)) return ZERO;
  const rest = regularized(
    [...a.map((v) => shift(v, start)), ONE],
    [...b.map((v) => shift(v, start)), { re: start + 1, im: 0 }],
    z
  );
  return cxMul(factor, rest);
}

/**
 * Regularized generalized hypergeometric function `pFq(a; b; z) / Π Γ(b_j) =
 * Σ_k Π(a_i)_k z^k / (Π Γ(b_j + k) k!)` (Wolfram `HypergeometricPFQRegularized`).
 *
 * It is entire in each `b_j`, so a `b_j` that is 0 or a negative integer is allowed. The power
 * series is used for `|z| <= 0.5`; beyond that the hypergeometric ODE continues the function, for
 * `p = q + 1` to the plane with the cut `[1, ∞)`. On the cut the value is the limit from below,
 * as for {@link hyp2f1}.
 *
 * @param a - Upper parameters, real or complex
 * @param b - Lower parameters, real or complex
 * @param z - Argument, real or complex
 * @returns A number for real arguments off the cut, otherwise a `Complex`
 * @throws RangeError if `p > q + 1` and no `a_i` is a non-positive integer: the series diverges
 * @example
 * HypergeometricPFQRegularized([1, 1, 1], [2, 2], -1) // 0.8224670334241132 = π²/12
 */
export function HypergeometricPFQRegularized(
  a: readonly ScalarOrComplex[],
  b: readonly ScalarOrComplex[],
  z: ScalarOrComplex
): number | Complex {
  if (!Array.isArray(a) || !Array.isArray(b)) {
    throw new TypeError(`${FN}: a and b must be arrays of numbers or Complex values`);
  }
  const ac = a.map((v, i) => toCx(FN, `a[${i}]`, v));
  const bc = b.map((v, i) => toCx(FN, `b[${i}]`, v));
  const zc = toCx(FN, 'z', z);
  const all = [...ac, ...bc, zc];
  let r: Cx;
  if (all.some(cxIsNaN)) r = { re: NaN, im: NaN };
  else if (!all.every(cxIsFinite)) throw new RangeError(`${FN}: the arguments must be finite`);
  else r = regularized(ac, bc, zc);
  if (![...a, ...b, z].every((v) => typeof v === 'number')) return fromCx(r);
  // With real arguments the function is real off the cut z > 1.
  const offCut = a.length <= b.length || zc.re <= 1 || r.im === 0 || Number.isNaN(r.re);
  return offCut ? r.re : fromCx(r);
}
