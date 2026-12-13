/**
 * Real-root isolation and approximation for real polynomials: Sturm sequences,
 * Descartes' sign-change bound, Cauchy-bound bisection isolation and refinement.
 * Coefficients are ascending (`coeffs[i]` multiplies x^i), as in `polyval`:
 * `[1, 0, -4]` is `1 - 4x^2` (roots +-1/2); `[-4, 0, 1]` is `x^2 - 4` (roots +-2).
 */
import { polyval } from './algebra.js';
import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-arithmetic/internal';
import {
  matrixResult,
  matrixVector,
  vectorResult,
  type OutputMatrix,
} from '../shared/vector-transform.js';

type Coefficients = readonly number[] | VectorMatrix;

function coefficientVector(input: Coefficients): readonly number[] {
  return matrixVector(input) ? numberVector('polynomial coefficients', input) : input;
}

/** Drop trailing (highest-degree) zero coefficients. */
function trim(p: readonly number[]): number[] {
  const out = [...p];
  while (out.length > 0 && out[out.length - 1] === 0) out.pop();
  return out;
}

function assertNonZero(input: Coefficients): number[] {
  const coeffs = coefficientVector(input);
  if (!Array.isArray(coeffs) || coeffs.length === 0) {
    throw new TypeError('expected a non-empty array of polynomial coefficients');
  }
  for (let i = 0; i < coeffs.length; i++) {
    if (!Number.isFinite(coeffs[i])) {
      throw new TypeError(`polynomial coefficient at index ${i} must be a finite number`);
    }
  }
  const p = trim(coeffs);
  if (p.length === 0) throw new RangeError('the zero polynomial has no isolated roots');
  return p;
}

/** Derivative of an ascending coefficient list. */
function derivative(p: readonly number[]): number[] {
  const out: number[] = [];
  for (let i = 1; i < p.length; i++) out.push(i * p[i]);
  return out.length > 0 ? out : [0];
}

/** Remainder of a divided by b (ascending coefficients, floating point). */
function remainder(a: readonly number[], b: readonly number[]): number[] {
  const r = [...a];
  const db = b.length - 1;
  const lead = b[db];
  for (let i = r.length - 1; i >= db; i--) {
    const q = r[i] / lead;
    if (q !== 0) {
      for (let j = 0; j <= db; j++) r[i - db + j] -= q * b[j];
    }
    r[i] = 0;
  }
  return trim(r.slice(0, db));
}

/**
 * Sturm sequence of p: p0 = p, p1 = p', p_{i+1} = -rem(p_{i-1}, p_i). Its sign
 * changes at x count the distinct real roots of p below x. The polynomials in the returned
 * list have decreasing degree, including when the coefficients are supplied as a matrix.
 */
export function sturmSequence(coeffs: Coefficients): number[][] {
  const p0 = assertNonZero(coeffs);
  const seq: number[][] = [p0];
  if (p0.length === 1) return seq;
  seq.push(derivative(p0));
  for (;;) {
    const prev = seq[seq.length - 2];
    const cur = seq[seq.length - 1];
    if (cur.length === 1) break;
    const r = remainder(prev, cur).map((x) => -x);
    if (r.length === 0) break;
    seq.push(r);
  }
  return seq;
}

function signChanges(values: readonly number[]): number {
  const nz = values.filter((v) => v !== 0);
  let changes = 0;
  for (let i = 1; i < nz.length; i++) {
    if (nz[i] * nz[i - 1] < 0) changes++;
  }
  return changes;
}

/**
 * Number of distinct real roots in the half-open interval (a, b], by Sturm's
 * theorem. Exact when neither endpoint is a root of the sequence.
 */
export function sturmRootCount(coeffs: Coefficients, a: number, b: number): number {
  if (!(a <= b)) throw new RangeError('sturmRootCount requires a <= b');
  const seq = sturmSequence(coeffs);
  const va = signChanges(seq.map((p) => polyval(p, a)));
  const vb = signChanges(seq.map((p) => polyval(p, b)));
  return va - vb;
}

/** Number of sign changes in the coefficient list: an upper bound on the positive real roots. */
export function descartesSignChanges(coeffs: Coefficients): number {
  return signChanges(coefficientVector(coeffs));
}

/**
 * Disjoint intervals (a, b] each containing exactly one real root of the
 * polynomial, found by bisection on Sturm counts inside the Cauchy bound.
 * `bound` overrides the Cauchy bound; `minWidth` stops bisection early. Matrix coefficients
 * produce a two-column interval matrix in the same storage, with one row per interval.
 */
export function isolateRealRoots(
  coeffs: readonly number[],
  opts?: IsolationOptions
): Array<[number, number]>;
export function isolateRealRoots(coeffs: VectorMatrix, opts?: IsolationOptions): OutputMatrix;
export function isolateRealRoots(
  coeffs: Coefficients,
  opts?: IsolationOptions
): Array<[number, number]> | OutputMatrix {
  const intervals = isolateIntervals(assertNonZero(coeffs), opts);
  return matrixVector(coeffs) ? matrixResult(coeffs, intervals, [intervals.length, 2]) : intervals;
}

interface IsolationOptions {
  bound?: number;
  minWidth?: number;
}

function isolateIntervals(p: number[], opts?: IsolationOptions): Array<[number, number]> {
  if (p.length === 1) return [];
  const lead = Math.abs(p[p.length - 1]);
  let cauchy = 0;
  for (let i = 0; i < p.length - 1; i++) cauchy = Math.max(cauchy, Math.abs(p[i]) / lead);
  const B = opts?.bound ?? 1 + cauchy;
  const minWidth = opts?.minWidth ?? 1e-14;
  const seq = sturmSequence(p);
  const count = (a: number, b: number): number =>
    signChanges(seq.map((q) => polyval(q, a))) - signChanges(seq.map((q) => polyval(q, b)));

  const out: Array<[number, number]> = [];
  const split = (a: number, b: number, n: number): void => {
    if (n === 0) return;
    const m0 = (a + b) / 2;
    // Stop when the interval cannot be bisected in floating point (m0 collides
    // with an endpoint), which also bounds recursion for huge-magnitude roots.
    if (n === 1 || b - a <= minWidth || m0 <= a || m0 >= b) {
      out.push([a, b]);
      return;
    }
    const m = (a + b) / 2;
    split(a, m, count(a, m));
    split(m, b, count(m, b));
  };
  split(-B, B, count(-B, B));
  return out;
}

/**
 * Polish the root `x` of `p` inside the bracket `[lo, hi]` with Newton steps. A step is taken
 * only when it stays inside the bracket and does not increase `|p|`, so the result is never worse
 * than `x`, and a multiple root (where `p'` is about 0, and the step is noise) keeps its value.
 */
function newtonPolish(
  p: readonly number[],
  dp: readonly number[],
  x: number,
  lo: number,
  hi: number
): number {
  let fx = polyval(p as number[], x);
  for (let it = 0; it < 60 && fx !== 0; it++) {
    const slope = polyval(dp as number[], x);
    if (slope === 0) break;
    const next = x - fx / slope;
    if (!(next >= lo && next <= hi) || next === x) break;
    const fNext = polyval(p as number[], next);
    if (Math.abs(fNext) > Math.abs(fx)) break;
    x = next;
    fx = fNext;
  }
  return x;
}

/**
 * Real roots of the polynomial, sorted ascending, each distinct root once. A matrix
 * coefficient vector returns roots in the same orientation and storage.
 *
 * `coeffs` are ascending: `coeffs[i]` multiplies x^i, so `[1, -3, 2]` is `2x^2 - 3x + 1`
 * (roots 1/2 and 1). The zero polynomial throws a `RangeError`.
 *
 * Isolates with `isolateRealRoots`, then refines each interval by bisection on
 * Sturm counts until its width is at most `tol` (default 1e-10, relative to
 * `max(1, |x|)`). Bisection on counts (rather than sign changes) also handles
 * even-multiplicity roots, where the sign does not change. Then each root is polished by Newton
 * steps inside its bracket, so a simple root is accurate to about the rounding error of the
 * polynomial value (`realRoots([1, -3, 2])` is `[0.5, 1]`, not `[0.49999999999..., 1.00000000002...]`).
 * A multiple root is flat, so it keeps the accuracy of the bisection (about sqrt of the machine
 * epsilon).
 */
export function realRoots(coeffs: readonly number[], tol?: number): number[];
export function realRoots(coeffs: VectorMatrix, tol?: number): OutputMatrix;
export function realRoots(coeffs: Coefficients, tol = 1e-10): number[] | OutputMatrix {
  const p = assertNonZero(coeffs);
  const dp = derivative(p);
  const seq = sturmSequence(p);
  const count = (a: number, b: number): number =>
    signChanges(seq.map((q) => polyval(q, a))) - signChanges(seq.map((q) => polyval(q, b)));
  const roots = isolateIntervals(p).map(([a0, b0]) => {
    let lo = a0;
    let hi = b0;
    // Relative-or-absolute tolerance plus an iteration cap: at |x| ~ 1e6 the
    // float spacing exceeds an absolute 1e-10, so `hi - lo > tol` never fails.
    for (let it = 0; it < 2200 && hi - lo > tol * Math.max(1, Math.abs(lo), Math.abs(hi)); it++) {
      const m = (lo + hi) / 2;
      if (m <= lo || m >= hi) break;
      if (count(lo, m) === 1) hi = m;
      else lo = m;
    }
    return newtonPolish(p, dp, (lo + hi) / 2, lo, hi);
  });
  return matrixVector(coeffs) ? vectorResult(coeffs, roots) : roots;
}
