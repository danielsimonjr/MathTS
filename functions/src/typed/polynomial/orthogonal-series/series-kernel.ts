/**
 * Operations on polynomial series `c_0·P_0 + c_1·P_1 + ...` for any {@link SeriesFamily}.
 *
 * The recurrence of the family gives the multiplication by `x`, the Vandermonde rows, the
 * Jacobi (companion) matrix and Clenshaw's sum. Clenshaw's sum runs on numbers for an evaluation
 * and on series for a product or a change of basis. The antiderivative of the family gives the
 * integral, and its inversion gives the derivative. All coefficient order is ascending, as in
 * `numpy.polynomial`.
 *
 * @packageDocumentation
 */

import type { Complex } from '@danielsimonjr/mathts-core';
import { eigvals, lstsq } from '@danielsimonjr/mathts-matrix';
import { assertAllocSize } from '../../../shared/limits.js';
import { complexDiv, type ComplexPair } from '../helpers.js';
import { polyroots } from '../roots.js';
import { MAX_POLYNOMIAL_DEGREE } from '../size-limits.js';
import { POWER_FAMILY, type SeriesFamily } from './series-families.js';
import { broadcastPairs, elementCount, writeSplit, type SplitArray } from './split-array.js';

/** Coefficients of one series with separate real and imaginary parts (`im` is null when real). */
export interface Series {
  /** Real parts, ascending. */
  readonly re: number[];
  /** Imaginary parts, ascending, or null for a real series. */
  readonly im: number[] | null;
}

/** Drop the trailing coefficients of magnitude at most `tol`; the zero series is `[0]`. */
export function trimSeries({ re, im }: Series, tol = 0): Series {
  const small = (k: number) =>
    im === null ? Math.abs(re[k]) <= tol : Math.hypot(re[k], im[k]) <= tol;
  let length = re.length;
  while (length > 0 && small(length - 1)) length--;
  if (length === 0) return { re: [0], im: im === null ? null : [0] };
  return { re: re.slice(0, length), im: im === null ? null : im.slice(0, length) };
}

/** Lift a real linear map on coefficient arrays to complex series. */
function linear({ re, im }: Series, map: (c: number[]) => number[]): Series {
  return { re: map(re), im: im === null ? null : map(im) };
}

/** `p + factor·q` for coefficient arrays of any lengths. */
function addScaled(p: readonly number[], q: readonly number[], factor: number): number[] {
  const out = new Array<number>(Math.max(p.length, q.length));
  for (let k = 0; k < out.length; k++) {
    out[k] = k >= q.length ? p[k] : k >= p.length ? factor * q[k] : p[k] + factor * q[k];
  }
  return out;
}

/** Imaginary parts of a series, as zeros when the series is real. */
function imaginary({ re, im }: Series): number[] {
  return im ?? new Array<number>(re.length).fill(0);
}

/** Sum (`sign` 1) or difference (`sign` -1) of two series. */
export function addSeries(p: Series, q: Series, sign: 1 | -1): Series {
  const real = p.im === null && q.im === null;
  return trimSeries({
    re: addScaled(p.re, q.re, sign),
    im: real ? null : addScaled(imaginary(p), imaginary(q), sign),
  });
}

/** Multiply a real coefficient array by `x`; the result has one more coefficient. */
function timesX(family: SeriesFamily, c: readonly number[]): number[] {
  const out = new Array<number>(c.length + 1).fill(0);
  for (let k = 0; k < c.length; k++) {
    const step = family.recurrence(k);
    out[k + 1] += (c[k] * step.d) / step.a;
    if (step.b !== 0) out[k] -= (c[k] * step.b) / step.a;
    if (k > 0 && step.c !== 0) out[k - 1] += (c[k] * step.c) / step.a;
  }
  return out;
}

/** Product of a series with the independent variable. */
export function mulxSeries(family: SeriesFamily, c: Series): Series {
  return trimSeries(linear(c, (part) => timesX(family, part)));
}

/**
 * Clenshaw's sum with series in place of numbers: `Σ c_k·P_k(X)·start`, where `X` is the linear
 * operator `apply` (for example the multiplication by `x` in some basis).
 */
function clenshawOperator(
  family: SeriesFamily,
  c: readonly number[],
  apply: (series: number[]) => number[],
  start: readonly number[]
): number[] {
  let next: number[] = start.map((v) => v * c[c.length - 1]);
  let afterNext: number[] = [0];
  for (let k = c.length - 2; k >= 0; k--) {
    const { a, b, d } = family.recurrence(k);
    const tail = family.recurrence(k + 1);
    const image = apply(next);
    const current = new Array<number>(Math.max(image.length, start.length));
    for (let i = 0; i < current.length; i++) {
      let value = (a * (image[i] ?? 0) + (b === 0 ? 0 : b * (next[i] ?? 0))) / d;
      if (i < start.length) value += c[k] * start[i];
      if (tail.c !== 0 && i < afterNext.length) value -= (tail.c * afterNext[i]) / tail.d;
      current[i] = value;
    }
    afterNext = next;
    next = current;
  }
  return next;
}

/** Product of two real coefficient arrays. */
function multiplyReal(family: SeriesFamily, p: readonly number[], q: readonly number[]): number[] {
  if (family.product !== undefined) return family.product(p, q);
  const [short, long] = p.length > q.length ? [q, p] : [p, q];
  return clenshawOperator(family, short, (s) => timesX(family, s), long);
}

/** Product of two series. */
export function mulSeries(fn: string, family: SeriesFamily, p: Series, q: Series): Series {
  assertAllocSize(fn, [p.re.length, q.re.length]);
  const times = (a: number[], b: number[]) => multiplyReal(family, a, b);
  const re = times(p.re, q.re);
  if (p.im === null && q.im === null) return trimSeries({ re, im: null });
  const pIm = imaginary(p);
  const qIm = imaginary(q);
  return trimSeries({
    re: addScaled(re, times(pIm, qIm), -1),
    im: addScaled(times(p.re, qIm), times(pIm, q.re), 1),
  });
}

/** Coefficients of `P_i·c` for `i = 0 .. count - 1`, from the recurrence of the family. */
function basisProducts(family: SeriesFamily, c: readonly number[], count: number): number[][] {
  const rows: number[][] = [c.slice()];
  for (let i = 0; i + 1 < count; i++) {
    const { a, b, c: down, d } = family.recurrence(i);
    const image = timesX(family, rows[i]);
    const row = image.map((v, k) => {
      let value = a * v;
      if (b !== 0 && k < rows[i].length) value += b * rows[i][k];
      if (down !== 0 && k < rows[i - 1].length) value -= down * rows[i - 1][k];
      return value / d;
    });
    rows.push(row);
  }
  return rows;
}

/**
 * Quotient and remainder of a division: `p = quotient·q + remainder` with
 * `deg remainder < deg q`.
 *
 * @throws RangeError when `q` is the zero series
 */
export function divSeries(
  fn: string,
  family: SeriesFamily,
  dividend: Series,
  divisor: Series
): { quotient: Series; remainder: Series } {
  const p = trimSeries(dividend);
  const q = trimSeries(divisor);
  const lead = q.re.length - 1;
  if (q.re[lead] === 0 && (q.im === null || q.im[lead] === 0)) {
    throw new RangeError(`${fn}: division by the zero series`);
  }
  const complex = p.im !== null || q.im !== null;
  const count = p.re.length - lead;
  if (count <= 0) return { quotient: { re: [0], im: complex ? [0] : null }, remainder: p };

  assertAllocSize(fn, [count, p.re.length]);
  const re = p.re.slice();
  const im = imaginary(p).slice();
  const quoRe = new Array<number>(count).fill(0);
  const quoIm = new Array<number>(count).fill(0);
  const rowsRe = basisProducts(family, q.re, count);
  const rowsIm = q.im === null ? null : basisProducts(family, q.im, count);
  for (let i = count - 1; i >= 0; i--) {
    const top = i + lead;
    const row = rowsRe[i];
    if (!complex) {
      const factor = re[top] / row[top];
      for (let k = 0; k < top; k++) re[k] -= factor * row[k];
      quoRe[i] = factor;
      continue;
    }
    const rowIm = rowsIm?.[i];
    const factor = complexDiv(re[top], im[top], row[top], rowIm?.[top] ?? 0);
    for (let k = 0; k < top; k++) {
      const other = rowIm?.[k] ?? 0;
      re[k] -= factor.re * row[k] - factor.im * other;
      im[k] -= factor.re * other + factor.im * row[k];
    }
    quoRe[i] = factor.re;
    quoIm[i] = factor.im;
  }
  const rest = Math.max(1, lead);
  const zeroRest = lead === 0;
  return {
    quotient: { re: quoRe, im: complex ? quoIm : null },
    remainder: trimSeries({
      re: zeroRest ? [0] : re.slice(0, rest),
      im: complex ? (zeroRest ? [0] : im.slice(0, rest)) : null,
    }),
  };
}

/** Non-negative integer power of a series by repeated squaring. */
export function powSeries(fn: string, family: SeriesFamily, c: Series, power: number): Series {
  const base = trimSeries(c);
  if ((base.re.length - 1) * power > MAX_POLYNOMIAL_DEGREE) {
    throw new RangeError(
      `${fn}: resulting degree ${(base.re.length - 1) * power} exceeds maximum supported degree ${MAX_POLYNOMIAL_DEGREE}`
    );
  }
  let result: Series = { re: [1], im: base.im === null ? null : [0] };
  let square = base;
  for (let left = power; left > 0;) {
    if (left % 2 === 1) result = mulSeries(fn, family, result, square);
    left = Math.floor(left / 2);
    if (left > 0) square = mulSeries(fn, family, square, square);
  }
  return result;
}

/** Derivative of a real coefficient array of at least two coefficients. */
function differentiateReal(family: SeriesFamily, c: readonly number[]): number[] {
  const degree = c.length - 1;
  // `scaled[k]` is `out[k] / up_k`, the contribution of `∫P_k` to the coefficient of `P_{k+1}`.
  const scaled = new Array<number>(degree + 2).fill(0);
  const out = new Array<number>(degree + 1).fill(0);
  for (let k = degree - 1; k >= 0; k--) {
    let value = c[k + 1];
    const { same } = family.antiderivative(k + 1);
    if (same !== 0) value -= same * out[k + 1];
    const above = family.antiderivative(k + 2);
    if (Number.isFinite(above.down)) value -= (scaled[k + 2] * above.up) / above.down;
    scaled[k] = value;
    out[k] = family.antiderivative(k).up * value;
  }
  return out.slice(0, degree);
}

/** Derivative of order `m`, with a factor `scl` at each step. */
export function derivativeReal(
  family: SeriesFamily,
  c: readonly number[],
  m: number,
  scl: number
): number[] {
  if (m > 0 && m >= c.length) return [0];
  let out = c.slice();
  for (let step = 0; step < m; step++) {
    out = differentiateReal(
      family,
      out.map((v) => v * scl)
    );
  }
  return out;
}

/**
 * One integration step: `scl·∫` of a real coefficient array with the value `constant` at `lbnd`.
 */
export function integralReal(
  family: SeriesFamily,
  c: readonly number[],
  constant: number,
  lbnd: number,
  scl: number
): number[] {
  const out = new Array<number>(c.length + 1).fill(0);
  for (let k = 0; k < c.length; k++) {
    const { up, same, down } = family.antiderivative(k);
    const value = c[k] * scl;
    out[k + 1] += value / up;
    if (same !== 0) out[k] += same * value;
    if (Number.isFinite(down)) out[k - 1] += value / down;
  }
  out[0] += constant - evaluateReal(tabulate(family, out.length), out, 0, 1, lbnd);
  return out;
}

/** Recurrence coefficients of the first steps of a family, as arrays. */
interface RecurrenceTable {
  readonly length: number;
  readonly a: number[];
  readonly b: number[];
  readonly c: number[];
  readonly d: number[];
}

/** Tabulate the recurrence for a series of `length` coefficients. */
function tabulate(family: SeriesFamily, length: number): RecurrenceTable {
  const steps = Array.from({ length }, (_, k) => family.recurrence(k));
  return {
    length,
    a: steps.map((s) => s.a),
    b: steps.map((s) => s.b),
    c: steps.map((s) => s.c),
    d: steps.map((s) => s.d),
  };
}

/**
 * `P_0(x) = 1`, but NaN for a NaN or infinite `x`, as NumPy returns: a constant series does not hide
 * a missing sample.
 */
export const unitAt = (x: number): number => (Number.isFinite(x) ? 1 : NaN);

/** Clenshaw's sum at a real point for the coefficients at `offset + k·stride`. */
function evaluateReal(
  table: RecurrenceTable,
  coef: readonly number[],
  offset: number,
  stride: number,
  x: number
): number {
  const { length, a, b, c, d } = table;
  let next = coef[offset + (length - 1) * stride];
  if (length === 1) return next * unitAt(x);
  let afterNext = 0;
  for (let k = length - 2; k >= 0; k--) {
    let value = coef[offset + k * stride] + ((a[k] * x + b[k]) * next) / d[k];
    if (c[k + 1] !== 0) value -= (c[k + 1] * afterNext) / d[k + 1];
    afterNext = next;
    next = value;
  }
  return next;
}

/** Clenshaw's sum at a complex point; `coefIm` is null for real coefficients. */
function evaluateComplex(
  table: RecurrenceTable,
  coefRe: readonly number[],
  coefIm: readonly number[] | null,
  offset: number,
  stride: number,
  x: ComplexPair
): ComplexPair {
  const { length, a, b, c, d } = table;
  const last = offset + (length - 1) * stride;
  let nextRe = coefRe[last];
  let nextIm = coefIm?.[last] ?? 0;
  if (length === 1) {
    const unit = unitAt(x.re) * unitAt(x.im);
    return { re: nextRe * unit, im: nextIm * unit };
  }
  let afterRe = 0;
  let afterIm = 0;
  for (let k = length - 2; k >= 0; k--) {
    const at = offset + k * stride;
    const factorRe = a[k] * x.re + b[k];
    const factorIm = a[k] * x.im;
    let re = coefRe[at] + (factorRe * nextRe - factorIm * nextIm) / d[k];
    let im = (coefIm?.[at] ?? 0) + (factorRe * nextIm + factorIm * nextRe) / d[k];
    if (c[k + 1] !== 0) {
      re -= (c[k + 1] * afterRe) / d[k + 1];
      im -= (c[k + 1] * afterIm) / d[k + 1];
    }
    afterRe = nextRe;
    afterIm = nextIm;
    nextRe = re;
    nextIm = im;
  }
  return { re: nextRe, im: nextIm };
}

/**
 * Evaluate series at points, with the shape rules of `numpy.polynomial.*.*val`.
 *
 * The first axis of `c` is the degree. With `tensor`, every series of `c` is evaluated at every
 * point (shape `[...c.shape.slice(1), ...x.shape]`); without it, the points broadcast against
 * the series.
 */
export function evaluateSeries(
  fn: string,
  family: SeriesFamily,
  x: SplitArray,
  c: SplitArray,
  tensor: boolean
): SplitArray {
  const rest = c.shape.slice(1);
  const stride = elementCount(rest);
  let shape: number[];
  let seriesAt: (i: number) => number;
  let pointAt: (i: number) => number;
  if (tensor) {
    shape = [...rest, ...x.shape];
    assertAllocSize(fn, shape);
    const points = x.re.length;
    seriesAt = (i) => Math.floor(i / points);
    pointAt = (i) => i % points;
  } else {
    const pairs = broadcastPairs(fn, rest, x.shape);
    shape = pairs.shape;
    seriesAt = (i) => pairs.left[i];
    pointAt = (i) => pairs.right[i];
  }
  const table = tabulate(family, c.shape[0]);
  const total = elementCount(shape);
  const re = new Array<number>(total);
  if (x.im === null && c.im === null) {
    for (let i = 0; i < total; i++) {
      re[i] = evaluateReal(table, c.re, seriesAt(i), stride, x.re[pointAt(i)]);
    }
    return { shape, re, im: null };
  }
  const im = new Array<number>(total);
  for (let i = 0; i < total; i++) {
    const p = pointAt(i);
    const point = { re: x.re[p], im: x.im?.[p] ?? 0 };
    const value = evaluateComplex(table, c.re, c.im, seriesAt(i), stride, point);
    re[i] = value.re;
    im[i] = value.im;
  }
  return { shape, re, im };
}

/** Values `P_0(x) .. P_deg(x)` along a new last axis; the shape is `[...x.shape, deg + 1]`. */
export function vandermonde(
  fn: string,
  family: SeriesFamily,
  x: SplitArray,
  deg: number
): SplitArray {
  const width = deg + 1;
  const shape = [...x.shape, width];
  assertAllocSize(fn, shape);
  const { a, b, c, d } = tabulate(family, width);
  const count = x.re.length;
  const re = new Array<number>(count * width);
  const im = x.im === null ? null : new Array<number>(count * width);
  for (let i = 0; i < count; i++) {
    const row = i * width;
    const xr = x.re[i];
    const xi = x.im?.[i] ?? 0;
    re[row] = unitAt(xr) * unitAt(xi);
    if (im !== null) im[row] = 0;
    for (let k = 0; k < deg; k++) {
      const at = row + k;
      const factor = a[k] * xr + b[k];
      const before = k > 0 && c[k] !== 0 ? c[k] : 0;
      if (im === null) {
        re[at + 1] = (factor * re[at] - (before === 0 ? 0 : before * re[at - 1])) / d[k];
        continue;
      }
      const factorIm = a[k] * xi;
      const downRe = before === 0 ? 0 : before * re[at - 1];
      const downIm = before === 0 ? 0 : before * im[at - 1];
      re[at + 1] = (factor * re[at] - factorIm * im[at] - downRe) / d[k];
      im[at + 1] = (factor * im[at] + factorIm * re[at] - downIm) / d[k];
    }
  }
  return { shape, re, im };
}

/** Row-wise outer product of matrices with the same leading shape: the N-D Vandermonde matrix. */
export function outerColumns(fn: string, left: SplitArray, right: SplitArray): SplitArray {
  const lead = left.shape.slice(0, -1);
  const rows = elementCount(lead);
  const nl = left.shape[left.shape.length - 1];
  const nr = right.shape[right.shape.length - 1];
  const shape = [...lead, nl * nr];
  assertAllocSize(fn, shape);
  const complex = left.im !== null || right.im !== null;
  const re: number[] = [];
  const im: number[] = [];
  for (let row = 0; row < rows; row++) {
    for (let i = 0; i < nl; i++) {
      const p = row * nl + i;
      for (let j = 0; j < nr; j++) {
        const q = row * nr + j;
        const pi = left.im?.[p] ?? 0;
        const qi = right.im?.[q] ?? 0;
        re.push(complex ? left.re[p] * right.re[q] - pi * qi : left.re[p] * right.re[q]);
        if (complex) im.push(left.re[p] * qi + pi * right.re[q]);
      }
    }
  }
  return { shape, re, im: complex ? im : null };
}

/**
 * Coefficients in `target` of the series `c` of `family` at the point `off + scl·x`.
 *
 * With `off = 0` and `scl = 1`, this is the change of basis.
 */
export function composeLine(
  family: SeriesFamily,
  c: Series,
  target: SeriesFamily,
  off = 0,
  scl = 1
): Series {
  const apply = (series: number[]): number[] => {
    const image = timesX(target, series);
    if (scl !== 1) for (let k = 0; k < image.length; k++) image[k] *= scl;
    return off === 0 ? image : addScaled(image, series, off);
  };
  return trimSeries(linear(c, (part) => clenshawOperator(family, part, apply, [1])));
}

/** Coefficients of the straight line `off + scl·x`. */
export function lineSeries(family: SeriesFamily, off: number, scl: number): number[] {
  if (scl === 0) return [off];
  const { a, b, d } = family.recurrence(0);
  return [b === 0 ? off : off - (scl * b) / a, (scl * d) / a];
}

/** Relative size below which the imaginary parts of a product of conjugate roots are rounding. */
const CONJUGATE_TOLERANCE = 1e-12;

/** Series with leading power coefficient 1 and the given roots, by a balanced product tree. */
export function seriesFromRoots(fn: string, family: SeriesFamily, roots: Series): Series {
  const count = roots.re.length;
  if (count > MAX_POLYNOMIAL_DEGREE) {
    throw new RangeError(
      `${fn}: root count ${count} exceeds maximum supported degree ${MAX_POLYNOMIAL_DEGREE}`
    );
  }
  if (count === 0) return { re: [1], im: null };
  const order = Array.from({ length: count }, (_, i) => i).sort(
    (i, j) => roots.re[i] - roots.re[j] || (roots.im?.[i] ?? 0) - (roots.im?.[j] ?? 0)
  );
  let factors = order.map((i): Series => {
    const im = roots.im?.[i] ?? 0;
    return { re: lineSeries(family, -roots.re[i], 1), im: im === 0 ? null : [-im, 0] };
  });
  while (factors.length > 1) {
    const half = factors.length >> 1;
    const merged = Array.from({ length: half }, (_, i) =>
      mulSeries(fn, family, factors[i], factors[i + half])
    );
    if (factors.length % 2 === 1) {
      merged[0] = mulSeries(fn, family, merged[0], factors[factors.length - 1]);
    }
    factors = merged;
  }
  const { re, im } = factors[0];
  if (im === null) return factors[0];
  const size = re.reduce((max, v, k) => Math.max(max, Math.hypot(v, im[k])), 1);
  const real = im.every((v) => Math.abs(v) <= CONJUGATE_TOLERANCE * size);
  return { re, im: real ? null : im };
}

/**
 * Companion matrix in the scaled basis where the Jacobi part is symmetric, as in
 * `numpy.polynomial.*.*companion`. Its eigenvalues are the roots of the series.
 */
export function companionSeries(fn: string, family: SeriesFamily, c: Series): SplitArray {
  const n = c.re.length - 1;
  if (n < 1) throw new RangeError(`${fn}: series must have degree at least 1`);
  if (n > MAX_POLYNOMIAL_DEGREE) {
    throw new RangeError(
      `${fn}: series degree ${n} exceeds maximum supported degree ${MAX_POLYNOMIAL_DEGREE}`
    );
  }
  const re = new Array<number>(n * n).fill(0);
  const im = c.im === null ? null : new Array<number>(n * n).fill(0);
  // x·P_k = up_k·P_{k+1} + mid_k·P_k + down_k·P_{k-1}; `scale[k]` symmetrizes the matrix.
  const step = (k: number) => {
    const { a, b, c: down, d } = family.recurrence(k);
    return { up: d / a, mid: b === 0 ? 0 : -b / a, down: down / a };
  };
  const scale = new Array<number>(n);
  scale[n - 1] = 1;
  for (let k = n - 1; k >= 0; k--) {
    const { up, mid } = step(k);
    re[k * n + k] = mid;
    if (k === n - 1) continue;
    const { down } = step(k + 1);
    const off = Math.sign(up) * Math.sqrt(up * down);
    re[k * n + k + 1] = off;
    re[(k + 1) * n + k] = off;
    scale[k] = scale[k + 1] / Math.sqrt(down / up);
  }
  const { up } = step(n - 1);
  for (let k = 0; k < n; k++) {
    const ratio = complexDiv(c.re[k], c.im?.[k] ?? 0, c.re[n], c.im?.[n] ?? 0);
    re[k * n + n - 1] -= ratio.re * scale[k] * up;
    if (im !== null) im[k * n + n - 1] -= ratio.im * scale[k] * up;
  }
  return { shape: [n, n], re, im };
}

/** Magnitude of a complex pair. */
const modulus = (z: ComplexPair) => Math.hypot(z.re, z.im);

/**
 * All roots of a series, sorted by real part and then by imaginary part.
 *
 * The roots of a real series are the eigenvalues of its companion matrix. A complex series goes
 * through the power basis to {@link polyroots}. Newton steps on the series itself then refine
 * each root while they reduce the residual and stay clear of the other roots.
 */
export function rootsSeries(fn: string, family: SeriesFamily, c: Series): ComplexPair[] {
  const n = c.re.length - 1;
  if (n < 1) return [];
  const { shape, re, im } = companionSeries(fn, family, c);
  let start: ComplexPair[];
  if (n === 1) {
    start = [{ re: re[0], im: im?.[0] ?? 0 }];
  } else if (im === null) {
    // The reversed matrix has its large entries in the first column, which suits the QR sweep.
    const size = shape[0];
    const rows = Array.from({ length: size }, (_, i) =>
      re.slice(re.length - (i + 1) * size, re.length - i * size).reverse()
    );
    start = eigvals(rows);
  } else {
    const power = composeLine(family, c, POWER_FAMILY);
    start = polyroots(
      writeSplit({ shape: [power.re.length], re: power.re, im: power.im }) as Complex[]
    );
  }
  const slope = linear(c, (part) => derivativeReal(family, part, 1, 1));
  const table = tabulate(family, n + 1);
  const slopeTable = tabulate(family, n);
  const valueAt = (z: ComplexPair) => evaluateComplex(table, c.re, c.im, 0, 1, z);
  const roots = start.map((initial, i) => {
    let gap = Infinity;
    start.forEach((other, j) => {
      if (j !== i) gap = Math.min(gap, Math.hypot(initial.re - other.re, initial.im - other.im));
    });
    let z: ComplexPair = { re: initial.re, im: initial.im };
    let value = valueAt(z);
    for (let iteration = 0; iteration < 4 && modulus(value) > 0; iteration++) {
      const rate = evaluateComplex(slopeTable, slope.re, slope.im, 0, 1, z);
      const move = complexDiv(value.re, value.im, rate.re, rate.im);
      const candidate = { re: z.re - move.re, im: z.im - move.im };
      if (!(Math.hypot(candidate.re - initial.re, candidate.im - initial.im) < gap / 4)) break;
      const nextValue = valueAt(candidate);
      if (!(modulus(nextValue) < modulus(value))) break;
      z = candidate;
      value = nextValue;
    }
    return z;
  });
  return roots.sort((p, q) => p.re - q.re || p.im - q.im);
}

/** Least-squares system solved by {@link fitSeries}. */
export interface SeriesFitSolution {
  /** Coefficients, shape `[max(degrees) + 1, ...columns]`. */
  readonly coefficients: SplitArray;
  /** Sum of squared weighted residuals of each column; empty for a rank-deficient or square system. */
  readonly residuals: number[];
  /** Effective rank of the scaled Vandermonde matrix. */
  readonly rank: number;
  /** Singular values of the scaled Vandermonde matrix, descending. */
  readonly singularValues: number[];
}

/**
 * Weighted least-squares fit of the basis polynomials of the given degrees.
 *
 * Each column of the Vandermonde matrix is scaled to unit norm before the SVD solve, as in
 * `numpy.polynomial.polyutils._fit`.
 */
export function fitSeries(
  fn: string,
  family: SeriesFamily,
  x: readonly number[],
  y: SplitArray,
  degrees: readonly number[],
  weights: readonly number[] | null,
  rcond: number
): SeriesFitSolution {
  const rows = x.length;
  const top = degrees[degrees.length - 1];
  const van = vandermonde(fn, family, { shape: [rows], re: x.slice(), im: null }, top).re;
  const weight = (i: number) => (weights === null ? 1 : weights[i]);
  const design = Array.from({ length: rows }, (_, i) =>
    degrees.map((k) => van[i * (top + 1) + k] * weight(i))
  );
  const norms = degrees.map((_, j) => {
    let sum = 0;
    for (const row of design) sum += row[j] * row[j];
    return sum === 0 ? 1 : Math.sqrt(sum);
  });
  for (const row of design) for (let j = 0; j < row.length; j++) row[j] /= norms[j];

  const columns = y.shape.length === 1 ? 1 : y.shape[1];
  const parts = y.im === null ? [y.re] : [y.re, y.im];
  const rhs = Array.from({ length: rows }, (_, i) =>
    parts.flatMap((part) =>
      Array.from({ length: columns }, (_unused, j) => part[i * columns + j] * weight(i))
    )
  );
  const solved = lstsq(design, rhs, { fullOutput: true, rcond });
  const pick = (part: number): number[] => {
    const out = new Array<number>((top + 1) * columns).fill(0);
    degrees.forEach((k, row) => {
      for (let j = 0; j < columns; j++) {
        out[k * columns + j] = solved.x[row][part * columns + j] / norms[row];
      }
    });
    return out;
  };
  const residuals =
    y.im === null
      ? solved.residuals
      : solved.residuals.slice(0, columns).map((v, j) => v + solved.residuals[columns + j]);
  return {
    coefficients: {
      shape: y.shape.length === 1 ? [top + 1] : [top + 1, columns],
      re: pick(0),
      im: y.im === null ? null : pick(1),
    },
    residuals,
    rank: solved.rank,
    singularValues: solved.singularValues,
  };
}
