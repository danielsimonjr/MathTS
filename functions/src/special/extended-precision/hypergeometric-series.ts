/**
 * Hypergeometric functions by series in extended precision.
 *
 * The double-precision formulas of `integrals-and-elliptic/hypergeometric.ts` lose digits when the
 * terms are much larger than the sum. These functions sum the same Taylor series (at 0, and for
 * `2F1` outside the unit disk also along a path, from the differential equation) with as many bits
 * as the sum needs. The parameters are used exactly as given: a difference such as `c - b` is not
 * rounded.
 *
 * @packageDocumentation
 */

import { type Cx, cxLogCutAbove, cxMul, cxExp } from '@danielsimonjr/mathts-core/special';
import {
  convergedValue,
  type FixedCx,
  fixedAdd,
  fixedAddInt,
  fixedDiv,
  fixedMul,
  fixedScale,
  fixedSize,
  fixedSub,
  fromFixed,
  toFixedCx,
} from './fixed-point.js';

const MAX_TERMS = 20_000;

/** `sum_n (a_1)_n ... / ((b_1)_n ... n!) z^n`; `undefined` when a denominator is zero. */
function seriesAt(
  a: readonly FixedCx[],
  b: readonly FixedCx[],
  z: FixedCx,
  bits: number
): FixedCx | undefined {
  const one = 1n << BigInt(bits);
  let term: FixedCx = { re: one, im: 0n };
  let sum = term;
  for (let n = 0; n < MAX_TERMS; n++) {
    let factor = z;
    for (const p of a) factor = fixedMul(factor, fixedAddInt(p, n, bits), bits);
    if (fixedSize(factor) === 0n) return sum;
    let divisor: FixedCx = { re: BigInt(n + 1) << BigInt(bits), im: 0n };
    for (const q of b) divisor = fixedMul(divisor, fixedAddInt(q, n, bits), bits);
    const ratio = fixedDiv(factor, divisor, bits);
    if (!ratio) return undefined;
    term = fixedMul(term, ratio, bits);
    sum = fixedAdd(sum, term);
    if (fixedSize(term) <= 1n) return sum;
  }
  return undefined;
}

/**
 * The generalized hypergeometric series `pFq(a; b; z)` with the precision that it needs.
 *
 * @param a - Upper parameters
 * @param b - Lower parameters, no non-positive integer unless the series ends before it
 * @param z - Argument inside the region of convergence
 * @returns The sum, or `NaN + NaN i` when it needs more than 20000 terms or 4096 bits
 */
export function preciseSeries(a: readonly Cx[], b: readonly Cx[], z: Cx): Cx {
  // The largest term of an entire function is about exp(k |z|^(1/k)), k = q + 1 - p.
  const k = b.length + 1 - a.length;
  if (k > 0 && k * Math.pow(Math.hypot(z.re, z.im), 1 / k) > 4096 * Math.LN2) {
    return { re: NaN, im: NaN };
  }
  return convergedValue((bits) =>
    seriesAt(
      a.map((p) => toFixedCx(p, bits)),
      b.map((q) => toFixedCx(q, bits)),
      toFixedCx(z, bits),
      bits
    )
  );
}

/** Partial sums `S_n` and terms `t_n` of a hypergeometric series, for `n < count`. */
function partialSums(
  a: readonly FixedCx[],
  b: readonly FixedCx[],
  z: FixedCx,
  count: number,
  bits: number
): { sums: FixedCx[]; terms: FixedCx[] } | undefined {
  let term: FixedCx = { re: 1n << BigInt(bits), im: 0n };
  let sum = term;
  const sums = [sum];
  const terms = [term];
  for (let n = 0; n + 1 < count; n++) {
    let factor = fixedMul(term, z, bits);
    for (const p of a) factor = fixedMul(factor, fixedAddInt(p, n, bits), bits);
    let divisor: FixedCx = { re: BigInt(n + 1) << BigInt(bits), im: 0n };
    for (const q of b) divisor = fixedMul(divisor, fixedAddInt(q, n, bits), bits);
    const next = fixedDiv(factor, divisor, bits);
    if (!next || fixedSize(next) === 0n) return undefined;
    term = next;
    sum = fixedAdd(sum, term);
    sums.push(sum);
    terms.push(term);
  }
  return { sums, terms };
}

/** Levin's u-transform of the partial sums (DLMF 3.9.13 with the remainder estimate `(n + 1) t_n`). */
function levinU(sums: readonly FixedCx[], terms: readonly FixedCx[], bits: number) {
  const order = sums.length - 1;
  let numerator: FixedCx = { re: 0n, im: 0n };
  let denominator = numerator;
  let binomial = 1n;
  for (let j = 0; j <= order; j++) {
    const weight = binomial * BigInt(j + 1) ** BigInt(order - 1);
    const inverse = fixedDiv({ re: weight, im: 0n }, fixedScale(terms[j], BigInt(j + 1)), bits);
    if (!inverse) return undefined;
    const signed = j % 2 === 0 ? inverse : fixedScale(inverse, -1n);
    numerator = fixedAdd(numerator, fixedMul(signed, sums[j], bits));
    denominator = fixedAdd(denominator, signed);
    binomial = (binomial * BigInt(order - j)) / BigInt(j + 1);
  }
  return fixedDiv(numerator, denominator, bits);
}

/**
 * `pFq(a; b; z)` with one upper parameter more than lower parameters, near and outside the unit
 * circle: the series converges slowly or not at all, and Levin's u-transform sums it to the
 * analytic continuation.
 *
 * @param a - Upper parameters, no non-positive integer
 * @param b - Lower parameters, no non-positive integer
 * @param z - Argument, not on the branch cut `(1, inf)`; at 1 the series must converge
 * @returns The value, or `NaN + NaN i` when two orders of the transform do not agree
 */
export function preciseContinuation(a: readonly Cx[], b: readonly Cx[], z: Cx): Cx {
  let previous: Cx = { re: NaN, im: NaN };
  // The terms of a divergent series reach |z|^count.
  const growth = Math.max(0, Math.log2(Math.hypot(z.re, z.im)));
  for (let count = 24; count <= 600; count = Math.ceil(count * 1.5)) {
    // The weights reach about (2 count)^count.
    const bits = Math.ceil(count * (Math.log2(2 * count) + growth)) + 192;
    const parts = partialSums(
      a.map((p) => toFixedCx(p, bits)),
      b.map((q) => toFixedCx(q, bits)),
      toFixedCx(z, bits),
      count,
      bits
    );
    const value = parts && levinU(parts.sums, parts.terms, bits);
    if (!value) continue;
    const next: Cx = { re: fromFixed(value.re, bits), im: fromFixed(value.im, bits) };
    const change = Math.hypot(next.re - previous.re, next.im - previous.im);
    if (change <= 1e-15 * Math.hypot(next.re, next.im) && Number.isFinite(change)) return next;
    previous = next;
  }
  return { re: NaN, im: NaN };
}

/** Value and derivative of a solution of the hypergeometric equation at a point. */
interface Solution {
  at: FixedCx;
  value: FixedCx;
  slope: FixedCx;
}

/** Parameters of `z (1 - z) y'' + (c - (a + b + 1) z) y' - a b y = 0`. */
interface Equation {
  a: FixedCx;
  b: FixedCx;
  c: FixedCx;
}

/** Continues `from` to the point `to`, which lies well inside the disk of convergence. */
function taylorStep(eq: Equation, from: Solution, to: FixedCx, bits: number): Solution | undefined {
  const mul = (x: FixedCx, y: FixedCx): FixedCx => fixedMul(x, y, bits);
  const zero: FixedCx = { re: 0n, im: 0n };
  const one = fixedAddInt(zero, 1, bits);
  const h = fixedSub(to, from.at);
  const sumAb = fixedAddInt(fixedAdd(eq.a, eq.b), 1, bits);
  const ab = mul(eq.a, eq.b);
  const q0 = mul(from.at, fixedSub(one, from.at));
  const stepOverQ = fixedDiv(h, q0, bits);
  if (!stepOverQ) return undefined;
  const q1 = fixedSub(one, fixedScale(from.at, 2n));
  const p0 = fixedSub(eq.c, mul(sumAb, from.at));
  const hSquaredOverQ = mul(h, stepOverQ);

  // term[n] = y_n h^n for the Taylor coefficients y_n
  let previous = from.value;
  let current = mul(from.slope, h);
  let value = fixedAdd(previous, current);
  let slopeTimesH = current;
  for (let n = 1; n < MAX_TERMS; n++) {
    const m = BigInt(n);
    const byCurrent = fixedAdd(fixedScale(q1, m * (m - 1n)), fixedScale(p0, m));
    const byPrevious = fixedAdd(
      fixedAddInt(ab, (n - 1) * (n - 2), bits),
      fixedScale(sumAb, m - 1n)
    );
    const total = fixedSub(
      mul(mul(byPrevious, previous), hSquaredOverQ),
      mul(mul(byCurrent, current), stepOverQ)
    );
    const divisor = m * (m + 1n);
    const next = { re: total.re / divisor, im: total.im / divisor };
    value = fixedAdd(value, next);
    slopeTimesH = fixedAdd(slopeTimesH, fixedScale(next, m + 1n));
    previous = current;
    current = next;
    if (fixedSize(current) <= 1n && fixedSize(previous) <= 1n) {
      const slope = fixedDiv(slopeTimesH, h, bits);
      return slope && { at: to, value, slope };
    }
  }
  return undefined;
}

/** Squared distance to the nearer singular point 0 or 1. */
function squaredRadius(p: Cx): number {
  return Math.min(p.re * p.re + p.im * p.im, (p.re - 1) * (p.re - 1) + p.im * p.im);
}

/** Continues `from` along the straight line to `target` in steps of half the radius. */
function continueTo(
  eq: Equation,
  from: Solution,
  target: FixedCx,
  bits: number
): Solution | undefined {
  let state = from;
  for (let step = 0; step < 5000; step++) {
    const gap = fixedSub(target, state.at);
    if (fixedSize(gap) === 0n) return state;
    const distance = Math.hypot(fromFixed(gap.re, bits), fromFixed(gap.im, bits));
    const here: Cx = { re: fromFixed(state.at.re, bits), im: fromFixed(state.at.im, bits) };
    // 1 - z in fixed point: the double near 1 does not hold the distance to 1.
    const toOne = fixedAddInt(state.at, -1, bits);
    const nearOne = Math.hypot(fromFixed(toOne.re, bits), fromFixed(toOne.im, bits));
    const radius = Math.min(Math.sqrt(squaredRadius(here)), nearOne) || nearOne;
    if (radius === 0) return undefined;
    const steps = Math.max(1, Math.ceil((2 * distance) / radius));
    const next =
      steps === 1
        ? target
        : fixedAdd(state.at, {
            re: (gap.re * 1024n) / BigInt(Math.ceil(steps * 1024)),
            im: (gap.im * 1024n) / BigInt(Math.ceil(steps * 1024)),
          });
    const reached = taylorStep(eq, state, next, bits);
    if (!reached) return undefined;
    state = reached;
  }
  return undefined;
}

/** `2F1(a, b; c; z)` at `z` by the series, or by the series and a path of Taylor steps. */
function gaussAt(eq: Equation, z: FixedCx, bits: number): FixedCx | undefined {
  const target: Cx = { re: fromFixed(z.re, bits), im: fromFixed(z.im, bits) };
  const size = Math.hypot(target.re, target.im);
  if (size <= 0.75) return seriesAt([eq.a, eq.b], [eq.c], z, bits);

  // A real argument above 1 is on the branch cut: the value is the limit from below.
  const below = target.im < 0 || (z.im === 0n && target.re > 1);
  const straight = target.re <= 0.5 || (z.im === 0n && target.re < 1);
  const corner: Cx = { re: 0.5, im: below ? -0.875 : 0.875 };
  const heading = straight ? target : corner;
  const shrink = 0.5 / Math.hypot(heading.re, heading.im);
  const at = toFixedCx({ re: heading.re * shrink, im: heading.im * shrink }, bits);
  if (z.im === 0n) at.im = straight ? 0n : at.im;

  const value = seriesAt([eq.a, eq.b], [eq.c], at, bits);
  const next = [eq.a, eq.b, eq.c].map((p) => fixedAddInt(p, 1, bits));
  const shifted = seriesAt([next[0], next[1]], [next[2]], at, bits);
  const ratio = fixedDiv(fixedMul(eq.a, eq.b, bits), eq.c, bits);
  if (!value || !shifted || !ratio) return undefined;
  let state: Solution | undefined = { at, value, slope: fixedMul(ratio, shifted, bits) };
  if (!straight) state = continueTo(eq, state, toFixedCx(corner, bits), bits);
  return state && continueTo(eq, state, z, bits)?.value;
}

/**
 * Gauss' `2F1(a, b; c; z)` with the precision that it needs, on the branch of `hyp2f1`
 * (the cut `[1, inf)` takes the limit from below).
 *
 * @param a - First upper parameter
 * @param b - Second upper parameter
 * @param c - Lower parameter, no non-positive integer
 * @param z - Argument, not 1
 * @returns The value, or `NaN + NaN i` when it needs more than 4096 bits
 */
export function preciseGauss(a: Cx, b: Cx, c: Cx, z: Cx): Cx {
  const direct = z.re >= 0 || z.re * z.re + z.im * z.im <= 0.25;
  if (direct) {
    return convergedValue((bits) => {
      const eq = { a: toFixedCx(a, bits), b: toFixedCx(b, bits), c: toFixedCx(c, bits) };
      return gaussAt(eq, toFixedCx(z, bits), bits);
    });
  }
  // Pfaff's transformation maps the left half-plane into the unit disk.
  const inner = convergedValue((bits) => {
    const upper = toFixedCx(b, bits);
    const lower = toFixedCx(c, bits);
    const point = toFixedCx(z, bits);
    const mapped = fixedDiv(point, fixedAddInt(point, -1, bits), bits);
    if (!mapped) return undefined;
    return gaussAt({ a: toFixedCx(a, bits), b: fixedSub(lower, upper), c: lower }, mapped, bits);
  });
  if (a.im === 0 && z.im === 0 && z.re <= -0.5) {
    const factor = Math.pow(1 - z.re, -a.re);
    return { re: factor * inner.re, im: factor * inner.im };
  }
  const log =
    z.im === 0 ? { re: Math.log1p(-z.re), im: 0 } : cxLogCutAbove({ re: 1 - z.re, im: -z.im });
  return cxMul(cxExp(cxMul({ re: -a.re, im: -a.im }, log)), inner);
}
