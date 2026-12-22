/**
 * System conversions, ZPK frequency transformations, frequency/zero-phase
 * responses, partial-fraction inversion, root clustering, minimum-phase
 * conversion, and MATLAB Cascaded Transfer Function (CTF) operations
 * (`#1697` / SIG-2-p2 — 25 rows).
 *
 * Pure leaf module; does not import from domain barrels or `factories/`.
 *
 * @packageDocumentation
 */
import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import { lfilter } from './filter-design.js';
import { zpk2sos } from './iir-design.js';
import { tf2ss, type StateSpace } from '../systems/system-response.js';
import { fftExactFloat64 } from '../transforms/fft-core-f64.js';

/** Accepted real or complex root value for `#1697` ZPK routines. */
export type P2RootInput = number | Complex | { readonly re: number; readonly im?: number };

/** Real or complex numeric coefficient vector. */
export type P2RealVec = readonly number[] | Float64Array;

/** Zero-pole-gain representation `{ z, p, k }` with `Complex` roots. */
export interface P2ZpkResult {
  /** Zeros in the complex plane. */
  z: Complex[];
  /** Poles in the complex plane. */
  p: Complex[];
  /** Scalar system gain. */
  k: number;
}

/** Normalized transfer function `{ b, a }`. */
export interface NormalizedTransferFunction {
  /** Numerator coefficients (1-D or 2-D multi-output). */
  b: number[] | number[][];
  /** Denominator coefficients normalized so `a[0] === 1`. */
  a: number[];
}

/** Complex frequency response `{ w, h }`. */
export interface P2FreqResponse {
  /** Frequencies (rad/s, rad/sample, or Hz when `fs` is provided). */
  w: number[];
  /** Complex frequency response values. */
  h: Complex[];
}

/** Options for {@link freqz_zpk} and {@link sosfreqz}. */
export interface P2FreqzOptions {
  /** Number of points or explicit array of evaluation frequencies (default `512`). */
  worN?: number | P2RealVec;
  /** If `true`, evaluate over `[0, 2π)` (or `[0, fs)`); default `false`. */
  whole?: boolean;
  /** Sampling frequency (default `2 * Math.PI`). */
  fs?: number;
}

/** Options for {@link zerophase}. */
export interface ZeroPhaseOptions {
  /** Number of frequency points or explicit evaluation grid (default `512`). */
  n?: number | P2RealVec;
  /** If `true` or `'whole'`, evaluate over `[0, 2π)` (or `[0, fs)`); default `false`. */
  whole?: boolean | 'whole';
  /** Sampling frequency in Hz (default `2 * Math.PI`, rad/sample). */
  fs?: number;
}

/** Result of {@link zerophase}. */
export interface ZeroPhaseResult {
  /** Real-valued zero-phase amplitude response. */
  hr: number[];
  /** Evaluation frequencies (rad/sample or Hz when `fs` is specified). */
  w: number[];
  /** Continuous phase angle `phi(w)` (radians). */
  phi: number[];
}

/** Root-reduction mode for {@link unique_roots}, {@link invres}, and {@link invresz}. */
export type RootClusterMode = 'min' | 'minimum' | 'max' | 'maximum' | 'avg' | 'mean';

/** Result of {@link unique_roots}. */
export interface UniqueRootsResult {
  /** Deduplicated root values. */
  unique: Complex[];
  /** Multiplicity of each deduplicated root. */
  mult: number[];
}

/** Transfer function reconstructed by {@link invres} or {@link invresz}. */
export interface InvResResult {
  /** Reconstructed numerator coefficients (real when inputs are conjugate-symmetric). */
  b: number[] | Complex[];
  /** Reconstructed denominator coefficients (real when poles are conjugate-symmetric). */
  a: number[] | Complex[];
}

/** Options for {@link minimum_phase}. */
export interface MinimumPhaseOptions {
  /** Conversion algorithm: `'homomorphic'` (default) or `'hilbert'`. */
  method?: 'homomorphic' | 'hilbert';
  /** FFT size (defaults to SciPy's `2^ceil(log2(2*(len-1)/0.01))`). */
  nFft?: number;
  /** Halve magnitude spectrum to produce half-length filter (default `true`). */
  half?: boolean;
}

/** Cascaded Transfer Function (CTF) representation returned by {@link ctf}, {@link sos2ctf}, and {@link zp2ctf}. */
export interface CascadeTransferFunction {
  /** Discriminator tag. */
  readonly kind: 'ctf';
  /** Per-section numerator coefficient rows `B[s]`. */
  readonly b: number[][];
  /** Per-section denominator coefficient rows `A[s]`. */
  readonly a: number[][];
  /** Number of cascaded sections. */
  readonly sections: number;
}

/** Filter representation accepted by {@link cascade}. */
export type CascadeFilterInput =
  | CascadeTransferFunction
  | { readonly b: P2RealVec; readonly a?: P2RealVec }
  | { readonly z: readonly P2RootInput[]; readonly p: readonly P2RootInput[]; readonly k: number }
  | readonly (readonly number[])[];

/** Series-cascaded filter object returned by {@link cascade}. */
export interface CascadedFilterObject extends CascadeTransferFunction {
  /** Combined single-section numerator coefficients. */
  readonly combinedB: number[];
  /** Combined single-section denominator coefficients. */
  readonly combinedA: number[];
  /** Filter an input signal `x` through all sections in series. */
  filter(x: P2RealVec): number[];
}

// ---------------------------------------------------------------------------
// Internal Complex & Polynomial Helpers (zero external barrel imports, 0 casts)
// ---------------------------------------------------------------------------

function toComplex(val: unknown, fn: string): Complex {
  if (isComplex(val)) return new Complex(val.re, val.im);
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) throw new RangeError(`${fn}: root must be finite`);
    return new Complex(val, 0);
  }
  if (typeof val === 'object' && val !== null && 're' in val && typeof val.re === 'number') {
    const im = 'im' in val && val.im !== undefined ? val.im : 0;
    if (typeof im !== 'number') {
      throw new TypeError(`${fn}: imaginary part must be a number`);
    }
    if (!Number.isFinite(val.re) || !Number.isFinite(im)) {
      throw new RangeError(`${fn}: root components must be finite`);
    }
    return new Complex(val.re, im);
  }
  throw new TypeError(`${fn}: expected number, Complex, or { re, im }`);
}

function toComplexArray(arr: unknown, fn: string, label: string): Complex[] {
  if (!Array.isArray(arr)) {
    throw new TypeError(`${fn}: ${label} must be an array`);
  }
  return arr.map((v) => toComplex(v, fn));
}

function toRealArray(vec: unknown, fn: string, label: string): number[] {
  if (vec instanceof Float64Array) {
    const out = Array.from(vec);
    for (let i = 0; i < out.length; i++) {
      if (!Number.isFinite(out[i])) throw new RangeError(`${fn}: ${label} must be finite`);
    }
    return out;
  }
  if (!Array.isArray(vec)) {
    throw new TypeError(`${fn}: ${label} must be a numeric array`);
  }
  const out = new Array<number>(vec.length);
  for (let i = 0; i < vec.length; i++) {
    const v = vec[i];
    if (typeof v !== 'number') {
      throw new TypeError(`${fn}: ${label} entries must be numbers`);
    }
    if (!Number.isFinite(v)) {
      throw new RangeError(`${fn}: ${label} entries must be finite`);
    }
    out[i] = v;
  }
  return out;
}

function cAdd(a: Complex, b: Complex): Complex {
  return new Complex(a.re + b.re, a.im + b.im);
}

function cSub(a: Complex, b: Complex): Complex {
  return new Complex(a.re - b.re, a.im - b.im);
}

function cMul(a: Complex, b: Complex): Complex {
  return new Complex(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
}

function cDiv(a: Complex, b: Complex): Complex {
  const denom = b.re * b.re + b.im * b.im;
  if (denom === 0) throw new RangeError('division by zero in complex arithmetic');
  return new Complex((a.re * b.re + a.im * b.im) / denom, (a.im * b.re - a.re * b.im) / denom);
}

function cAbs(a: Complex): number {
  return Math.hypot(a.re, a.im);
}

function cSqrt(z: Complex): Complex {
  const r = Math.hypot(z.re, z.im);
  if (r === 0) return new Complex(0, 0);
  const re = Math.sqrt(0.5 * (r + z.re));
  const im = Math.sqrt(Math.max(0, 0.5 * (r - z.re)));
  return new Complex(re, z.im < 0 ? -im : im);
}

function cNeg(a: Complex): Complex {
  return new Complex(-a.re, -a.im);
}

function cProd(arr: readonly Complex[]): Complex {
  let acc = new Complex(1, 0);
  for (let i = 0; i < arr.length; i++) acc = cMul(acc, arr[i]);
  return acc;
}

/** Multiply two complex polynomials (highest power first). */
function cPolyMul(p: readonly Complex[], q: readonly Complex[]): Complex[] {
  if (p.length === 0 || q.length === 0) return [new Complex(0, 0)];
  const out = Array.from({ length: p.length + q.length - 1 }, () => new Complex(0, 0));
  for (let i = 0; i < p.length; i++) {
    for (let j = 0; j < q.length; j++) {
      out[i + j] = cAdd(out[i + j], cMul(p[i], q[j]));
    }
  }
  return out;
}

/** Add two complex polynomials (highest power first, right-aligned). */
function cPolyAdd(p: readonly Complex[], q: readonly Complex[]): Complex[] {
  const n = Math.max(p.length, q.length);
  const out = Array.from({ length: n }, () => new Complex(0, 0));
  const offP = n - p.length;
  const offQ = n - q.length;
  for (let i = 0; i < p.length; i++) out[offP + i] = cAdd(out[offP + i], p[i]);
  for (let i = 0; i < q.length; i++) out[offQ + i] = cAdd(out[offQ + i], q[i]);
  return out;
}

/** Multiply two real polynomials (highest power first). */
function polyMulRealP2(p: readonly number[], q: readonly number[]): number[] {
  if (p.length === 0 || q.length === 0) return [0];
  const out = new Array<number>(p.length + q.length - 1).fill(0);
  for (let i = 0; i < p.length; i++) {
    for (let j = 0; j < q.length; j++) {
      out[i + j] += p[i] * q[j];
    }
  }
  return out;
}

/** Expand monic polynomial from complex roots (highest power first). */
function cPolyFromRoots(roots: readonly Complex[]): Complex[] {
  let poly: Complex[] = [new Complex(1, 0)];
  for (let i = 0; i < roots.length; i++) {
    poly = cPolyMul(poly, [new Complex(1, 0), cNeg(roots[i])]);
  }
  return poly;
}

/** Trim leading zero coefficients of a real polynomial, leaving `[0]` if all zero. */
function trimLeadingReal(p: readonly number[], tol = 0): number[] {
  let idx = 0;
  while (idx < p.length - 1 && Math.abs(p[idx]) <= tol) idx++;
  return p.slice(idx);
}

/**
 * Find all complex roots of polynomial `coeffs` (highest power first) using
 * exact closed forms for degree <= 2 and Aberth–Ehrlich iteration for degree >= 3.
 */
function polyRootsP2(coeffsIn: readonly Complex[]): Complex[] {
  let start = 0;
  while (start < coeffsIn.length && cAbs(coeffsIn[start]) === 0) start++;
  const coeffs = coeffsIn.slice(start);
  const deg = coeffs.length - 1;
  if (deg <= 0) return [];
  const lead = coeffs[0];
  const monic = coeffs.map((c) => cDiv(c, lead));

  if (deg === 1) {
    return [cNeg(monic[1])];
  }
  if (deg === 2) {
    const b = monic[1];
    const c = monic[2];
    const disc = cSub(cMul(b, b), new Complex(4 * c.re, 4 * c.im));
    const s = cSqrt(disc);
    const half = new Complex(0.5, 0);
    return [cMul(cSub(cNeg(b), s), half), cMul(cAdd(cNeg(b), s), half)];
  }

  // Factor out zero roots at the origin first for numerical stability.
  let trailingZeros = 0;
  while (trailingZeros < deg && cAbs(monic[deg - trailingZeros]) === 0) {
    trailingZeros++;
  }
  if (trailingZeros > 0) {
    const reduced = monic.slice(0, monic.length - trailingZeros);
    const subRoots = polyRootsP2(reduced);
    for (let i = 0; i < trailingZeros; i++) subRoots.push(new Complex(0, 0));
    return subRoots;
  }

  // Cauchy upper bound on root modulus
  let maxCoeff = 0;
  for (let i = 1; i <= deg; i++) {
    const a = cAbs(monic[i]);
    if (a > maxCoeff) maxCoeff = a;
  }
  const radius = Math.max(0.5, 1 + maxCoeff);
  const roots: Complex[] = new Array(deg);
  for (let k = 0; k < deg; k++) {
    const angle = (2 * Math.PI * k) / deg + 0.123456789;
    roots[k] = new Complex(radius * Math.cos(angle), radius * Math.sin(angle));
  }

  // Evaluate P(z) and P'(z) via Horner's method
  const evalPolyAndDeriv = (z: Complex): [Complex, Complex] => {
    let p = monic[0];
    let dp = new Complex(0, 0);
    for (let i = 1; i <= deg; i++) {
      dp = cAdd(cMul(dp, z), p);
      p = cAdd(cMul(p, z), monic[i]);
    }
    return [p, dp];
  };

  for (let iter = 0; iter < 200; iter++) {
    let maxStep = 0;
    for (let i = 0; i < deg; i++) {
      const zi = roots[i];
      const [pv, dpv] = evalPolyAndDeriv(zi);
      if (cAbs(pv) < 1e-15) continue;
      if (cAbs(dpv) < 1e-30) {
        roots[i] = cAdd(zi, new Complex(1e-6, 1e-6));
        continue;
      }
      const w = cDiv(pv, dpv);
      let sum = new Complex(0, 0);
      for (let j = 0; j < deg; j++) {
        if (j === i) continue;
        const diff = cSub(zi, roots[j]);
        if (cAbs(diff) > 1e-30) {
          sum = cAdd(sum, cDiv(new Complex(1, 0), diff));
        }
      }
      const denom = cSub(new Complex(1, 0), cMul(w, sum));
      const step = cAbs(denom) > 1e-30 ? cDiv(w, denom) : w;
      roots[i] = cSub(zi, step);
      const sm = cAbs(step);
      if (sm > maxStep) maxStep = sm;
    }
    if (maxStep < 1e-14) break;
  }
  return roots;
}

/** Complete elliptic integral of the first kind K(m) via AGM (exact to ~1e-15). */
function ellipkScalar(m: number): number {
  if (m < 0 || m > 1) {
    throw new RangeError(`band_stop_obj: elliptic parameter m=${m} out of [0, 1]`);
  }
  if (m === 1) return Infinity;
  let a = 1;
  let b = Math.sqrt(1 - m);
  for (let iter = 0; iter < 60; iter++) {
    const nextA = 0.5 * (a + b);
    const nextB = Math.sqrt(a * b);
    if (Math.abs(nextA - nextB) <= 1e-15 * nextA) {
      a = nextA;
      break;
    }
    a = nextA;
    b = nextB;
  }
  return Math.PI / (2 * a);
}

// ===========================================================================
// Row 47: normalize (scipy.signal.normalize)
// ===========================================================================

/**
 * Normalize numerator/denominator polynomial transfer function `(b, a)`
 * (`scipy.signal.normalize`).
 *
 * Strips leading zeros from `a` and `b` and divides both by the leading nonzero
 * coefficient of `a` so that `a[0] === 1`. Accepts either a 1-D numerator `b`
 * or a 2-D multi-output matrix `b`.
 *
 * @param b - Numerator polynomial coefficients (1-D or 2-D array).
 * @param a - Denominator polynomial coefficients (1-D array with at least one nonzero entry).
 * @returns Normalized `{ b, a }` pair.
 */
export function normalize(
  b: P2RealVec | readonly P2RealVec[],
  a: P2RealVec
): NormalizedTransferFunction {
  const aRaw = toRealArray(a, 'normalize', 'a');
  if (aRaw.length === 0) {
    throw new RangeError('normalize: denominator a must not be empty');
  }
  let leadIdx = 0;
  while (leadIdx < aRaw.length && aRaw[leadIdx] === 0) leadIdx++;
  if (leadIdx >= aRaw.length) {
    throw new RangeError('normalize: denominator a must have at least one nonzero element');
  }
  const aTrim = aRaw.slice(leadIdx);
  const a0 = aTrim[0];
  const aNorm = aTrim.map((v) => v / a0);

  if (Array.isArray(b) && b.length > 0 && (Array.isArray(b[0]) || b[0] instanceof Float64Array)) {
    const rows = b.map((row) => toRealArray(row, 'normalize', 'b'));
    const width = rows[0].length;
    for (let r = 1; r < rows.length; r++) {
      if (rows[r].length !== width) {
        throw new RangeError('normalize: 2-D b rows must have equal length');
      }
    }
    let trimCol = 0;
    while (trimCol < width - 1 && rows.every((row) => row[trimCol] === 0)) trimCol++;
    const bNorm = rows.map((row) => row.slice(trimCol).map((v) => v / a0));
    return { b: bNorm, a: aNorm };
  }

  const bRaw = toRealArray(b, 'normalize', 'b');
  if (bRaw.length === 0) {
    throw new RangeError('normalize: numerator b must not be empty');
  }
  const bTrim = trimLeadingReal(bRaw);
  return { b: bTrim.map((v) => v / a0), a: aNorm };
}

// ===========================================================================
// Rows 39-42, 4: lp2lp_zpk, lp2hp_zpk, lp2bp_zpk, lp2bs_zpk, bilinear_zpk
// ===========================================================================

/**
 * Transform an analog lowpass prototype `(z, p, k)` to a different cutoff
 * frequency `wo` (`scipy.signal.lp2lp_zpk`).
 *
 * @param z - Prototype zeros.
 * @param p - Prototype poles.
 * @param k - Prototype gain.
 * @param wo - Desired cutoff angular frequency in rad/s (`> 0`, default `1.0`).
 */
export function lp2lp_zpk(
  z: readonly P2RootInput[],
  p: readonly P2RootInput[],
  k: number,
  wo = 1.0
): P2ZpkResult {
  const zc = toComplexArray(z, 'lp2lp_zpk', 'z');
  const pc = toComplexArray(p, 'lp2lp_zpk', 'p');
  if (typeof k !== 'number' || !Number.isFinite(k)) {
    throw new TypeError('lp2lp_zpk: k must be a finite number');
  }
  if (typeof wo !== 'number' || !Number.isFinite(wo) || wo <= 0) {
    throw new RangeError('lp2lp_zpk: wo must be finite and > 0');
  }
  const degree = pc.length - zc.length;
  const zLp = zc.map((v) => new Complex(v.re * wo, v.im * wo));
  const pLp = pc.map((v) => new Complex(v.re * wo, v.im * wo));
  const kLp = k * wo ** degree;
  return { z: zLp, p: pLp, k: kLp };
}

/**
 * Transform an analog lowpass prototype `(z, p, k)` to a highpass filter with
 * cutoff frequency `wo` (`scipy.signal.lp2hp_zpk`).
 *
 * @param z - Prototype zeros.
 * @param p - Prototype poles.
 * @param k - Prototype gain.
 * @param wo - Desired cutoff angular frequency in rad/s (`> 0`, default `1.0`).
 */
export function lp2hp_zpk(
  z: readonly P2RootInput[],
  p: readonly P2RootInput[],
  k: number,
  wo = 1.0
): P2ZpkResult {
  const zc = toComplexArray(z, 'lp2hp_zpk', 'z');
  const pc = toComplexArray(p, 'lp2hp_zpk', 'p');
  if (typeof k !== 'number' || !Number.isFinite(k)) {
    throw new TypeError('lp2hp_zpk: k must be a finite number');
  }
  if (typeof wo !== 'number' || !Number.isFinite(wo) || wo <= 0) {
    throw new RangeError('lp2hp_zpk: wo must be finite and > 0');
  }
  const degree = pc.length - zc.length;
  const woC = new Complex(wo, 0);
  const zHp = zc.map((v) => cDiv(woC, v));
  const pHp = pc.map((v) => cDiv(woC, v));
  for (let i = 0; i < degree; i++) zHp.push(new Complex(0, 0));
  const ratio = cDiv(cProd(zc.map((v) => cNeg(v))), cProd(pc.map((v) => cNeg(v))));
  return { z: zHp, p: pHp, k: k * ratio.re };
}

/**
 * Transform an analog lowpass prototype `(z, p, k)` to a bandpass filter with
 * center frequency `wo` and bandwidth `bw` (`scipy.signal.lp2bp_zpk`).
 *
 * @param z - Prototype zeros.
 * @param p - Prototype poles.
 * @param k - Prototype gain.
 * @param wo - Desired center angular frequency in rad/s (`> 0`, default `1.0`).
 * @param bw - Desired passband bandwidth in rad/s (`> 0`, default `1.0`).
 */
export function lp2bp_zpk(
  z: readonly P2RootInput[],
  p: readonly P2RootInput[],
  k: number,
  wo = 1.0,
  bw = 1.0
): P2ZpkResult {
  const zc = toComplexArray(z, 'lp2bp_zpk', 'z');
  const pc = toComplexArray(p, 'lp2bp_zpk', 'p');
  if (typeof k !== 'number' || !Number.isFinite(k)) {
    throw new TypeError('lp2bp_zpk: k must be a finite number');
  }
  if (typeof wo !== 'number' || !Number.isFinite(wo) || wo <= 0) {
    throw new RangeError('lp2bp_zpk: wo must be finite and > 0');
  }
  if (typeof bw !== 'number' || !Number.isFinite(bw) || bw <= 0) {
    throw new RangeError('lp2bp_zpk: bw must be finite and > 0');
  }
  const degree = pc.length - zc.length;
  const halfBw = bw / 2;
  const wo2 = new Complex(wo * wo, 0);
  const zLp = zc.map((v) => new Complex(v.re * halfBw, v.im * halfBw));
  const pLp = pc.map((v) => new Complex(v.re * halfBw, v.im * halfBw));

  const zBp: Complex[] = [];
  for (let i = 0; i < zLp.length; i++) {
    const r = cSqrt(cSub(cMul(zLp[i], zLp[i]), wo2));
    zBp.push(cAdd(zLp[i], r));
  }
  for (let i = 0; i < zLp.length; i++) {
    const r = cSqrt(cSub(cMul(zLp[i], zLp[i]), wo2));
    zBp.push(cSub(zLp[i], r));
  }
  for (let i = 0; i < degree; i++) zBp.push(new Complex(0, 0));

  const pBp: Complex[] = [];
  for (let i = 0; i < pLp.length; i++) {
    const r = cSqrt(cSub(cMul(pLp[i], pLp[i]), wo2));
    pBp.push(cAdd(pLp[i], r));
  }
  for (let i = 0; i < pLp.length; i++) {
    const r = cSqrt(cSub(cMul(pLp[i], pLp[i]), wo2));
    pBp.push(cSub(pLp[i], r));
  }

  return { z: zBp, p: pBp, k: k * bw ** degree };
}

/**
 * Transform an analog lowpass prototype `(z, p, k)` to a bandstop filter with
 * center frequency `wo` and stopband width `bw` (`scipy.signal.lp2bs_zpk`).
 *
 * @param z - Prototype zeros.
 * @param p - Prototype poles.
 * @param k - Prototype gain.
 * @param wo - Desired center angular frequency in rad/s (`> 0`, default `1.0`).
 * @param bw - Desired stopband width in rad/s (`> 0`, default `1.0`).
 */
export function lp2bs_zpk(
  z: readonly P2RootInput[],
  p: readonly P2RootInput[],
  k: number,
  wo = 1.0,
  bw = 1.0
): P2ZpkResult {
  const zc = toComplexArray(z, 'lp2bs_zpk', 'z');
  const pc = toComplexArray(p, 'lp2bs_zpk', 'p');
  if (typeof k !== 'number' || !Number.isFinite(k)) {
    throw new TypeError('lp2bs_zpk: k must be a finite number');
  }
  if (typeof wo !== 'number' || !Number.isFinite(wo) || wo <= 0) {
    throw new RangeError('lp2bs_zpk: wo must be finite and > 0');
  }
  if (typeof bw !== 'number' || !Number.isFinite(bw) || bw <= 0) {
    throw new RangeError('lp2bs_zpk: bw must be finite and > 0');
  }
  const degree = pc.length - zc.length;
  const halfBwC = new Complex(bw / 2, 0);
  const wo2 = new Complex(wo * wo, 0);
  const zHp = zc.map((v) => cDiv(halfBwC, v));
  const pHp = pc.map((v) => cDiv(halfBwC, v));

  const zBs: Complex[] = [];
  for (let i = 0; i < zHp.length; i++) {
    const r = cSqrt(cSub(cMul(zHp[i], zHp[i]), wo2));
    zBs.push(cAdd(zHp[i], r));
  }
  for (let i = 0; i < zHp.length; i++) {
    const r = cSqrt(cSub(cMul(zHp[i], zHp[i]), wo2));
    zBs.push(cSub(zHp[i], r));
  }
  for (let i = 0; i < degree; i++) zBs.push(new Complex(0, wo));
  for (let i = 0; i < degree; i++) zBs.push(new Complex(0, -wo));

  const pBs: Complex[] = [];
  for (let i = 0; i < pHp.length; i++) {
    const r = cSqrt(cSub(cMul(pHp[i], pHp[i]), wo2));
    pBs.push(cAdd(pHp[i], r));
  }
  for (let i = 0; i < pHp.length; i++) {
    const r = cSqrt(cSub(cMul(pHp[i], pHp[i]), wo2));
    pBs.push(cSub(pHp[i], r));
  }

  const ratio = cDiv(cProd(zc.map((v) => cNeg(v))), cProd(pc.map((v) => cNeg(v))));
  return { z: zBs, p: pBs, k: k * ratio.re };
}

/**
 * Discretize an analog ZPK filter `(z, p, k)` using the bilinear transform at
 * sample rate `fs` (`scipy.signal.bilinear_zpk`).
 *
 * @param z - Analog s-plane zeros.
 * @param p - Analog s-plane poles.
 * @param k - Analog gain.
 * @param fs - Sample rate in Hz (`> 0`).
 */
export function bilinear_zpk(
  z: readonly P2RootInput[],
  p: readonly P2RootInput[],
  k: number,
  fs: number
): P2ZpkResult {
  const zc = toComplexArray(z, 'bilinear_zpk', 'z');
  const pc = toComplexArray(p, 'bilinear_zpk', 'p');
  if (typeof k !== 'number' || !Number.isFinite(k)) {
    throw new TypeError('bilinear_zpk: k must be a finite number');
  }
  if (typeof fs !== 'number' || !Number.isFinite(fs) || fs <= 0) {
    throw new RangeError('bilinear_zpk: fs must be finite and > 0');
  }
  const degree = pc.length - zc.length;
  const fs2 = new Complex(2 * fs, 0);
  const zZ = zc.map((v) => cDiv(cAdd(fs2, v), cSub(fs2, v)));
  for (let i = 0; i < degree; i++) zZ.push(new Complex(-1, 0));
  const pZ = pc.map((v) => cDiv(cAdd(fs2, v), cSub(fs2, v)));
  const ratio = cDiv(cProd(zc.map((v) => cSub(fs2, v))), cProd(pc.map((v) => cSub(fs2, v))));
  return { z: zZ, p: pZ, k: k * ratio.re };
}

// ===========================================================================
// Row 3: band_stop_obj (scipy.signal.band_stop_obj)
// ===========================================================================

/**
 * Analog bandstop filter order objective function used during optimal bandstop
 * order minimization (`scipy.signal.band_stop_obj`).
 *
 * @param wp - Candidate passband edge to substitute at index `ind`.
 * @param ind - Passband edge index (`0` or `1`).
 * @param passb - Two-element passband edge vector `[wp0, wp1]`.
 * @param stopb - Two-element stopband edge vector `[ws0, ws1]`.
 * @param gpass - Maximum passband attenuation in dB (`> 0`).
 * @param gstop - Minimum stopband attenuation in dB (`> gpass`).
 * @param type - Prototype family: `'butter'`, `'cheby'`, or `'ellip'`.
 */
export function band_stop_obj(
  wp: number,
  ind: 0 | 1,
  passb: P2RealVec,
  stopb: P2RealVec,
  gpass: number,
  gstop: number,
  type: 'butter' | 'cheby' | 'ellip'
): number {
  if (typeof wp !== 'number' || !Number.isFinite(wp)) {
    throw new TypeError('band_stop_obj: wp must be a finite number');
  }
  if (ind !== 0 && ind !== 1) {
    throw new RangeError('band_stop_obj: ind must be 0 or 1');
  }
  const pb = toRealArray(passb, 'band_stop_obj', 'passb');
  const sb = toRealArray(stopb, 'band_stop_obj', 'stopb');
  if (pb.length !== 2 || sb.length !== 2) {
    throw new RangeError('band_stop_obj: passb and stopb must each have length 2');
  }
  if (
    typeof gpass !== 'number' ||
    typeof gstop !== 'number' ||
    !Number.isFinite(gpass) ||
    !Number.isFinite(gstop) ||
    gpass <= 0 ||
    gstop <= 0 ||
    gpass >= gstop
  ) {
    throw new RangeError('band_stop_obj: require 0 < gpass < gstop');
  }

  const pbC = [pb[0], pb[1]];
  pbC[ind] = wp;
  const nat0 = Math.abs((sb[0] * (pbC[0] - pbC[1])) / (sb[0] * sb[0] - pbC[0] * pbC[1]));
  const nat1 = Math.abs((sb[1] * (pbC[0] - pbC[1])) / (sb[1] * sb[1] - pbC[0] * pbC[1]));
  const nat = Math.min(nat0, nat1);

  if (type === 'butter') {
    const gStopLin = 10 ** (0.1 * Math.abs(gstop));
    const gPassLin = 10 ** (0.1 * Math.abs(gpass));
    return Math.log10((gStopLin - 1) / (gPassLin - 1)) / (2 * Math.log10(nat));
  }
  if (type === 'cheby') {
    const gStopLin = 10 ** (0.1 * Math.abs(gstop));
    const gPassLin = 10 ** (0.1 * Math.abs(gpass));
    return Math.acosh(Math.sqrt((gStopLin - 1) / (gPassLin - 1))) / Math.acosh(nat);
  }
  if (type === 'ellip') {
    const gStopLin = 10 ** (0.1 * gstop);
    const gPassLin = 10 ** (0.1 * gpass);
    const arg1 = Math.sqrt((gPassLin - 1) / (gStopLin - 1));
    const arg0 = 1 / nat;
    const d00 = ellipkScalar(arg0 * arg0);
    const d01 = ellipkScalar(1 - arg0 * arg0);
    const d10 = ellipkScalar(arg1 * arg1);
    const d11 = ellipkScalar(1 - arg1 * arg1);
    return (d00 * d11) / (d01 * d10);
  }
  throw new RangeError(`band_stop_obj: incorrect type "${String(type)}"`);
}

// ===========================================================================
// Rows 19, 21, 23, 55: findfreqs, freqs_zpk, freqz_zpk, sosfreqz
// ===========================================================================

/**
 * Compute logarithmically spaced analog frequency grid spanning the salient
 * poles and zeros of a continuous-time filter (`scipy.signal.findfreqs`).
 *
 * @param num - Numerator polynomial (`kind = 'ba'`) or zeros (`kind = 'zp'`).
 * @param den - Denominator polynomial (`kind = 'ba'`) or poles (`kind = 'zp'`).
 * @param N - Number of output frequency samples (`>= 1`).
 * @param kind - `'ba'` (default) or `'zp'`.
 */
export function findfreqs(
  num: P2RealVec | readonly P2RootInput[],
  den: P2RealVec | readonly P2RootInput[],
  N: number,
  kind: 'ba' | 'zp' = 'ba'
): number[] {
  if (typeof N !== 'number' || !Number.isInteger(N) || N < 1) {
    throw new RangeError('findfreqs: N must be a positive integer');
  }
  if (kind !== 'ba' && kind !== 'zp') {
    throw new RangeError("findfreqs: kind must be 'ba' or 'zp'");
  }
  let ep: Complex[];
  let tz: Complex[];
  if (kind === 'ba') {
    const b = toRealArray(num, 'findfreqs', 'num');
    const a = toRealArray(den, 'findfreqs', 'den');
    ep = polyRootsP2(a.map((v) => new Complex(v, 0)));
    tz = polyRootsP2(b.map((v) => new Complex(v, 0)));
  } else {
    tz = toComplexArray(num, 'findfreqs', 'num');
    ep = toComplexArray(den, 'findfreqs', 'den');
  }

  if (ep.length === 0) ep = [new Complex(-1000, 0)];
  const ez: Complex[] = [];
  for (let i = 0; i < ep.length; i++) {
    if (ep[i].im >= -1e-15) ez.push(ep[i]);
  }
  for (let i = 0; i < tz.length; i++) {
    if (cAbs(tz[i]) < 1e5 && tz[i].im >= -1e-15) ez.push(tz[i]);
  }
  if (ez.length === 0) ez.push(new Complex(-1, 0));

  let maxVal = -Infinity;
  let minVal = Infinity;
  for (let i = 0; i < ez.length; i++) {
    const z = ez[i];
    const integ = cAbs(z) < 1e-10 ? 1 : 0;
    const hv = 3 * Math.abs(z.re + integ) + 1.5 * z.im;
    const lv = Math.abs(z.re + integ) + 2 * z.im;
    if (hv > maxVal) maxVal = hv;
    if (lv < minVal) minVal = lv;
  }

  const roundHalfToEven = (v: number): number => {
    const fl = Math.floor(v);
    const frac = v - fl;
    if (frac === 0.5) return fl % 2 === 0 ? fl : fl + 1;
    return Math.round(v);
  };

  const hfreq = roundHalfToEven(Math.log10(maxVal) + 0.5);
  const lfreq = roundHalfToEven(Math.log10(0.1 * minVal) - 0.5);

  if (N === 1) return [10 ** lfreq];
  const out = new Array<number>(N);
  const step = (hfreq - lfreq) / (N - 1);
  for (let i = 0; i < N; i++) {
    out[i] = 10 ** (lfreq + i * step);
  }
  return out;
}

/**
 * Compute analog frequency response `H(jω)` of a zero-pole-gain filter
 * (`scipy.signal.freqs_zpk`).
 *
 * @param z - Analog zeros.
 * @param p - Analog poles.
 * @param k - Analog gain.
 * @param worN - Number of log-spaced points (default `200`) or explicit `w` array (rad/s).
 */
export function freqs_zpk(
  z: readonly P2RootInput[],
  p: readonly P2RootInput[],
  k: number,
  worN: number | P2RealVec = 200
): P2FreqResponse {
  const zc = toComplexArray(z, 'freqs_zpk', 'z');
  const pc = toComplexArray(p, 'freqs_zpk', 'p');
  if (typeof k !== 'number' || !Number.isFinite(k)) {
    throw new TypeError('freqs_zpk: k must be a finite number');
  }
  const w =
    typeof worN === 'number'
      ? findfreqs(zc, pc, worN, 'zp')
      : toRealArray(worN, 'freqs_zpk', 'worN');

  const h = new Array<Complex>(w.length);
  for (let idx = 0; idx < w.length; idx++) {
    const s = new Complex(0, w[idx]);
    let num = new Complex(k, 0);
    for (let i = 0; i < zc.length; i++) num = cMul(num, cSub(s, zc[i]));
    let den = new Complex(1, 0);
    for (let i = 0; i < pc.length; i++) den = cMul(den, cSub(s, pc[i]));
    h[idx] = cDiv(num, den);
  }
  return { w, h };
}

function buildDigitalFreqGrid(
  fn: string,
  worN: number | P2RealVec | undefined,
  whole: boolean,
  fs: number
): { wOut: number[]; wRad: number[] } {
  if (typeof fs !== 'number' || !Number.isFinite(fs) || fs <= 0) {
    throw new RangeError(`${fn}: fs must be finite and > 0`);
  }
  const last = whole ? 2 * Math.PI : Math.PI;
  if (worN === undefined || typeof worN === 'number') {
    const n = worN ?? 512;
    if (!Number.isInteger(n) || n < 1) {
      throw new RangeError(`${fn}: worN must be a positive integer`);
    }
    const wRad = new Array<number>(n);
    const wOut = new Array<number>(n);
    const scale = fs / (2 * Math.PI);
    for (let i = 0; i < n; i++) {
      wRad[i] = (last * i) / n;
      wOut[i] = wRad[i] * scale;
    }
    return { wOut, wRad };
  }
  const wOut = toRealArray(worN, fn, 'worN');
  const toRad = (2 * Math.PI) / fs;
  const wRad = wOut.map((v) => v * toRad);
  return { wOut, wRad };
}

function isP2FreqzOptions(x: number | P2RealVec | P2FreqzOptions | undefined): x is P2FreqzOptions {
  return typeof x === 'object' && x !== null && !Array.isArray(x) && !(x instanceof Float64Array);
}

/**
 * Compute digital frequency response `H(e^{jω})` of a zero-pole-gain filter
 * (`scipy.signal.freqz_zpk`).
 *
 * @param z - Digital zeros.
 * @param p - Digital poles.
 * @param k - Scalar gain.
 * @param worNOrOpts - Frequency count/array or {@link P2FreqzOptions}.
 * @param whole - If `true`, evaluate `[0, 2π)` (default `false`).
 * @param fs - Sampling frequency (default `2π`).
 */
export function freqz_zpk(
  z: readonly P2RootInput[],
  p: readonly P2RootInput[],
  k: number,
  worNOrOpts?: number | P2RealVec | P2FreqzOptions,
  whole = false,
  fs = 2 * Math.PI
): P2FreqResponse {
  const zc = toComplexArray(z, 'freqz_zpk', 'z');
  const pc = toComplexArray(p, 'freqz_zpk', 'p');
  if (typeof k !== 'number' || !Number.isFinite(k)) {
    throw new TypeError('freqz_zpk: k must be a finite number');
  }
  let worN: number | P2RealVec | undefined;
  let wWhole = whole;
  let wFs = fs;
  if (isP2FreqzOptions(worNOrOpts)) {
    worN = worNOrOpts.worN;
    wWhole = worNOrOpts.whole ?? whole;
    wFs = worNOrOpts.fs ?? fs;
  } else {
    worN = worNOrOpts;
  }

  const { wOut, wRad } = buildDigitalFreqGrid('freqz_zpk', worN, wWhole, wFs);
  const h = new Array<Complex>(wRad.length);
  for (let idx = 0; idx < wRad.length; idx++) {
    const ejw = new Complex(Math.cos(wRad[idx]), Math.sin(wRad[idx]));
    let num = new Complex(k, 0);
    for (let i = 0; i < zc.length; i++) num = cMul(num, cSub(ejw, zc[i]));
    let den = new Complex(1, 0);
    for (let i = 0; i < pc.length; i++) den = cMul(den, cSub(ejw, pc[i]));
    h[idx] = cDiv(num, den);
  }
  return { w: wOut, h };
}

function validateSosMatrix(sos: unknown, fn: string): number[][] {
  if (!Array.isArray(sos) || sos.length === 0) {
    throw new RangeError(`${fn}: sos must be a non-empty (nSections, 6) array`);
  }
  const out: number[][] = new Array(sos.length);
  for (let i = 0; i < sos.length; i++) {
    const row = toRealArray(sos[i], fn, `sos[${i}]`);
    if (row.length !== 6) {
      throw new RangeError(`${fn}: each SOS section must have length 6 (got ${row.length})`);
    }
    if (row[3] === 0) {
      throw new RangeError(`${fn}: sos[${i}][3] (a0) must be nonzero`);
    }
    out[i] = row;
  }
  return out;
}

/**
 * Compute digital frequency response of a filter in second-order sections
 * (`scipy.signal.sosfreqz`).
 *
 * @param sos - Second-order sections matrix `[nSections][6]`.
 * @param worNOrOpts - Frequency count/array or {@link P2FreqzOptions}.
 * @param whole - If `true`, evaluate `[0, 2π)` (default `false`).
 * @param fs - Sampling frequency (default `2π`).
 */
export function sosfreqz(
  sos: readonly (readonly number[])[],
  worNOrOpts?: number | P2RealVec | P2FreqzOptions,
  whole = false,
  fs = 2 * Math.PI
): P2FreqResponse {
  const sections = validateSosMatrix(sos, 'sosfreqz');
  let worN: number | P2RealVec | undefined;
  let wWhole = whole;
  let wFs = fs;
  if (isP2FreqzOptions(worNOrOpts)) {
    worN = worNOrOpts.worN;
    wWhole = worNOrOpts.whole ?? whole;
    wFs = worNOrOpts.fs ?? fs;
  } else {
    worN = worNOrOpts;
  }

  const { wOut, wRad } = buildDigitalFreqGrid('sosfreqz', worN, wWhole, wFs);
  const h = new Array<Complex>(wRad.length);
  for (let idx = 0; idx < wRad.length; idx++) {
    const w = wRad[idx];
    const c1 = Math.cos(w);
    const s1 = -Math.sin(w);
    const c2 = Math.cos(2 * w);
    const s2 = -Math.sin(2 * w);
    let acc = new Complex(1, 0);
    for (let s = 0; s < sections.length; s++) {
      const [b0, b1, b2, a0, a1, a2] = sections[s];
      const num = new Complex(b0 + b1 * c1 + b2 * c2, b1 * s1 + b2 * s2);
      const den = new Complex(a0 + a1 * c1 + a2 * c2, a1 * s1 + a2 * s2);
      acc = cMul(acc, cDiv(num, den));
    }
    h[idx] = acc;
  }
  return { w: wOut, h };
}

// ===========================================================================
// Rows 53, 54, 2, 1: sos2zpk, sosfilt_zi, zp2ss, zerophase
// ===========================================================================

function sectionTf2Zpk(b: readonly number[], a: readonly number[]): P2ZpkResult {
  const bTrim = trimLeadingReal(b);
  const aTrim = trimLeadingReal(a);
  if (aTrim[0] === 0) throw new RangeError('sos2zpk: section denominator cannot be all zero');
  const k = bTrim[0] / aTrim[0];
  const z =
    bTrim.length > 1 && bTrim[0] !== 0 ? polyRootsP2(bTrim.map((v) => new Complex(v, 0))) : [];
  const p = aTrim.length > 1 ? polyRootsP2(aTrim.map((v) => new Complex(v, 0))) : [];
  return { z, p, k };
}

/**
 * Convert second-order sections `sos` to zero-pole-gain `(z, p, k)` form
 * (`scipy.signal.sos2zpk`).
 *
 * Returns `z` and `p` of length `2 * nSections` (padded with `0` for lower-order
 * sections, matching SciPy 1.18.1).
 *
 * @param sos - Second-order sections matrix `[nSections][6]`.
 */
export function sos2zpk(sos: readonly (readonly number[])[]): P2ZpkResult {
  const sections = validateSosMatrix(sos, 'sos2zpk');
  const nSec = sections.length;
  const z: Complex[] = Array.from({ length: 2 * nSec }, () => new Complex(0, 0));
  const p: Complex[] = Array.from({ length: 2 * nSec }, () => new Complex(0, 0));
  let k = 1;
  for (let s = 0; s < nSec; s++) {
    const b = sections[s].slice(0, 3);
    const a = sections[s].slice(3, 6);
    const zpk = sectionTf2Zpk(b, a);
    for (let i = 0; i < zpk.z.length; i++) z[2 * s + i] = zpk.z[i];
    for (let i = 0; i < zpk.p.length; i++) p[2 * s + i] = zpk.p[i];
    k *= zpk.k;
  }
  return { z, p, k };
}

/**
 * Construct steady-state step-response initial conditions `zi` for `sosfilt`
 * (`scipy.signal.sosfilt_zi`).
 *
 * Returns an `[nSections][2]` array matching `scipy.signal.sosfilt_zi(sos)`.
 *
 * @param sos - Second-order sections matrix `[nSections][6]`.
 */
export function sosfilt_zi(sos: readonly (readonly number[])[]): number[][] {
  const sections = validateSosMatrix(sos, 'sosfilt_zi');
  const zi: number[][] = new Array(sections.length);
  let scale = 1.0;
  for (let s = 0; s < sections.length; s++) {
    const [b0Raw, b1Raw, b2Raw, a0, a1Raw, a2Raw] = sections[s];
    const b0 = b0Raw / a0;
    const b1 = b1Raw / a0;
    const b2 = b2Raw / a0;
    const a1 = a1Raw / a0;
    const a2 = a2Raw / a0;
    const denom = 1 + a1 + a2;
    if (Math.abs(denom) < 1e-15) {
      throw new RangeError(`sosfilt_zi: section ${s} has a pole at z = 1 (singular DC gain)`);
    }
    const z0 = (b1 + b2 - b0 * (a1 + a2)) / denom;
    const z1 = b2 - b0 * a2 - a2 * z0;
    zi[s] = [scale * z0, scale * z1];
    scale *= (b0 + b1 + b2) / denom;
  }
  return zi;
}

/**
 * Convert zero-pole-gain parameters `(z, p, k)` to controllable canonical
 * state-space matrices `{ A, B, C, D }` (`MATLAB: zp2ss` / `scipy.signal.zpk2ss`).
 *
 * @param z - Zeros (real or complex conjugate pairs).
 * @param p - Poles (real or complex conjugate pairs).
 * @param k - Scalar gain.
 */
export function zp2ss(z: readonly P2RootInput[], p: readonly P2RootInput[], k: number): StateSpace {
  const zc = toComplexArray(z, 'zp2ss', 'z');
  const pc = toComplexArray(p, 'zp2ss', 'p');
  if (typeof k !== 'number' || !Number.isFinite(k)) {
    throw new TypeError('zp2ss: k must be a finite number');
  }
  const bPoly = cPolyFromRoots(zc).map((c) => c.re * k);
  const aPoly = cPolyFromRoots(pc).map((c) => c.re);
  return tf2ss(bPoly, aPoly);
}

function isZeroPhaseOptions(
  x: number | P2RealVec | ZeroPhaseOptions | undefined
): x is ZeroPhaseOptions {
  return typeof x === 'object' && x !== null && !Array.isArray(x) && !(x instanceof Float64Array);
}

/**
 * Compute the real-valued zero-phase response `hr(ω)` of a digital filter `(b, a)`
 * (`MATLAB: zerophase`).
 *
 * For linear-phase FIR filters (Types I–IV), extracts the exact signed amplitude
 * `hr(ω)` analytically; for general IIR/asymmetric filters, extracts the continuous
 * signed amplitude and unwrapped phase angle `phi(ω)`.
 *
 * @param b - Numerator filter coefficients.
 * @param a - Denominator filter coefficients (default `[1]`).
 * @param nOrOpts - Number of frequency points, explicit frequency grid, or {@link ZeroPhaseOptions}.
 */
export function zerophase(
  b: P2RealVec,
  a: P2RealVec = [1],
  nOrOpts?: number | P2RealVec | ZeroPhaseOptions
): ZeroPhaseResult {
  const bArr = toRealArray(b, 'zerophase', 'b');
  const aArr = toRealArray(a, 'zerophase', 'a');
  if (bArr.length === 0) throw new RangeError('zerophase: b must not be empty');
  if (aArr.length === 0 || aArr[0] === 0) {
    throw new RangeError('zerophase: a must be non-empty with a[0] !== 0');
  }

  let nArg: number | P2RealVec | undefined;
  let whole = false;
  let fs = 2 * Math.PI;
  if (isZeroPhaseOptions(nOrOpts)) {
    nArg = nOrOpts.n;
    whole = nOrOpts.whole === true || nOrOpts.whole === 'whole';
    fs = nOrOpts.fs ?? 2 * Math.PI;
  } else {
    nArg = nOrOpts;
  }

  const { wOut, wRad } = buildDigitalFreqGrid('zerophase', nArg, whole, fs);

  // Detect exact FIR linear-phase symmetry (Types I–IV) when a is purely scalar
  const isFir = aArr.length === 1 || aArr.slice(1).every((v) => v === 0);
  if (isFir) {
    const scale = 1 / aArr[0];
    const hCoef = bArr.map((v) => v * scale);
    const L = hCoef.length;
    let maxAbs = 0;
    for (let i = 0; i < L; i++) if (Math.abs(hCoef[i]) > maxAbs) maxAbs = Math.abs(hCoef[i]);
    const tol = 1e-10 * Math.max(1, maxAbs);
    let sym = true;
    let antiSym = true;
    for (let i = 0; i < Math.floor(L / 2); i++) {
      if (Math.abs(hCoef[i] - hCoef[L - 1 - i]) > tol) sym = false;
      if (Math.abs(hCoef[i] + hCoef[L - 1 - i]) > tol) antiSym = false;
    }
    if (L % 2 === 1 && Math.abs(hCoef[Math.floor(L / 2)]) > tol) antiSym = false;

    if (sym || antiSym) {
      const halfOrder = (L - 1) / 2;
      const hr = new Array<number>(wRad.length);
      const phi = new Array<number>(wRad.length);
      for (let idx = 0; idx < wRad.length; idx++) {
        const w = wRad[idx];
        // Compute H(e^{jw}) * e^{j w (L-1)/2} (or * j e^{j w (L-1)/2} for antisymmetric)
        let re = 0;
        let im = 0;
        for (let k = 0; k < L; k++) {
          const ang = w * (halfOrder - k);
          re += hCoef[k] * Math.cos(ang);
          im += hCoef[k] * Math.sin(ang);
        }
        if (sym) {
          hr[idx] = re;
          phi[idx] = -w * halfOrder;
        } else {
          // Antisymmetric: H(e^{jw}) = j * Hr(w) * e^{-jw(L-1)/2}, so Hr = Im(H * e^{jw(L-1)/2})
          hr[idx] = im;
          phi[idx] = Math.PI / 2 - w * halfOrder;
        }
      }
      return { hr, w: wOut, phi };
    }
  }

  // General IIR / non-symmetric FIR: evaluate H(e^{jw}), unwrap phase modulo pi, track sign flips
  const hr = new Array<number>(wRad.length);
  const phi = new Array<number>(wRad.length);
  let sign = 1;
  let prevAngle = 0;
  let unwrapped = 0;
  for (let idx = 0; idx < wRad.length; idx++) {
    const w = wRad[idx];
    let nRe = 0;
    let nIm = 0;
    for (let k = 0; k < bArr.length; k++) {
      nRe += bArr[k] * Math.cos(-w * k);
      nIm += bArr[k] * Math.sin(-w * k);
    }
    let dRe = 0;
    let dIm = 0;
    for (let k = 0; k < aArr.length; k++) {
      dRe += aArr[k] * Math.cos(-w * k);
      dIm += aArr[k] * Math.sin(-w * k);
    }
    const hv = cDiv(new Complex(nRe, nIm), new Complex(dRe, dIm));
    const mag = cAbs(hv);
    const ang = Math.atan2(hv.im, hv.re);
    if (idx === 0) {
      if (Math.abs(ang) > Math.PI / 2) {
        sign = -1;
        unwrapped = ang > 0 ? ang - Math.PI : ang + Math.PI;
      } else {
        unwrapped = ang;
      }
      prevAngle = ang;
    } else {
      let diff = ang - prevAngle;
      while (diff > Math.PI) diff -= 2 * Math.PI;
      while (diff < -Math.PI) diff += 2 * Math.PI;
      if (Math.abs(diff) > Math.PI / 2) {
        sign = -sign;
        diff += diff > 0 ? -Math.PI : Math.PI;
      }
      unwrapped += diff;
      prevAngle = ang;
    }
    hr[idx] = sign * mag;
    phi[idx] = unwrapped;
  }
  return { hr, w: wOut, phi };
}

// ===========================================================================
// Rows 56, 32, 33: unique_roots, invres, invresz
// ===========================================================================

function compareComplexLex(a: Complex, b: Complex): number {
  if (a.re !== b.re) return a.re < b.re ? -1 : 1;
  if (a.im !== b.im) return a.im < b.im ? -1 : 1;
  return 0;
}

function reduceRootGroup(group: readonly Complex[], rtype: RootClusterMode, fn: string): Complex {
  if (rtype === 'min' || rtype === 'minimum') {
    let best = group[0];
    for (let i = 1; i < group.length; i++) {
      if (compareComplexLex(group[i], best) < 0) best = group[i];
    }
    return best;
  }
  if (rtype === 'max' || rtype === 'maximum') {
    let best = group[0];
    for (let i = 1; i < group.length; i++) {
      if (compareComplexLex(group[i], best) > 0) best = group[i];
    }
    return best;
  }
  if (rtype === 'avg' || rtype === 'mean') {
    let sumRe = 0;
    let sumIm = 0;
    for (let i = 0; i < group.length; i++) {
      sumRe += group[i].re;
      sumIm += group[i].im;
    }
    return new Complex(sumRe / group.length, sumIm / group.length);
  }
  throw new RangeError(`${fn}: rtype must be 'min', 'max', or 'avg'`);
}

/**
 * Determine unique roots and their multiplicities within Euclidean tolerance
 * `tol` (`scipy.signal.unique_roots`).
 *
 * @param p - Array of real or complex roots.
 * @param tol - Euclidean clustering radius (default `1e-3`).
 * @param rtype - Cluster representative: `'min'` (default), `'max'`, or `'avg'`.
 */
export function unique_roots(
  p: readonly P2RootInput[],
  tol = 1e-3,
  rtype: RootClusterMode = 'min'
): UniqueRootsResult {
  const roots = toComplexArray(p, 'unique_roots', 'p');
  if (typeof tol !== 'number' || !Number.isFinite(tol) || tol < 0) {
    throw new RangeError('unique_roots: tol must be a finite non-negative number');
  }
  const used = new Uint8Array(roots.length);
  const unique: Complex[] = [];
  const mult: number[] = [];

  for (let i = 0; i < roots.length; i++) {
    if (used[i]) continue;
    const group: Complex[] = [];
    for (let j = i; j < roots.length; j++) {
      if (used[j]) continue;
      if (cAbs(cSub(roots[j], roots[i])) <= tol) {
        used[j] = 1;
        group.push(roots[j]);
      }
    }
    unique.push(reduceRootGroup(group, rtype, 'unique_roots'));
    mult.push(group.length);
  }
  return { unique, mult };
}

function groupConsecutivePoles(
  poles: readonly Complex[],
  tol: number,
  rtype: RootClusterMode,
  fn: string
): { unique: Complex[]; mult: number[] } {
  if (poles.length === 0) return { unique: [], mult: [] };
  const unique: Complex[] = [];
  const mult: number[] = [];
  let base = poles[0];
  let block: Complex[] = [base];
  for (let i = 1; i < poles.length; i++) {
    if (cAbs(cSub(poles[i], base)) <= tol) {
      block.push(poles[i]);
    } else {
      unique.push(reduceRootGroup(block, rtype, fn));
      mult.push(block.length);
      base = poles[i];
      block = [base];
    }
  }
  unique.push(reduceRootGroup(block, rtype, fn));
  mult.push(block.length);
  return { unique, mult };
}

function computePartialFractionFactors(
  roots: readonly Complex[],
  mult: readonly number[]
): { factors: Complex[][]; denominator: Complex[] } {
  let cur: Complex[] = [new Complex(1, 0)];
  const suffixes: Complex[][] = [cur];
  for (let i = roots.length - 1; i >= 1; i--) {
    const mono = [new Complex(1, 0), cNeg(roots[i])];
    for (let m = 0; m < mult[i]; m++) cur = cPolyMul(cur, mono);
    suffixes.push(cur);
  }
  suffixes.reverse();

  const factors: Complex[][] = [];
  let prefix: Complex[] = [new Complex(1, 0)];
  for (let i = 0; i < roots.length; i++) {
    const mono = [new Complex(1, 0), cNeg(roots[i])];
    const block: Complex[][] = [];
    for (let m = 0; m < mult[i]; m++) {
      block.push(cPolyMul(prefix, suffixes[i]));
      prefix = cPolyMul(prefix, mono);
    }
    block.reverse();
    for (let j = 0; j < block.length; j++) factors.push(block[j]);
  }
  return { factors, denominator: prefix };
}

function maybeRealPoly(poly: readonly Complex[]): number[] | Complex[] {
  let maxRe = 0;
  let maxIm = 0;
  for (let i = 0; i < poly.length; i++) {
    const ar = Math.abs(poly[i].re);
    const ai = Math.abs(poly[i].im);
    if (ar > maxRe) maxRe = ar;
    if (ai > maxIm) maxIm = ai;
  }
  if (maxIm <= 1e-12 * Math.max(1, maxRe)) {
    return poly.map((c) => c.re);
  }
  return poly.slice();
}

/**
 * Compute numerator and denominator `b(s) / a(s)` from s-domain partial-fraction
 * expansion `(r, p, k)` (`scipy.signal.invres`).
 *
 * @param r - Residues corresponding to poles `p`.
 * @param p - Poles (repeated poles must appear consecutively).
 * @param k - Direct polynomial terms (highest power first, default `[]`).
 * @param tol - Pole grouping tolerance (default `1e-3`).
 * @param rtype - Repeated-pole reduction mode (default `'avg'`).
 */
export function invres(
  r: readonly P2RootInput[],
  p: readonly P2RootInput[],
  k: readonly P2RootInput[] = [],
  tol = 1e-3,
  rtype: RootClusterMode = 'avg'
): InvResResult {
  const rc = toComplexArray(r, 'invres', 'r');
  const pc = toComplexArray(p, 'invres', 'p');
  if (rc.length !== pc.length) {
    throw new RangeError('invres: r and p must have the same length');
  }
  const kcRaw = toComplexArray(k, 'invres', 'k');
  let kStart = 0;
  while (kStart < kcRaw.length && cAbs(kcRaw[kStart]) === 0) kStart++;
  const kc = kcRaw.slice(kStart);

  const { unique, mult } = groupConsecutivePoles(pc, tol, rtype, 'invres');
  const { factors, denominator } = computePartialFractionFactors(unique, mult);

  let numerator: Complex[] = kc.length === 0 ? [new Complex(0, 0)] : cPolyMul(kc, denominator);
  for (let i = 0; i < rc.length; i++) {
    const term = factors[i].map((c) => cMul(rc[i], c));
    numerator = cPolyAdd(numerator, term);
  }
  return { b: maybeRealPoly(numerator), a: maybeRealPoly(denominator) };
}

/**
 * Compute digital transfer function `b(z^{-1}) / a(z^{-1})` from z-domain
 * partial-fraction expansion `(r, p, k)` (`scipy.signal.invresz`).
 *
 * @param r - Residues corresponding to poles `p`.
 * @param p - Poles (repeated poles must appear consecutively).
 * @param k - Direct polynomial terms in `z^{-1}` (ascending powers, default `[]`).
 * @param tol - Pole grouping tolerance (default `1e-3`).
 * @param rtype - Repeated-pole reduction mode (default `'avg'`).
 */
export function invresz(
  r: readonly P2RootInput[],
  p: readonly P2RootInput[],
  k: readonly P2RootInput[] = [],
  tol = 1e-3,
  rtype: RootClusterMode = 'avg'
): InvResResult {
  const rc = toComplexArray(r, 'invresz', 'r');
  const pc = toComplexArray(p, 'invresz', 'p');
  if (rc.length !== pc.length) {
    throw new RangeError('invresz: r and p must have the same length');
  }
  const kcRaw = toComplexArray(k, 'invresz', 'k');
  let kEnd = kcRaw.length;
  while (kEnd > 0 && cAbs(kcRaw[kEnd - 1]) === 0) kEnd--;
  const kc = kcRaw.slice(0, kEnd);

  const { unique, mult } = groupConsecutivePoles(pc, tol, rtype, 'invresz');
  const { factors, denominator } = computePartialFractionFactors(unique, mult);

  const denRev = denominator.slice().reverse();
  let numerator: Complex[] =
    kc.length === 0 ? [new Complex(0, 0)] : cPolyMul(kc.slice().reverse(), denRev);
  for (let i = 0; i < rc.length; i++) {
    const facRev = factors[i].slice().reverse();
    const term = facRev.map((c) => cMul(rc[i], c));
    numerator = cPolyAdd(numerator, term);
  }
  numerator.reverse();
  return { b: maybeRealPoly(numerator), a: maybeRealPoly(denominator) };
}

// ===========================================================================
// Row 46: minimum_phase (scipy.signal.minimum_phase)
// ===========================================================================

function dhtm(mag: Float64Array): Float64Array {
  const n = mag.length;
  const logMag = new Float64Array(n);
  for (let i = 0; i < n; i++) logMag[i] = Math.log(mag[i]);
  const cep = fftExactFloat64(logMag, undefined, true);
  const mid = Math.floor(n / 2);
  const sigRe = new Float64Array(n);
  const sigIm = new Float64Array(n);
  for (let i = 1; i < mid; i++) {
    sigRe[i] = cep.real[i];
    sigIm[i] = cep.imag[i];
  }
  for (let i = mid + 1; i < n; i++) {
    sigRe[i] = -cep.real[i];
    sigIm[i] = -cep.imag[i];
  }
  const phaseFft = fftExactFloat64(sigRe, sigIm, false);
  const specRe = new Float64Array(n);
  const specIm = new Float64Array(n);
  for (let i = 0; i < n; i++) {
    const ex = Math.exp(phaseFft.real[i]);
    const ph = phaseFft.imag[i];
    specRe[i] = mag[i] * ex * Math.cos(ph);
    specIm[i] = mag[i] * ex * Math.sin(ph);
  }
  const recon = fftExactFloat64(specRe, specIm, true);
  return recon.real;
}

/**
 * Convert a linear-phase FIR filter `h` to a minimum-phase filter
 * (`scipy.signal.minimum_phase`).
 *
 * Matches SciPy 1.18.1 for both `'homomorphic'` (default, supporting `half: true | false`)
 * and `'hilbert'` (`half: true`).
 *
 * @param h - 1-D real linear-phase FIR filter taps (length `>= 3`).
 * @param opts - Optional `{ method, nFft, half }`.
 */
export function minimum_phase(h: P2RealVec, opts?: MinimumPhaseOptions): number[] {
  const hArr = toRealArray(h, 'minimum_phase', 'h');
  if (hArr.length <= 2) {
    throw new RangeError('minimum_phase: h must have length > 2');
  }
  const method = opts?.method ?? 'homomorphic';
  if (method !== 'homomorphic' && method !== 'hilbert') {
    throw new RangeError("minimum_phase: method must be 'homomorphic' or 'hilbert'");
  }
  const half = opts?.half ?? true;
  if (method === 'hilbert' && !half) {
    throw new RangeError("minimum_phase: half=false is only supported for method='homomorphic'");
  }

  const nHalf = Math.floor(hArr.length / 2);
  const nFft = opts?.nFft ?? 2 ** Math.ceil(Math.log2((2 * (hArr.length - 1)) / 0.01));
  if (!Number.isInteger(nFft) || nFft < hArr.length) {
    throw new RangeError(`minimum_phase: nFft must be an integer >= ${hArr.length}`);
  }

  const padded = new Float64Array(nFft);
  for (let i = 0; i < hArr.length; i++) padded[i] = hArr[i];
  const H = fftExactFloat64(padded, undefined, false);

  let hMin: Float64Array;
  if (method === 'hilbert') {
    const Hreal = new Float64Array(nFft);
    let maxH = -Infinity;
    let minH = Infinity;
    const step = ((2 * Math.PI) / nFft) * nHalf;
    for (let k = 0; k < nFft; k++) {
      const w = k * step;
      const val = H.real[k] * Math.cos(w) - H.imag[k] * Math.sin(w);
      Hreal[k] = val;
      if (val > maxH) maxH = val;
      if (val < minH) minH = val;
    }
    const dp = maxH - 1;
    const ds = -minH;
    const sDen = Math.sqrt(1 + dp + ds) + Math.sqrt(Math.max(0, 1 - dp + ds));
    const S = 4 / (sDen * sDen);
    for (let k = 0; k < nFft; k++) {
      Hreal[k] = Math.sqrt(Math.max(0, (Hreal[k] + ds) * S)) + 1e-10;
    }
    hMin = dhtm(Hreal);
  } else {
    const mag = new Float64Array(nFft);
    let minPos = Infinity;
    for (let k = 0; k < nFft; k++) {
      const m = Math.hypot(H.real[k], H.imag[k]);
      mag[k] = m;
      if (m > 0 && m < minPos) minPos = m;
    }
    const eps = Number.isFinite(minPos) ? 1e-7 * minPos : 1e-15;
    const logMag = new Float64Array(nFft);
    const scale = half ? 0.5 : 1.0;
    for (let k = 0; k < nFft; k++) {
      logMag[k] = Math.log(mag[k] + eps) * scale;
    }
    const cep = fftExactFloat64(logMag, undefined, true).real;
    const stop = Math.floor(nFft / 2);
    const winCep = new Float64Array(nFft);
    winCep[0] = cep[0];
    for (let k = 1; k < stop; k++) winCep[k] = 2 * cep[k];
    winCep[stop] = (1 + (nFft % 2)) * cep[stop];
    const spec = fftExactFloat64(winCep, undefined, false);
    const expRe = new Float64Array(nFft);
    const expIm = new Float64Array(nFft);
    for (let k = 0; k < nFft; k++) {
      const r = Math.exp(spec.real[k]);
      expRe[k] = r * Math.cos(spec.imag[k]);
      expIm[k] = r * Math.sin(spec.imag[k]);
    }
    hMin = fftExactFloat64(expRe, expIm, true).real;
  }

  const nOut = half ? nHalf + (hArr.length % 2) : hArr.length;
  return Array.from(hMin.subarray(0, nOut));
}

// ===========================================================================
// Rows 6, 13, 14, 15, 52, 59: ctf, sos2ctf, zp2ctf, ctf2zp, ctffilt, cascade
// ===========================================================================

function isCascadeTransferFunction(x: unknown): x is CascadeTransferFunction {
  return (
    typeof x === 'object' &&
    x !== null &&
    'kind' in x &&
    x.kind === 'ctf' &&
    'b' in x &&
    'a' in x &&
    Array.isArray(x.b) &&
    Array.isArray(x.a)
  );
}

function normalizeSectionMatrix(
  m: P2RealVec | readonly P2RealVec[],
  fn: string,
  label: string
): number[][] {
  if (Array.isArray(m) && m.length > 0 && (Array.isArray(m[0]) || m[0] instanceof Float64Array)) {
    return m.map((row, idx) => toRealArray(row, fn, `${label}[${idx}]`));
  }
  return [toRealArray(m, fn, label)];
}

/**
 * Construct a normalized Cascaded Transfer Function (CTF) object from single-
 * or multi-section numerator/denominator arrays (`MATLAB: ctf`).
 *
 * @param b - Section numerator row `number[]` or matrix `number[][]`.
 * @param a - Section denominator row `number[]` or matrix `number[][]` (default `[1]` per section).
 */
export function ctf(
  b: P2RealVec | readonly P2RealVec[],
  a?: P2RealVec | readonly P2RealVec[]
): CascadeTransferFunction {
  const bRows = normalizeSectionMatrix(b, 'ctf', 'b');
  if (bRows.length === 0 || bRows.some((r) => r.length === 0)) {
    throw new RangeError('ctf: b must contain at least one non-empty section');
  }
  let aRows: number[][];
  if (a === undefined) {
    aRows = bRows.map(() => [1]);
  } else {
    aRows = normalizeSectionMatrix(a, 'ctf', 'a');
    if (aRows.length === 1 && bRows.length > 1) {
      const single = aRows[0];
      aRows = bRows.map(() => single.slice());
    }
    if (aRows.length !== bRows.length) {
      throw new RangeError('ctf: b and a must have the same number of sections');
    }
  }
  for (let s = 0; s < aRows.length; s++) {
    if (aRows[s].length === 0 || aRows[s][0] === 0) {
      throw new RangeError(`ctf: section ${s} denominator must start with a nonzero value`);
    }
  }
  return { kind: 'ctf', b: bRows, a: aRows, sections: bRows.length };
}

/**
 * Convert a second-order sections matrix `sos` (`L × 6`) to Cascaded Transfer
 * Function form `{ kind: 'ctf', b, a, sections }` (`MATLAB: sos2ctf`).
 *
 * @param sos - Second-order sections matrix `[L][6]`.
 */
export function sos2ctf(sos: readonly (readonly number[])[]): CascadeTransferFunction {
  const sections = validateSosMatrix(sos, 'sos2ctf');
  const b = sections.map((row) => [row[0], row[1], row[2]]);
  const a = sections.map((row) => [row[3], row[4], row[5]]);
  return { kind: 'ctf', b, a, sections: sections.length };
}

/**
 * Convert zero-pole-gain `(z, p, k)` to Cascaded Transfer Function (CTF) form
 * (`MATLAB: zp2ctf`).
 *
 * Groups conjugate-symmetric zeros and poles into real second-order sections
 * via `zpk2sos` and splits them into `{ b, a }` section arrays.
 *
 * @param z - Zeros (real or complex conjugate pairs).
 * @param p - Poles (real or complex conjugate pairs).
 * @param k - Scalar gain (default `1`).
 */
export function zp2ctf(
  z: readonly P2RootInput[],
  p: readonly P2RootInput[],
  k = 1
): CascadeTransferFunction {
  const zc = toComplexArray(z, 'zp2ctf', 'z');
  const pc = toComplexArray(p, 'zp2ctf', 'p');
  if (typeof k !== 'number' || !Number.isFinite(k)) {
    throw new TypeError('zp2ctf: k must be a finite number');
  }
  if (pc.length === 0) {
    const bPoly = cPolyFromRoots(zc).map((c) => c.re * k);
    return { kind: 'ctf', b: [bPoly], a: [[1]], sections: 1 };
  }
  if (zc.length <= pc.length) {
    const sos = zpk2sos(zc, pc, k);
    return sos2ctf(sos);
  }
  // Improper case (more zeros than poles): expand as single section
  const bPoly = cPolyFromRoots(zc).map((c) => c.re * k);
  const aPoly = cPolyFromRoots(pc).map((c) => c.re);
  return { kind: 'ctf', b: [bPoly], a: [aPoly], sections: 1 };
}

/**
 * Convert a Cascaded Transfer Function `(B, A)` (or {@link CascadeTransferFunction})
 * to zero-pole-gain `{ z, p, k }` form (`MATLAB: ctf2zp`).
 *
 * @param bOrCtf - CTF object or numerator section matrix `B`.
 * @param a - Denominator section matrix `A` (required when `bOrCtf` is not a CTF object).
 */
export function ctf2zp(
  bOrCtf: CascadeTransferFunction | P2RealVec | readonly P2RealVec[],
  a?: P2RealVec | readonly P2RealVec[]
): P2ZpkResult {
  const obj = isCascadeTransferFunction(bOrCtf) ? bOrCtf : ctf(bOrCtf, a);
  const allZ: Complex[] = [];
  const allP: Complex[] = [];
  let gain = 1;
  for (let s = 0; s < obj.sections; s++) {
    const sec = sectionTf2Zpk(obj.b[s], obj.a[s]);
    for (let i = 0; i < sec.z.length; i++) allZ.push(sec.z[i]);
    for (let i = 0; i < sec.p.length; i++) allP.push(sec.p[i]);
    gain *= sec.k;
  }
  return { z: allZ, p: allP, k: gain };
}

/**
 * Filter a 1-D input signal `x` through a Cascaded Transfer Function `(B, A)`
 * (or {@link CascadeTransferFunction}) section by section (`MATLAB: ctffilt`).
 *
 * @param bOrCtf - CTF object or section numerator matrix `B`.
 * @param aOrX - Section denominator matrix `A` (when passing `(B, A, x)`) or signal `x` (when passing `(ctfObj, x)`).
 * @param xMaybe - Input signal `x` when passing `(B, A, x)`.
 */
export function ctffilt(bOrCtf: CascadeTransferFunction, x: P2RealVec): number[];
export function ctffilt(
  b: P2RealVec | readonly P2RealVec[],
  a: P2RealVec | readonly P2RealVec[],
  x: P2RealVec
): number[];
export function ctffilt(
  bOrCtf: CascadeTransferFunction | P2RealVec | readonly P2RealVec[],
  aOrX: P2RealVec | readonly P2RealVec[],
  xMaybe?: P2RealVec
): number[] {
  let obj: CascadeTransferFunction;
  let sig: number[];
  if (isCascadeTransferFunction(bOrCtf)) {
    obj = bOrCtf;
    sig = toRealArray(aOrX, 'ctffilt', 'x');
  } else {
    if (xMaybe === undefined) {
      throw new TypeError('ctffilt: expected (ctfObj, x) or (B, A, x)');
    }
    obj = ctf(bOrCtf, aOrX);
    sig = toRealArray(xMaybe, 'ctffilt', 'x');
  }
  if (sig.length === 0) return [];
  let y = sig.slice();
  for (let s = 0; s < obj.sections; s++) {
    y = lfilter(obj.b[s], obj.a[s], y);
  }
  return y;
}

function toCtfSections(item: CascadeFilterInput, idx: number): CascadeTransferFunction {
  if (isCascadeTransferFunction(item)) return item;
  if (Array.isArray(item)) {
    return sos2ctf(item);
  }
  if (typeof item === 'object' && item !== null) {
    if ('z' in item && 'p' in item && 'k' in item) {
      return zp2ctf(item.z, item.p, item.k);
    }
    if ('b' in item) {
      return ctf(item.b, item.a);
    }
  }
  throw new TypeError(
    `cascade: filter argument #${idx} must be a CTF, SOS, { b, a }, or { z, p, k }`
  );
}

/**
 * Cascade two or more discrete-time filters in series (`MATLAB: cascade`).
 *
 * Accepts any combination of `{ b, a }` transfer functions, SOS matrices,
 * `{ z, p, k }` objects, or {@link CascadeTransferFunction} objects and returns
 * a {@link CascadedFilterObject} holding the individual sections, combined
 * single-section `(combinedB, combinedA)`, and a `.filter(x)` method.
 *
 * @param filters - One or more filters to cascade in series.
 */
export function cascade(...filters: CascadeFilterInput[]): CascadedFilterObject {
  if (filters.length === 0) {
    throw new RangeError('cascade: at least one filter is required');
  }
  const bRows: number[][] = [];
  const aRows: number[][] = [];
  let combinedB: number[] = [1];
  let combinedA: number[] = [1];

  for (let i = 0; i < filters.length; i++) {
    const sec = toCtfSections(filters[i], i);
    for (let s = 0; s < sec.sections; s++) {
      bRows.push(sec.b[s].slice());
      aRows.push(sec.a[s].slice());
      combinedB = polyMulRealP2(combinedB, sec.b[s]);
      combinedA = polyMulRealP2(combinedA, sec.a[s]);
    }
  }

  const base: CascadeTransferFunction = {
    kind: 'ctf',
    b: bRows,
    a: aRows,
    sections: bRows.length,
  };
  return {
    ...base,
    combinedB,
    combinedA,
    filter: (x: P2RealVec): number[] => ctffilt(base, x),
  };
}
