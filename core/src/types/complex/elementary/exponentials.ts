import { type ComplexOut, signbit, scalePow2 } from './helpers.js';
import { complexInverseParts } from './division.js';

// =============================================================================
// exp, sinh, cosh (overflow-safe; C99 G.6.3.1, G.6.2.4, G.6.2.5)
// =============================================================================

/** ln 2 split so that k·LN2_HI is exact for |k| < 2^21 (fdlibm `ln2_hi`, `ln2_lo`). */
const LN2_HI = 6.9314718036912381649e-1;

const LN2_LO = 1.90821492927058770002e-10;

/**
 * `e^x · c · 2^h` for x ≥ 0 (h is 0 or −1) without the spurious overflow or underflow of
 * `Math.exp(x)·c`. Above 709, `e^x = e^r · 2^k` with `r = x − k·ln 2` reduced exactly
 * (Cody and Waite), and `c = m · 2^j` with `m ∈ [1, 2)`; the product `e^r · m` is a normal number
 * and the power of two `2^(k + j + h)` is applied last. So a small `c` (down to the smallest
 * subnormal) keeps a finite, correctly scaled result up to x ≈ 1455.
 */
function expTimes(x: number, c: number, h: number): number {
  if (x <= 709) return Math.exp(x) * c * (h === 0 ? 1 : 0.5);
  if (c === 0 || c !== c) return c;
  if (x > 1456) return Infinity * c;
  const k = Math.round(x / Math.LN2);
  const r = x - k * LN2_HI - k * LN2_LO;
  const j = Math.floor(Math.log2(Math.abs(c)));
  const m = scalePow2(c, -j);
  return scalePow2(Math.exp(r) * m, k + j + h);
}

/** exp(x + iy) into `out`. */
export function complexExpParts(x: number, y: number, out: ComplexOut): void {
  if (y === 0) {
    out.re = Math.exp(x);
    out.im = y;
    return;
  }
  if (Math.abs(x) === Infinity && !Number.isFinite(y)) {
    // C99: exp(+∞ ± i∞) = ±∞ + iNaN, exp(−∞ ± i∞) = ±0 ± i0.
    out.re = x > 0 ? Infinity : 0;
    out.im = x > 0 ? NaN : 0;
    return;
  }
  const c = Math.cos(y);
  const s = Math.sin(y);
  if (x > 709) {
    out.re = expTimes(x, c, 0);
    out.im = expTimes(x, s, 0);
    return;
  }
  const e = Math.exp(x);
  out.re = e * c;
  out.im = e * s;
}

/**
 * sinh(x + iy) = sinh x·cos y + i·cosh x·sin y into `out`, for finite x and y. Above |x| = 709,
 * `sinh x` and `cosh x` are `±e^|x|/2` to the last bit and the product is formed by `expTimes`,
 * so a small `cos y` or `sin y` keeps a finite part, and an exact zero part keeps its IEEE sign
 * (no `∞·0 = NaN` for a finite argument). Non-finite arguments: see `nonFiniteSinh`.
 */
export function complexSinhParts(x: number, y: number, out: ComplexOut): void {
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    nonFiniteSinh(x, y, out);
    return;
  }
  if (y === 0) {
    out.re = Math.sinh(x);
    out.im = y;
    return;
  }
  if (x === 0) {
    out.re = x * Math.cos(y);
    out.im = Math.sin(y);
    return;
  }
  const ax = Math.abs(x);
  const c = Math.cos(y);
  const s = Math.sin(y);
  if (ax > 709) {
    const re = expTimes(ax, c, -1);
    out.re = x < 0 ? -re : re;
    out.im = expTimes(ax, s, -1);
    return;
  }
  out.re = Math.sinh(x) * c;
  out.im = Math.cosh(x) * s;
}

/** C99 Annex G.6.2.5 limits for complex sinh. */
function nonFiniteSinh(x: number, y: number, out: ComplexOut): void {
  if (y === 0) {
    out.re = x;
    out.im = y;
  } else if (!Number.isFinite(y)) {
    out.re = x === 0 || Math.abs(x) === Infinity ? x : NaN;
    out.im = NaN;
  } else {
    out.re = x * Math.cos(y);
    out.im = Math.abs(x) * Math.sin(y);
  }
}

/** C99 Annex G.6.2.4 limits for complex cosh. */
function nonFiniteCosh(x: number, y: number, out: ComplexOut): void {
  if (y === 0) {
    out.re = Math.abs(x);
    out.im = signbit(x) ? -y : y;
  } else if (!Number.isFinite(y)) {
    out.re = Math.abs(x) === Infinity ? Infinity : NaN;
    out.im = x === 0 ? 0 : NaN;
  } else {
    out.re = Math.abs(x) * Math.cos(y);
    out.im = x * Math.sin(y);
  }
}

/** cosh(x + iy) = cosh x·cos y + i·sinh x·sin y into `out` (see `complexSinhParts`). */
export function complexCoshParts(x: number, y: number, out: ComplexOut): void {
  if (!Number.isFinite(x) || !Number.isFinite(y)) {
    nonFiniteCosh(x, y, out);
    return;
  }
  if (y === 0) {
    out.re = Math.cosh(x);
    out.im = x !== x ? y : signbit(x) !== signbit(y) ? -0 : 0;
    return;
  }
  if (x === 0) {
    out.re = Math.cos(y);
    out.im = x * Math.sin(y);
    return;
  }
  const ax = Math.abs(x);
  const c = Math.cos(y);
  const s = Math.sin(y);
  if (ax > 709) {
    out.re = expTimes(ax, c, -1);
    const im = expTimes(ax, s, -1);
    out.im = x < 0 ? -im : im;
    return;
  }
  out.re = Math.cosh(x) * c;
  out.im = Math.sinh(x) * s;
}

/** Beyond this |x|, e^(−2|x|) < 2^-55 and 1/cosh, 1/sinh are 2e^(−|x|) times a unit factor. */
const RECIPROCAL_ASYMPTOTE = 20;

/**
 * sech(x + iy) = 1/cosh(x + iy) into `out`. For |x| > 20, `cosh z = (e^|x|/2)(cos y +
 * i·sign(x)·sin y)(1 + O(e^(−2|x|)))`, so `sech z = 2e^(−|x|)(cos y − i·sign(x)·sin y)`, which
 * stays finite (or underflows gradually) where `cosh` itself overflows. Otherwise the reciprocal
 * of `cosh` by Smith's method.
 */
export function complexSechParts(x: number, y: number, out: ComplexOut): void {
  const ax = Math.abs(x);
  if (ax > RECIPROCAL_ASYMPTOTE && Number.isFinite(y)) {
    const m = 2 * Math.exp(-ax);
    out.re = m * Math.cos(y);
    const im = m * Math.sin(y);
    out.im = x < 0 ? im : -im;
    return;
  }
  complexCoshParts(x, y, out);
  complexInverseParts(out.re, out.im, out);
}

/** csch(x + iy) = 1/sinh(x + iy) into `out`; for |x| > 20, `2e^(−|x|)(sign(x)·cos y − i·sin y)`. */
export function complexCschParts(x: number, y: number, out: ComplexOut): void {
  const ax = Math.abs(x);
  if (ax > RECIPROCAL_ASYMPTOTE && Number.isFinite(y)) {
    const m = 2 * Math.exp(-ax);
    const re = m * Math.cos(y);
    out.re = x < 0 ? -re : re;
    out.im = -m * Math.sin(y);
    return;
  }
  complexSinhParts(x, y, out);
  complexInverseParts(out.re, out.im, out);
}
