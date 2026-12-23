/**
 * Analog filter band transformations (`lp2lp`, `lp2hp`, `lp2bp`, `lp2bs`),
 * shared bilinear ZPK transform, conjugate-pair sorting, polynomial root
 * finding (Aberth-Ehrlich), and the unified analog/digital IIR design pipeline
 * (`output: 'ba' | 'zpk' | 'sos'`, `analog`, `fs`).
 *
 * Matches `scipy.signal` (`lp2lp`, `lp2hp`, `lp2bp`, `lp2bs`, `lp2*_zpk`,
 * `bilinear_zpk`, `zpk2sos`) and MATLAB Signal Processing Toolbox conventions.
 *
 * @packageDocumentation
 */
import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import { eigvals } from '@danielsimonjr/mathts-matrix';
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { assertLoopOrder } from '../../shared/limits.js';

/** A real coefficient or sample vector. */
export type RealVec = readonly number[] | Float64Array;

/** A zero or pole root accepted by ZPK routines: real number, Complex, or `{ re, im }`. */
export type ComplexRootInput = number | Complex | { readonly re: number; readonly im?: number };

/** Transfer-function representation `{ b, a }` (highest power first). */
export interface BaFilter {
  /** Numerator polynomial coefficients. */
  b: number[];
  /** Denominator polynomial coefficients. */
  a: number[];
}

/** Zero-pole-gain representation `{ z, p, k }`. */
export interface AnalogProto {
  /** Zeros in the complex plane. */
  z: Complex[];
  /** Poles in the complex plane. */
  p: Complex[];
  /** System gain. */
  k: number;
}

/** Alias for a zero-pole-gain filter representation. */
export type ZpkFilter = AnalogProto;

/** Canonical filter band type: lowpass, highpass, bandpass, or bandstop. */
export type FilterBtype = 'low' | 'high' | 'bandpass' | 'bandstop';

/** Output representation selector for IIR filter designers. */
export type FilterOutput = 'ba' | 'zpk' | 'sos';

/** Shared options for classical IIR filter designers (`butter`, `cheby1`, `cheby2`, `ellip`, `bessel`). */
export interface IirDesignOptions {
  /** Band type (`'low'`, `'high'`, `'bandpass'`, `'bandstop'`, or SciPy/MATLAB aliases). */
  btype?: FilterBtype | string;
  /** When `true`, return an analog filter in rad/s (default `false`, digital). */
  analog?: boolean;
  /** Output form: `'ba'` (default), `'zpk'`, or `'sos'`. */
  output?: FilterOutput;
  /** Sampling frequency of the digital system (default normalized `fs = 2`, Nyquist = 1). */
  fs?: number;
}

/** Union of possible outputs returned by IIR designers depending on `output`. */
export type IirDesignResult = BaFilter | ZpkFilter | number[][];

/** Sum of two Complex values. */
export const cAdd = (p: Complex, q: Complex): Complex => p.add(q);
/** Difference of two Complex values. */
export const cSub = (p: Complex, q: Complex): Complex => p.sub(q);
/** Product of two Complex values. */
export const cMul = (p: Complex, q: Complex): Complex => p.multiply(q);
/** Quotient of two Complex values. */
export const cDiv = (p: Complex, q: Complex): Complex => p.divide(q);
/** Scale a Complex by a real scalar. */
export const cScale = (p: Complex, s: number): Complex => cMul(p, new Complex(s, 0));

/**
 * Convert a numeric, `Complex`, or plain `{ re, im }` root into a `Complex` instance.
 *
 * @param x - Root value
 * @param fn - Caller name for error reporting
 * @returns `Complex` instance
 * @throws TypeError if `x` is not a valid complex root
 */
export function toComplexRoot(x: unknown, fn = 'zpk'): Complex {
  if (isComplex(x)) return new Complex(x.re, x.im);
  if (typeof x === 'number') return new Complex(x, 0);
  if (typeof x === 'object' && x !== null && typeof (x as { re?: unknown }).re === 'number') {
    const parts = x as { re: number; im?: number };
    const im = parts.im === undefined ? 0 : parts.im;
    if (typeof im !== 'number') {
      throw new TypeError(`${fn}: imaginary part must be a number (got ${typeof im})`);
    }
    return new Complex(parts.re, im);
  }
  throw new TypeError(
    `${fn}: roots must be numbers, Complex instances or { re, im } objects (got ${typeof x})`
  );
}

/**
 * Product of two real polynomials as coefficient arrays. The result preserves
 * the coefficient ordering (ascending or descending) of the inputs.
 *
 * @param p - Coefficients of the first polynomial
 * @param q - Coefficients of the second polynomial
 * @returns Product polynomial of length `p.length + q.length - 1`
 */
export function realPolyMul(p: readonly number[], q: readonly number[]): number[] {
  if (p.length === 0 || q.length === 0) return [];
  const res = new Array<number>(p.length + q.length - 1).fill(0);
  for (let i = 0; i < p.length; i++) {
    for (let j = 0; j < q.length; j++) res[i + j] += p[i] * q[j];
  }
  return res;
}

/** Add two ascending-power polynomials. */
export function polyAddAsc(p: readonly number[], q: readonly number[]): number[] {
  const res = new Array<number>(Math.max(p.length, q.length)).fill(0);
  for (let i = 0; i < p.length; i++) res[i] += p[i];
  for (let i = 0; i < q.length; i++) res[i] += q[i];
  return res;
}

/** Raise an ascending-power polynomial to a non-negative integer power. */
export function polyPowAsc(p: readonly number[], n: number): number[] {
  let res: number[] = [1];
  let base = p.slice();
  let exp = n;
  while (exp > 0) {
    if (exp & 1) res = realPolyMul(res, base);
    exp >>= 1;
    if (exp > 0) base = realPolyMul(base, base);
  }
  return res;
}

/** Remove leading zeros from a descending-power polynomial, keeping at least one element. */
export function trimLeadingZeros(coeffs: readonly number[]): number[] {
  let i = 0;
  while (i < coeffs.length - 1 && coeffs[i] === 0) i++;
  return coeffs.slice(i);
}

/** Real polynomial coefficients (highest degree first) of `∏(x − r_k)`. */
export function polyFromRoots(roots: readonly Complex[]): number[] {
  let c: Complex[] = [new Complex(1, 0)];
  for (const r of roots) {
    const next: Complex[] = Array.from({ length: c.length + 1 }, () => new Complex(0, 0));
    for (let i = 0; i < c.length; i++) {
      next[i] = cAdd(next[i], c[i]);
      next[i + 1] = cSub(next[i + 1], cMul(c[i], r));
    }
    c = next;
  }
  return c.map((z) => z.re);
}

/** Product of `term(r)` over `roots`, starting from `1 + 0i`. */
export function productOf(roots: readonly Complex[], term: (r: Complex) => Complex): Complex {
  let prod = new Complex(1, 0);
  for (const r of roots) prod = cMul(prod, term(r));
  return prod;
}

/** Descending-power polynomial division `a = q * b + r` for real polynomials (`b[0] !== 0`). */
function polyDivModDesc(
  aIn: readonly number[],
  bIn: readonly number[]
): { q: number[]; r: number[] } {
  const a = aIn.slice();
  const b = trimLeadingZeros(bIn);
  const degA = a.length - 1;
  const degB = b.length - 1;
  if (degA < degB) return { q: [0], r: a };
  const q = new Array<number>(degA - degB + 1).fill(0);
  const leadB = b[0];
  for (let i = 0; i <= degA - degB; i++) {
    const fac = a[i] / leadB;
    q[i] = fac;
    if (fac !== 0) {
      for (let j = 0; j <= degB; j++) a[i + j] -= fac * b[j];
    }
  }
  return { q, r: a.slice(degA - degB + 1) };
}

/** Monic Euclidean GCD of two descending real polynomials with relative zero-remainder tolerance. */
function polyGcdMonicDesc(aIn: readonly number[], bIn: readonly number[], tol: number): number[] {
  let a = trimLeadingZeros(aIn).map((v, _, arr) => v / arr[0]);
  let b = trimLeadingZeros(bIn).map((v, _, arr) => v / arr[0]);
  while (b.length > 1) {
    const { r } = polyDivModDesc(a, b);
    const aNorm = Math.max(1, ...a.map(Math.abs));
    const rNorm = r.length === 0 ? 0 : Math.max(...r.map(Math.abs));
    if (rNorm <= tol * aNorm) return b;
    let lead = 0;
    while (lead < r.length && Math.abs(r[lead]) <= tol * aNorm) lead++;
    if (lead >= r.length) return b;
    const rTrim = r.slice(lead);
    if (rTrim.length === 1) return [1];
    a = b;
    b = rTrim.map((v) => v / rTrim[0]);
  }
  return [1];
}

/**
 * Find all complex roots of a real polynomial (highest power first)
 * using deflation of zero roots, square-free GCD deflation of repeated factors,
 * quadratic closed form for degree <= 2, and balanced companion matrix eigenvalues
 * (`eigvals`, real Francis double-shift QR) for higher degrees.
 *
 * @param coeffs - Polynomial coefficients (highest power first)
 * @returns Array of complex roots
 */
export function polyRootsAberth(coeffs: readonly number[]): Complex[] {
  const trimmed = trimLeadingZeros(coeffs);
  let deg = trimmed.length - 1;
  if (deg < 1) return [];
  const lead = trimmed[0];
  if (!Number.isFinite(lead) || lead === 0) return [];

  // Factor out trailing zero roots z = 0 exactly before solving.
  const zeroRoots: Complex[] = [];
  let end = trimmed.length - 1;
  while (end > 0 && trimmed[end] === 0) {
    zeroRoots.push(new Complex(0, 0));
    end--;
  }
  const reduced = trimmed.slice(0, end + 1).map((v) => v / lead);
  deg = reduced.length - 1;
  if (deg === 0) return zeroRoots;
  if (deg === 1) {
    zeroRoots.push(new Complex(-reduced[1], 0));
    return zeroRoots;
  }
  if (deg === 2) {
    const b = reduced[1];
    const c = reduced[2];
    const disc = b * b - 4 * c;
    if (disc >= 0) {
      const sq = Math.sqrt(disc);
      zeroRoots.push(new Complex((-b + sq) / 2, 0), new Complex((-b - sq) / 2, 0));
    } else {
      const sq = Math.sqrt(-disc);
      zeroRoots.push(new Complex(-b / 2, sq / 2), new Complex(-b / 2, -sq / 2));
    }
    return zeroRoots;
  }

  // Square-free deflation via gcd(P, P'): resolves exact repeated factors (e.g. (z + 1)^N
  // in Butterworth/Chebyshev numerators) to full float64 precision rather than eps^(1/m).
  const deriv = Array.from({ length: deg }, (_, i) => ((deg - i) * reduced[i]) / deg);
  const g = polyGcdMonicDesc(reduced, deriv, 1e-10);
  if (g.length > 1 && g.length <= deg) {
    const { q, r } = polyDivModDesc(reduced, g);
    const pNorm = Math.max(1, ...reduced.map(Math.abs));
    const rNorm = r.length === 0 ? 0 : Math.max(...r.map(Math.abs));
    if (rNorm <= 1e-9 * pNorm) {
      return [...zeroRoots, ...polyRootsAberth(q), ...polyRootsAberth(g)];
    }
  }

  // Balanced companion matrix solved by real Francis double-shift QR (eigvals),
  // matching NumPy/MATLAB roots and guaranteeing exact conjugate-pair symmetry
  // even for clustered roots.
  const rawScale = Math.pow(Math.abs(reduced[deg]), 1 / deg);
  const scale = Number.isFinite(rawScale) && rawScale > 0 ? rawScale : 1;
  const comp: number[][] = Array.from({ length: deg }, () => new Array<number>(deg).fill(0));
  let sPow = scale;
  for (let j = 0; j < deg; j++) {
    comp[0][j] = -reduced[j + 1] / sPow;
    sPow *= scale;
  }
  for (let i = 1; i < deg; i++) {
    comp[i][i - 1] = 1;
  }
  const evs = eigvals(comp);
  for (const e of evs) {
    const r = e.re * scale;
    const im = e.im * scale;
    const cleanIm = Math.abs(im) < 1e-13 * Math.max(1, Math.abs(r)) ? 0 : im;
    zeroRoots.push(new Complex(r, cleanIm));
  }
  return zeroRoots;
}

/**
 * Sort complex numbers into complex-conjugate pairs (negative imaginary part
 * first) followed by real numbers in ascending order, matching MATLAB `cplxpair`.
 *
 * @param x - Array of complex or real values
 * @param tol - Relative tolerance for conjugate pairing (default `100 * Number.EPSILON`)
 * @returns Sorted `Complex[]` array
 * @throws TypeError if `x` is not an array or contains invalid entries
 * @throws RangeError if `tol` is negative or a complex entry has no conjugate pair
 */
export function cplxpair(x: readonly ComplexRootInput[], tol?: number): Complex[] {
  if (!Array.isArray(x) && !(ArrayBuffer.isView(x) && !(x instanceof DataView))) {
    throw new TypeError('cplxpair: expected an array of real or complex numbers');
  }
  const tolerance = tol === undefined ? 100 * Number.EPSILON : tol;
  if (typeof tolerance !== 'number' || !Number.isFinite(tolerance) || tolerance < 0) {
    throw new RangeError(`cplxpair: tol must be a non-negative finite number (got ${tolerance})`);
  }
  const list: Complex[] = Array.from(x as ArrayLike<unknown>, (item) =>
    toComplexRoot(item, 'cplxpair')
  );
  if (list.length === 0) return [];
  for (const c of list) {
    if (!Number.isFinite(c.re) || !Number.isFinite(c.im)) {
      throw new RangeError('cplxpair: all entries must be finite');
    }
  }

  const reals: Complex[] = [];
  const complex: Complex[] = [];
  for (const c of list) {
    const mag = Math.hypot(c.re, c.im);
    if (Math.abs(c.im) <= tolerance * Math.max(mag, 1e-300)) {
      reals.push(new Complex(c.re, 0));
    } else {
      complex.push(c);
    }
  }

  if (complex.length % 2 !== 0) {
    throw new RangeError('cplxpair: complex numbers could not be paired');
  }

  // Sort complex elements by ascending real part to pair neighbors robustly.
  complex.sort((a, b) => a.re - b.re || a.im - b.im);
  const used = new Array<boolean>(complex.length).fill(false);
  const pairs: [Complex, Complex][] = [];

  for (let i = 0; i < complex.length; i++) {
    if (used[i]) continue;
    const a = complex[i];
    const magA = Math.hypot(a.re, a.im);
    let bestIdx = -1;
    let bestDist = Infinity;
    for (let j = i + 1; j < complex.length; j++) {
      if (used[j]) continue;
      const b = complex[j];
      const dist = Math.hypot(a.re - b.re, a.im + b.im);
      if (dist <= tolerance * Math.max(magA, Math.hypot(b.re, b.im), 1e-300) && dist < bestDist) {
        bestDist = dist;
        bestIdx = j;
      }
    }
    if (bestIdx === -1) {
      throw new RangeError('cplxpair: complex numbers could not be paired');
    }
    used[i] = true;
    used[bestIdx] = true;
    const b = complex[bestIdx];
    const avgRe = 0.5 * (a.re + b.re);
    const avgAbsIm = 0.5 * (Math.abs(a.im) + Math.abs(b.im));
    // MATLAB convention: negative imaginary part first, positive second.
    pairs.push([new Complex(avgRe, -avgAbsIm), new Complex(avgRe, avgAbsIm)]);
  }

  pairs.sort((p1, p2) => p1[0].re - p2[0].re || Math.abs(p1[0].im) - Math.abs(p2[0].im));
  reals.sort((a, b) => a.re - b.re);

  const out: Complex[] = [];
  for (const [lo, hi] of pairs) out.push(lo, hi);
  for (const r of reals) out.push(r);
  return out;
}

// ---------------------------------------------------------------------------
// Analog band transformations (ZPK & TF forms)
// ---------------------------------------------------------------------------

/** Coerce the `(z, p, k)` arguments of a ZPK routine, with a clear error for a wrong type. */
export function coerceZpk(
  fn: string,
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number
): ZpkFilter {
  if (typeof k !== 'number') {
    throw new TypeError(`${fn}: gain k must be a number (got ${typeof k})`);
  }
  if (!Number.isFinite(k)) {
    throw new RangeError(`${fn}: gain k must be finite (got ${k})`);
  }
  const roots = (which: string, list: unknown): Complex[] => {
    if (!Array.isArray(list) && !(list instanceof Float64Array)) {
      throw new TypeError(`${fn}: ${which} must be an array of real or complex numbers`);
    }
    return Array.from(list as ArrayLike<unknown>, (v) => {
      const root = toComplexRoot(v, fn);
      if (!Number.isFinite(root.re) || !Number.isFinite(root.im)) {
        throw new RangeError(`${fn}: ${which} must contain finite values`);
      }
      return root;
    });
  };
  return { z: roots('zeros z', z), p: roots('poles p', p), k };
}

/** Reject a frequency argument that is not a number before the range check. */
function checkFrequencyType(fn: string, name: string, v: unknown): void {
  if (typeof v !== 'number') {
    throw new TypeError(`${fn}: ${name} must be a number (got ${typeof v})`);
  }
}

function relativeDegree(z: readonly Complex[], p: readonly Complex[]): number {
  const degree = p.length - z.length;
  if (degree < 0) throw new RangeError('Improper transfer function: fewer poles than zeros');
  return degree;
}

/**
 * Move an analog lowpass prototype to cutoff `wo` (`s -> s / wo`) in zero-pole-gain form,
 * matching `scipy.signal.lp2lp_zpk(z, p, k, wo=1.0)`.
 *
 * @param zIn - Zeros of the prototype (numbers, `Complex`, or `{ re, im }`)
 * @param pIn - Poles of the prototype
 * @param kIn - Gain of the prototype
 * @param wo - Desired cutoff (rad/s, default `1`)
 * @returns Transformed `{ z, p, k }`
 */
export function lp2lpZpk(
  zIn: readonly ComplexRootInput[],
  pIn: readonly ComplexRootInput[],
  kIn: number,
  wo = 1
): AnalogProto {
  const { z, p, k } = coerceZpk('lp2lpZpk', zIn, pIn, kIn);
  checkFrequencyType('lp2lpZpk', 'wo', wo);
  if (!(wo > 0) || !Number.isFinite(wo)) {
    throw new RangeError(`lp2lp: cutoff frequency wo must be positive and finite (got ${wo})`);
  }
  const degree = relativeDegree(z, p);
  return {
    z: z.map((zv) => cScale(zv, wo)),
    p: p.map((pv) => cScale(pv, wo)),
    k: k * Math.pow(wo, degree),
  };
}

/**
 * Transform an analog lowpass prototype to a highpass filter (`s -> wo / s`) in
 * zero-pole-gain form, matching `scipy.signal.lp2hp_zpk(z, p, k, wo=1.0)`.
 *
 * @param zIn - Zeros of the prototype (numbers, `Complex`, or `{ re, im }`)
 * @param pIn - Poles of the prototype
 * @param kIn - Gain of the prototype
 * @param wo - Desired cutoff (rad/s, default `1`)
 * @returns Transformed `{ z, p, k }`; zeros at infinity move to `s = 0`
 */
export function lp2hpZpk(
  zIn: readonly ComplexRootInput[],
  pIn: readonly ComplexRootInput[],
  kIn: number,
  wo = 1
): AnalogProto {
  const { z, p, k } = coerceZpk('lp2hpZpk', zIn, pIn, kIn);
  checkFrequencyType('lp2hpZpk', 'wo', wo);
  if (!(wo > 0) || !Number.isFinite(wo)) {
    throw new RangeError(`lp2hp: cutoff frequency wo must be positive and finite (got ${wo})`);
  }
  const degree = relativeDegree(z, p);
  const woC = new Complex(wo, 0);
  const zHp = z.map((zv) => cDiv(woC, zv));
  for (let i = 0; i < degree; i++) zHp.push(new Complex(0, 0));
  const prodZ = productOf(z, (zv) => zv.negate());
  const prodP = productOf(p, (pv) => pv.negate());
  return { z: zHp, p: p.map((pv) => cDiv(woC, pv)), k: k * cDiv(prodZ, prodP).re };
}

/** Quadratic root map `r +/- sqrt(r^2 - wo^2)` shared by `lp2bpZpk` and `lp2bsZpk`. */
function bandQuadraticRoots(mapped: readonly Complex[], wo2: Complex): Complex[] {
  const plus = mapped.map((r) => cAdd(r, cSub(cMul(r, r), wo2).sqrt()));
  const minus = mapped.map((r) => cSub(r, cSub(cMul(r, r), wo2).sqrt()));
  return plus.concat(minus);
}

/**
 * Transform an analog lowpass prototype to a bandpass filter (`s -> (s^2 + wo^2) / (s * bw)`)
 * in zero-pole-gain form, matching `scipy.signal.lp2bp_zpk(z, p, k, wo=1.0, bw=1.0)`.
 *
 * @param zIn - Zeros of the prototype (numbers, `Complex`, or `{ re, im }`)
 * @param pIn - Poles of the prototype
 * @param kIn - Gain of the prototype
 * @param wo - Desired center frequency (rad/s, default `1`)
 * @param bw - Desired bandwidth (rad/s, default `1`)
 * @returns Transformed `{ z, p, k }` of twice the order
 */
export function lp2bpZpk(
  zIn: readonly ComplexRootInput[],
  pIn: readonly ComplexRootInput[],
  kIn: number,
  wo = 1,
  bw = 1
): AnalogProto {
  const { z, p, k } = coerceZpk('lp2bpZpk', zIn, pIn, kIn);
  checkFrequencyType('lp2bpZpk', 'wo', wo);
  checkFrequencyType('lp2bpZpk', 'bw', bw);
  if (!(wo > 0) || !Number.isFinite(wo)) {
    throw new RangeError(`lp2bp: center frequency wo must be positive and finite (got ${wo})`);
  }
  if (!(bw > 0) || !Number.isFinite(bw)) {
    throw new RangeError(`lp2bp: bandwidth bw must be positive and finite (got ${bw})`);
  }
  const degree = relativeDegree(z, p);
  const wo2 = new Complex(wo * wo, 0);
  const shift = (roots: readonly Complex[]): Complex[] =>
    bandQuadraticRoots(
      roots.map((r) => cScale(r, bw / 2)),
      wo2
    );
  const zBp = shift(z);
  for (let i = 0; i < degree; i++) zBp.push(new Complex(0, 0));
  return { z: zBp, p: shift(p), k: k * Math.pow(bw, degree) };
}

/**
 * Transform an analog lowpass prototype to a bandstop filter (`s -> (s * bw) / (s^2 + wo^2)`)
 * in zero-pole-gain form, matching `scipy.signal.lp2bs_zpk(z, p, k, wo=1.0, bw=1.0)`.
 *
 * @param zIn - Zeros of the prototype (numbers, `Complex`, or `{ re, im }`)
 * @param pIn - Poles of the prototype
 * @param kIn - Gain of the prototype
 * @param wo - Desired center frequency (rad/s, default `1`)
 * @param bw - Desired bandwidth (rad/s, default `1`)
 * @returns Transformed `{ z, p, k }` of twice the order
 */
export function lp2bsZpk(
  zIn: readonly ComplexRootInput[],
  pIn: readonly ComplexRootInput[],
  kIn: number,
  wo = 1,
  bw = 1
): AnalogProto {
  const { z, p, k } = coerceZpk('lp2bsZpk', zIn, pIn, kIn);
  checkFrequencyType('lp2bsZpk', 'wo', wo);
  checkFrequencyType('lp2bsZpk', 'bw', bw);
  if (!(wo > 0) || !Number.isFinite(wo)) {
    throw new RangeError(`lp2bs: center frequency wo must be positive and finite (got ${wo})`);
  }
  if (!(bw > 0) || !Number.isFinite(bw)) {
    throw new RangeError(`lp2bs: bandwidth bw must be positive and finite (got ${bw})`);
  }
  const degree = relativeDegree(z, p);
  const wo2 = new Complex(wo * wo, 0);
  const bw2 = new Complex(bw / 2, 0);
  const shift = (roots: readonly Complex[]): Complex[] =>
    bandQuadraticRoots(
      roots.map((r) => cDiv(bw2, r)),
      wo2
    );
  const zBs = shift(z);
  for (let i = 0; i < degree; i++) zBs.push(new Complex(0, wo));
  for (let i = 0; i < degree; i++) zBs.push(new Complex(0, -wo));
  const prodZ = productOf(z, (zv) => zv.negate());
  const prodP = productOf(p, (pv) => pv.negate());
  return { z: zBs, p: shift(p), k: k * cDiv(prodZ, prodP).re };
}

/**
 * Tustin bilinear transform of a ZPK analog filter (`scipy.signal.bilinear_zpk`),
 * with optional MATLAB frequency prewarping `fp`.
 *
 * @param zIn - Analog zeros (numbers, `Complex`, or `{ re, im }`)
 * @param pIn - Analog poles
 * @param kIn - Analog gain
 * @param fs - Sampling rate (Hz)
 * @param fp - Optional prewarping frequency (Hz, `0 < fp < fs / 2`)
 * @returns Digital `{ z, p, k }`
 */
export function bilinearZpk(
  zIn: readonly ComplexRootInput[],
  pIn: readonly ComplexRootInput[],
  kIn: number,
  fs: number,
  fp?: number
): AnalogProto {
  const { z, p, k } = coerceZpk('bilinearZpk', zIn, pIn, kIn);
  checkFrequencyType('bilinearZpk', 'fs', fs);
  if (!(fs > 0) || !Number.isFinite(fs)) {
    throw new RangeError(`bilinear: fs must be positive and finite (got ${fs})`);
  }
  let fs2Val = 2 * fs;
  if (fp !== undefined) {
    if (typeof fp !== 'number' || !Number.isFinite(fp) || !(fp > 0 && fp < fs / 2)) {
      throw new RangeError(`bilinear: prewarp frequency fp must satisfy 0 < fp < fs/2 (got ${fp})`);
    }
    fs2Val = (2 * Math.PI * fp) / Math.tan((Math.PI * fp) / fs);
  }
  return bilinearRoots(z, p, k, fs2Val);
}

/** The bilinear map `z = (c + s) / (c - s)`; an infinite root gives `NaN`, as in SciPy. */
function bilinearRoots(
  z: readonly Complex[],
  p: readonly Complex[],
  k: number,
  c: number
): AnalogProto {
  const degree = relativeDegree(z, p);
  const fs2 = new Complex(c, 0);
  const zZ = z.map((zv) => cDiv(cAdd(fs2, zv), cSub(fs2, zv)));
  for (let i = 0; i < degree; i++) zZ.push(new Complex(-1, 0));
  const prodZ = productOf(z, (zv) => cSub(fs2, zv));
  const prodP = productOf(p, (pv) => cSub(fs2, pv));
  return {
    z: zZ,
    p: p.map((pv) => cDiv(cAdd(fs2, pv), cSub(fs2, pv))),
    k: k * cDiv(prodZ, prodP).re,
  };
}

/** Convert ZPK representation to real transfer-function coefficients `{ b, a }`. */
export function zpkToTf(z: readonly Complex[], p: readonly Complex[], k: number): BaFilter {
  return { b: polyFromRoots(z).map((v) => v * k), a: polyFromRoots(p) };
}

/** Normalize transfer function `(b, a)` by dividing by leading `a[0]` after trimming leading zeros. */
function normalizeTf(fn: string, b: readonly number[], a: readonly number[]): BaFilter {
  const bTrim = trimLeadingZeros(b);
  const aTrim = trimLeadingZeros(a);
  if (aTrim.length === 0 || aTrim[0] === 0 || !Number.isFinite(aTrim[0])) {
    throw new RangeError(`${fn}: denominator a must have a finite non-zero leading coefficient`);
  }
  const a0 = aTrim[0];
  return {
    b: bTrim.map((v) => v / a0),
    a: aTrim.map((v) => v / a0),
  };
}

function isZpkObject(
  x: unknown
): x is { z: readonly ComplexRootInput[]; p: readonly ComplexRootInput[]; k: number } {
  return (
    typeof x === 'object' && x !== null && !Array.isArray(x) && 'z' in x && 'p' in x && 'k' in x
  );
}

/**
 * Transform an analog lowpass prototype to a lowpass filter with cutoff frequency `wo`
 * (rad/s), matching `scipy.signal.lp2lp` / MATLAB `lp2lp`.
 *
 * Accepts transfer-function form `lp2lp(b, a, wo?)`, ZPK form `lp2lp(z, p, k, wo?)`,
 * or ZPK object form `lp2lp({ z, p, k }, wo?)`.
 *
 * @param arg1 - Numerator `b`, zeros `z`, or `{ z, p, k }`
 * @param arg2 - Denominator `a`, poles `p`, or cutoff `wo`
 * @param arg3 - Cutoff `wo` (TF form) or gain `k` (ZPK form)
 * @param arg4 - Cutoff `wo` (ZPK 4-arg form)
 * @returns Transformed `{ b, a }` or `{ z, p, k }`
 */
export function lp2lp(b: RealVec, a: RealVec, wo?: number): BaFilter;
export function lp2lp(
  proto: { z: readonly ComplexRootInput[]; p: readonly ComplexRootInput[]; k: number },
  wo?: number
): ZpkFilter;
export function lp2lp(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number,
  wo?: number
): ZpkFilter;
export function lp2lp(
  arg1:
    | RealVec
    | readonly ComplexRootInput[]
    | { z: readonly ComplexRootInput[]; p: readonly ComplexRootInput[]; k: number },
  arg2?: RealVec | readonly ComplexRootInput[] | number,
  arg3?: number,
  arg4?: number
): BaFilter | ZpkFilter {
  if (isZpkObject(arg1)) {
    const wo = arg2 === undefined ? 1 : (arg2 as number);
    return lp2lpZpk(
      arg1.z.map((v) => toComplexRoot(v, 'lp2lp')),
      arg1.p.map((v) => toComplexRoot(v, 'lp2lp')),
      arg1.k,
      wo
    );
  }
  if (
    arg4 !== undefined ||
    (arg3 !== undefined &&
      Array.isArray(arg1) &&
      Array.isArray(arg2) &&
      (arg1.some((v) => typeof v !== 'number') || arg2.some((v) => typeof v !== 'number')))
  ) {
    const z = (arg1 as readonly ComplexRootInput[]).map((v) => toComplexRoot(v, 'lp2lp'));
    const p = (arg2 as readonly ComplexRootInput[]).map((v) => toComplexRoot(v, 'lp2lp'));
    return lp2lpZpk(z, p, arg3 as number, arg4 ?? 1);
  }
  const b = numberVector('lp2lp', arg1 as RealVec);
  const a = numberVector('lp2lp', arg2 as RealVec);
  const wo = arg3 === undefined ? 1 : arg3;
  if (!(wo > 0) || !Number.isFinite(wo)) {
    throw new RangeError(`lp2lp: cutoff frequency wo must be positive and finite (got ${wo})`);
  }
  const norm = normalizeTf('lp2lp', b, a);
  const d = norm.a.length - norm.b.length;
  if (d < 0) throw new RangeError('lp2lp: improper transfer function (deg(b) > deg(a))');
  const bOut = norm.b.map((v, i) => v * Math.pow(wo, d + i));
  const aOut = norm.a.map((v, j) => v * Math.pow(wo, j));
  return normalizeTf('lp2lp', bOut, aOut);
}

/**
 * Transform an analog lowpass prototype to a highpass filter with cutoff frequency `wo`
 * (rad/s), matching `scipy.signal.lp2hp` / MATLAB `lp2hp`.
 *
 * Accepts transfer-function form `lp2hp(b, a, wo?)`, ZPK form `lp2hp(z, p, k, wo?)`,
 * or ZPK object form `lp2hp({ z, p, k }, wo?)`.
 *
 * @param arg1 - Numerator `b`, zeros `z`, or `{ z, p, k }`
 * @param arg2 - Denominator `a`, poles `p`, or cutoff `wo`
 * @param arg3 - Cutoff `wo` (TF form) or gain `k` (ZPK form)
 * @param arg4 - Cutoff `wo` (ZPK 4-arg form)
 * @returns Transformed `{ b, a }` or `{ z, p, k }`
 */
export function lp2hp(b: RealVec, a: RealVec, wo?: number): BaFilter;
export function lp2hp(
  proto: { z: readonly ComplexRootInput[]; p: readonly ComplexRootInput[]; k: number },
  wo?: number
): ZpkFilter;
export function lp2hp(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number,
  wo?: number
): ZpkFilter;
export function lp2hp(
  arg1:
    | RealVec
    | readonly ComplexRootInput[]
    | { z: readonly ComplexRootInput[]; p: readonly ComplexRootInput[]; k: number },
  arg2?: RealVec | readonly ComplexRootInput[] | number,
  arg3?: number,
  arg4?: number
): BaFilter | ZpkFilter {
  if (isZpkObject(arg1)) {
    const wo = arg2 === undefined ? 1 : (arg2 as number);
    return lp2hpZpk(
      arg1.z.map((v) => toComplexRoot(v, 'lp2hp')),
      arg1.p.map((v) => toComplexRoot(v, 'lp2hp')),
      arg1.k,
      wo
    );
  }
  if (
    arg4 !== undefined ||
    (arg3 !== undefined &&
      Array.isArray(arg1) &&
      Array.isArray(arg2) &&
      (arg1.some((v) => typeof v !== 'number') || arg2.some((v) => typeof v !== 'number')))
  ) {
    const z = (arg1 as readonly ComplexRootInput[]).map((v) => toComplexRoot(v, 'lp2hp'));
    const p = (arg2 as readonly ComplexRootInput[]).map((v) => toComplexRoot(v, 'lp2hp'));
    return lp2hpZpk(z, p, arg3 as number, arg4 ?? 1);
  }
  const b = numberVector('lp2hp', arg1 as RealVec);
  const a = numberVector('lp2hp', arg2 as RealVec);
  const wo = arg3 === undefined ? 1 : arg3;
  if (!(wo > 0) || !Number.isFinite(wo)) {
    throw new RangeError(`lp2hp: cutoff frequency wo must be positive and finite (got ${wo})`);
  }
  const norm = normalizeTf('lp2hp', b, a);
  const d = norm.a.length - norm.b.length;
  if (d < 0) throw new RangeError('lp2hp: improper transfer function (deg(b) > deg(a))');
  const D = norm.a.length - 1;
  const N = norm.b.length - 1;
  // s -> wo / s: reverse powers and multiply by s^D.
  const bOut = new Array<number>(D + 1).fill(0);
  for (let i = 0; i <= N; i++) {
    // Original term b[i] * s^(N - i) -> b[i] * wo^(N - i) * s^(D - (N - i)) = b[i] * wo^(N - i) * s^(d + i)
    // Index in descending length-(D+1) array for s^p is D - p = D - (d + i) = N - i.
    bOut[N - i] = norm.b[i] * Math.pow(wo, N - i);
  }
  const aOut = new Array<number>(D + 1).fill(0);
  for (let j = 0; j <= D; j++) {
    aOut[D - j] = norm.a[j] * Math.pow(wo, D - j);
  }
  return normalizeTf('lp2hp', bOut, aOut);
}

/**
 * Transform an analog lowpass prototype to a bandpass filter with center frequency `wo`
 * and bandwidth `bw` (rad/s), matching `scipy.signal.lp2bp` / MATLAB `lp2bp`.
 *
 * Accepts transfer-function form `lp2bp(b, a, wo?, bw?)`, ZPK form `lp2bp(z, p, k, wo?, bw?)`,
 * or ZPK object form `lp2bp({ z, p, k }, wo?, bw?)`.
 *
 * @param arg1 - Numerator `b`, zeros `z`, or `{ z, p, k }`
 * @param arg2 - Denominator `a`, poles `p`, or center frequency `wo`
 * @param arg3 - Center frequency `wo` (TF), gain `k` (ZPK), or bandwidth `bw` (ZPK object)
 * @param arg4 - Bandwidth `bw` (TF) or center frequency `wo` (ZPK)
 * @param arg5 - Bandwidth `bw` (ZPK 5-arg form)
 * @returns Transformed `{ b, a }` or `{ z, p, k }`
 */
export function lp2bp(b: RealVec, a: RealVec, wo?: number, bw?: number): BaFilter;
export function lp2bp(
  proto: { z: readonly ComplexRootInput[]; p: readonly ComplexRootInput[]; k: number },
  wo?: number,
  bw?: number
): ZpkFilter;
export function lp2bp(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number,
  wo?: number,
  bw?: number
): ZpkFilter;
export function lp2bp(
  arg1:
    | RealVec
    | readonly ComplexRootInput[]
    | { z: readonly ComplexRootInput[]; p: readonly ComplexRootInput[]; k: number },
  arg2?: RealVec | readonly ComplexRootInput[] | number,
  arg3?: number,
  arg4?: number,
  arg5?: number
): BaFilter | ZpkFilter {
  if (isZpkObject(arg1)) {
    const wo = arg2 === undefined ? 1 : (arg2 as number);
    const bw = arg3 === undefined ? 1 : arg3;
    return lp2bpZpk(
      arg1.z.map((v) => toComplexRoot(v, 'lp2bp')),
      arg1.p.map((v) => toComplexRoot(v, 'lp2bp')),
      arg1.k,
      wo,
      bw
    );
  }
  if (
    arg5 !== undefined ||
    (arg4 !== undefined &&
      Array.isArray(arg1) &&
      Array.isArray(arg2) &&
      (arg1.some((v) => typeof v !== 'number') || arg2.some((v) => typeof v !== 'number')))
  ) {
    const z = (arg1 as readonly ComplexRootInput[]).map((v) => toComplexRoot(v, 'lp2bp'));
    const p = (arg2 as readonly ComplexRootInput[]).map((v) => toComplexRoot(v, 'lp2bp'));
    return lp2bpZpk(z, p, arg3 as number, arg4 ?? 1, arg5 ?? 1);
  }
  const b = numberVector('lp2bp', arg1 as RealVec);
  const a = numberVector('lp2bp', arg2 as RealVec);
  const wo = arg3 === undefined ? 1 : arg3;
  const bw = arg4 === undefined ? 1 : arg4;
  if (!(wo > 0) || !Number.isFinite(wo)) {
    throw new RangeError(`lp2bp: center frequency wo must be positive and finite (got ${wo})`);
  }
  if (!(bw > 0) || !Number.isFinite(bw)) {
    throw new RangeError(`lp2bp: bandwidth bw must be positive and finite (got ${bw})`);
  }
  const norm = normalizeTf('lp2bp', b, a);
  const D = norm.a.length - 1;
  const N = norm.b.length - 1;
  if (N > D) throw new RangeError('lp2bp: improper transfer function (deg(b) > deg(a))');

  // Substitute s = (s^2 + wo^2) / (bw * s) in ascending-power polynomial arithmetic.
  const quad = [wo * wo, 0, 1]; // s^2 + wo^2
  const lin = [0, bw]; // bw * s
  let numAsc: number[] = [0];
  for (let i = 0; i <= N; i++) {
    const power = N - i;
    const term = realPolyMul(polyPowAsc(quad, power), polyPowAsc(lin, D - power)).map(
      (v) => v * norm.b[i]
    );
    numAsc = polyAddAsc(numAsc, term);
  }
  let denAsc: number[] = [0];
  for (let j = 0; j <= D; j++) {
    const power = D - j;
    const term = realPolyMul(polyPowAsc(quad, power), polyPowAsc(lin, D - power)).map(
      (v) => v * norm.a[j]
    );
    denAsc = polyAddAsc(denAsc, term);
  }
  return normalizeTf('lp2bp', numAsc.slice().reverse(), denAsc.slice().reverse());
}

/**
 * Transform an analog lowpass prototype to a bandstop filter with center frequency `wo`
 * and bandwidth `bw` (rad/s), matching `scipy.signal.lp2bs` / MATLAB `lp2bs`.
 *
 * Accepts transfer-function form `lp2bs(b, a, wo?, bw?)`, ZPK form `lp2bs(z, p, k, wo?, bw?)`,
 * or ZPK object form `lp2bs({ z, p, k }, wo?, bw?)`.
 *
 * @param arg1 - Numerator `b`, zeros `z`, or `{ z, p, k }`
 * @param arg2 - Denominator `a`, poles `p`, or center frequency `wo`
 * @param arg3 - Center frequency `wo` (TF), gain `k` (ZPK), or bandwidth `bw` (ZPK object)
 * @param arg4 - Bandwidth `bw` (TF) or center frequency `wo` (ZPK)
 * @param arg5 - Bandwidth `bw` (ZPK 5-arg form)
 * @returns Transformed `{ b, a }` or `{ z, p, k }`
 */
export function lp2bs(b: RealVec, a: RealVec, wo?: number, bw?: number): BaFilter;
export function lp2bs(
  proto: { z: readonly ComplexRootInput[]; p: readonly ComplexRootInput[]; k: number },
  wo?: number,
  bw?: number
): ZpkFilter;
export function lp2bs(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number,
  wo?: number,
  bw?: number
): ZpkFilter;
export function lp2bs(
  arg1:
    | RealVec
    | readonly ComplexRootInput[]
    | { z: readonly ComplexRootInput[]; p: readonly ComplexRootInput[]; k: number },
  arg2?: RealVec | readonly ComplexRootInput[] | number,
  arg3?: number,
  arg4?: number,
  arg5?: number
): BaFilter | ZpkFilter {
  if (isZpkObject(arg1)) {
    const wo = arg2 === undefined ? 1 : (arg2 as number);
    const bw = arg3 === undefined ? 1 : arg3;
    return lp2bsZpk(
      arg1.z.map((v) => toComplexRoot(v, 'lp2bs')),
      arg1.p.map((v) => toComplexRoot(v, 'lp2bs')),
      arg1.k,
      wo,
      bw
    );
  }
  if (
    arg5 !== undefined ||
    (arg4 !== undefined &&
      Array.isArray(arg1) &&
      Array.isArray(arg2) &&
      (arg1.some((v) => typeof v !== 'number') || arg2.some((v) => typeof v !== 'number')))
  ) {
    const z = (arg1 as readonly ComplexRootInput[]).map((v) => toComplexRoot(v, 'lp2bs'));
    const p = (arg2 as readonly ComplexRootInput[]).map((v) => toComplexRoot(v, 'lp2bs'));
    return lp2bsZpk(z, p, arg3 as number, arg4 ?? 1, arg5 ?? 1);
  }
  const b = numberVector('lp2bs', arg1 as RealVec);
  const a = numberVector('lp2bs', arg2 as RealVec);
  const wo = arg3 === undefined ? 1 : arg3;
  const bw = arg4 === undefined ? 1 : arg4;
  if (!(wo > 0) || !Number.isFinite(wo)) {
    throw new RangeError(`lp2bs: center frequency wo must be positive and finite (got ${wo})`);
  }
  if (!(bw > 0) || !Number.isFinite(bw)) {
    throw new RangeError(`lp2bs: bandwidth bw must be positive and finite (got ${bw})`);
  }
  const norm = normalizeTf('lp2bs', b, a);
  const D = norm.a.length - 1;
  const N = norm.b.length - 1;
  if (N > D) throw new RangeError('lp2bs: improper transfer function (deg(b) > deg(a))');

  // Substitute s = (bw * s) / (s^2 + wo^2) in ascending-power polynomial arithmetic.
  const quad = [wo * wo, 0, 1]; // s^2 + wo^2
  const lin = [0, bw]; // bw * s
  let numAsc: number[] = [0];
  for (let i = 0; i <= N; i++) {
    const power = N - i;
    const term = realPolyMul(polyPowAsc(lin, power), polyPowAsc(quad, D - power)).map(
      (v) => v * norm.b[i]
    );
    numAsc = polyAddAsc(numAsc, term);
  }
  let denAsc: number[] = [0];
  for (let j = 0; j <= D; j++) {
    const power = D - j;
    const term = realPolyMul(polyPowAsc(lin, power), polyPowAsc(quad, D - power)).map(
      (v) => v * norm.a[j]
    );
    denAsc = polyAddAsc(denAsc, term);
  }
  return normalizeTf('lp2bs', numAsc.slice().reverse(), denAsc.slice().reverse());
}

// ---------------------------------------------------------------------------
// SciPy-matched ZPK -> SOS pairing (used by zpk2sos, tf2sos, and IIR output='sos')
// ---------------------------------------------------------------------------

/** Convert 1 or 2 conjugate-symmetric roots into a monic `[1, c1, c2]` quadratic (padded with 0 if linear). */
function quadraticFromRoots(roots: readonly Complex[]): [number, number, number] {
  const poly = polyFromRoots(roots);
  return poly.length === 2 ? [poly[0], poly[1], 0] : [poly[0], poly[1], poly[2]];
}

/** Pick index in `arr` closest to `target`; prefer real or complex according to `preferReal`. */
function nearestIdx(arr: readonly Complex[], target: Complex, preferReal?: boolean): number {
  let best = -1;
  let bestDist = Infinity;
  for (let i = 0; i < arr.length; i++) {
    if (preferReal === true && arr[i].im !== 0) continue;
    if (preferReal === false && arr[i].im === 0) continue;
    const d = Math.hypot(arr[i].re - target.re, arr[i].im - target.im);
    if (d < bestDist) {
      bestDist = d;
      best = i;
    }
  }
  return best;
}

/**
 * Group conjugate-symmetric zeros, poles, and gain into cascaded second-order
 * sections `[[b0, b1, b2, 1, a1, a2], ...]` using SciPy's nearest pole-zero
 * pairing (ordering sections from poles farthest from the unit circle to
 * poles closest to the unit circle).
 *
 * @param zIn - Zeros
 * @param pIn - Poles
 * @param k - Gain
 * @param analog - When `true`, pair relative to the imaginary axis instead of the unit circle
 * @returns Matrix of `nSections x 6` SOS rows
 */
export function zpk2sosNearest(
  zIn: readonly ComplexRootInput[],
  pIn: readonly ComplexRootInput[],
  k: number,
  analog = false
): number[][] {
  if (zIn.length > pIn.length) {
    throw new RangeError('zpk2sos: more zeros than poles (improper transfer function)');
  }
  if (pIn.length === 0) return [];

  const zRaw = zIn.map((v) => toComplexRoot(v, 'zpk2sos'));
  const pRaw = pIn.map((v) => toComplexRoot(v, 'zpk2sos'));
  while (zRaw.length < pRaw.length) zRaw.push(new Complex(0, 0));

  // Verify conjugate symmetry and separate into single-representative complex (im > 0) + reals.
  const zPaired = cplxpair(zRaw, 1e-6);
  const pPaired = cplxpair(pRaw, 1e-6);

  // Build pool of poles and zeros (each complex conjugate pair represented once with im > 0).
  const pPool: Complex[] = [];
  for (let i = 0; i < pPaired.length; i++) {
    if (pPaired[i].im < 0) {
      // Negative imag is followed by its positive conjugate; keep positive rep.
      pPool.push(pPaired[i + 1]);
      i++;
    } else {
      pPool.push(pPaired[i]);
    }
  }
  const zPool: Complex[] = [];
  for (let i = 0; i < zPaired.length; i++) {
    if (zPaired[i].im < 0) {
      zPool.push(zPaired[i + 1]);
      i++;
    } else {
      zPool.push(zPaired[i]);
    }
  }

  const nSections = Math.ceil(pPaired.length / 2);
  const sos: number[][] = new Array<number[]>(nSections);

  const countRoots = (pool: readonly Complex[]): number =>
    pool.reduce((s, r) => s + (r.im !== 0 ? 2 : 1), 0);

  // Distance to stability boundary: |1 - |p|| for digital, |Re(p)| for analog.
  const boundaryDist = (p: Complex): number =>
    analog ? Math.abs(p.re) : Math.abs(1 - Math.hypot(p.re, p.im));

  // Fill sections from last (closest to unit circle / jw axis) down to first.
  for (let si = nSections - 1; si >= 0; si--) {
    // Select worst (closest to boundary) pole in pPool.
    let p1Idx = 0;
    let bestD = Infinity;
    for (let i = 0; i < pPool.length; i++) {
      const d = boundaryDist(pPool[i]);
      if (d < bestD - 1e-14 || (Math.abs(d - bestD) <= 1e-14 && pPool[i].im > pPool[p1Idx].im)) {
        bestD = d;
        p1Idx = i;
      }
    }
    const p1 = pPool.splice(p1Idx, 1)[0];

    let sectionPoles: Complex[];
    let sectionZeros: Complex[];

    if (p1.im !== 0) {
      // Complex conjugate pole pair.
      sectionPoles = [p1, new Complex(p1.re, -p1.im)];
      const nRealZeros = zPool.filter((z) => z.im === 0).length;
      const nComplexZeros = zPool.length - nRealZeros;

      if (nComplexZeros > 0 && (nRealZeros < 2 || nearestIdx(zPool, p1) !== -1)) {
        // Choose closest zero overall; if real and at least 2 real zeros exist, take two real zeros.
        const closest = nearestIdx(zPool, p1);
        if (zPool[closest].im !== 0) {
          const z1 = zPool.splice(closest, 1)[0];
          sectionZeros = [z1, new Complex(z1.re, -z1.im)];
        } else if (nRealZeros >= 2) {
          const z1 = zPool.splice(closest, 1)[0];
          const z2Idx = nearestIdx(zPool, p1, true);
          const z2 = zPool.splice(z2Idx, 1)[0];
          sectionZeros = [z1, z2];
        } else {
          const zcIdx = nearestIdx(zPool, p1, false);
          const z1 = zPool.splice(zcIdx, 1)[0];
          sectionZeros = [z1, new Complex(z1.re, -z1.im)];
        }
      } else if (nRealZeros >= 2) {
        const z1Idx = nearestIdx(zPool, p1, true);
        const z1 = zPool.splice(z1Idx, 1)[0];
        const z2Idx = nearestIdx(zPool, p1, true);
        const z2 = zPool.splice(z2Idx, 1)[0];
        sectionZeros = [z1, z2];
      } else {
        const zcIdx = nearestIdx(zPool, p1, false);
        const z1 = zPool.splice(zcIdx, 1)[0];
        sectionZeros = [z1, new Complex(z1.re, -z1.im)];
      }
    } else {
      // Real pole p1.
      const remainingTotal = countRoots(pPool) + 1; // including p1
      const isOddSection = remainingTotal % 2 === 1;
      if (isOddSection) {
        // First-order section: pair p1 with closest real zero.
        sectionPoles = [p1];
        const z1Idx = nearestIdx(zPool, p1, true);
        const z1 = zPool.splice(z1Idx, 1)[0];
        sectionZeros = [z1];
      } else {
        // Pair p1 with another real pole (closest to unit circle among remaining real poles).
        let p2Idx = -1;
        let bestD2 = Infinity;
        for (let i = 0; i < pPool.length; i++) {
          if (pPool[i].im !== 0) continue;
          const d = boundaryDist(pPool[i]);
          if (d < bestD2) {
            bestD2 = d;
            p2Idx = i;
          }
        }
        const p2 = pPool.splice(p2Idx, 1)[0];
        sectionPoles = [p1, p2];
        const nRealZeros = zPool.filter((z) => z.im === 0).length;
        const nComplexZeros = zPool.length - nRealZeros;
        if (nRealZeros >= 2 && (nComplexZeros === 0 || nearestIdx(zPool, p1) !== -1)) {
          const z1Idx = nearestIdx(zPool, p1);
          if (zPool[z1Idx].im === 0 && nRealZeros >= 2) {
            const z1 = zPool.splice(z1Idx, 1)[0];
            const z2Idx = nearestIdx(zPool, p2, true);
            const z2 = zPool.splice(z2Idx, 1)[0];
            sectionZeros = [z1, z2];
          } else if (zPool[z1Idx].im !== 0) {
            const z1 = zPool.splice(z1Idx, 1)[0];
            sectionZeros = [z1, new Complex(z1.re, -z1.im)];
          } else {
            const zcIdx = nearestIdx(zPool, p1, false);
            const z1 = zPool.splice(zcIdx, 1)[0];
            sectionZeros = [z1, new Complex(z1.re, -z1.im)];
          }
        } else if (nComplexZeros > 0) {
          const zcIdx = nearestIdx(zPool, p1, false);
          const z1 = zPool.splice(zcIdx, 1)[0];
          sectionZeros = [z1, new Complex(z1.re, -z1.im)];
        } else {
          const z1Idx = nearestIdx(zPool, p1, true);
          const z1 = zPool.splice(z1Idx, 1)[0];
          const z2Idx = nearestIdx(zPool, p2, true);
          const z2 = zPool.splice(z2Idx, 1)[0];
          sectionZeros = [z1, z2];
        }
      }
    }

    const [b0, b1, b2] = quadraticFromRoots(sectionZeros);
    const [a0, a1, a2] = quadraticFromRoots(sectionPoles);
    sos[si] = [b0, b1, b2, a0, a1, a2];
  }

  // Fold overall gain into the first section's numerator.
  sos[0][0] *= k;
  sos[0][1] *= k;
  sos[0][2] *= k;
  return sos;
}

// ---------------------------------------------------------------------------
// Unified IIR filter options parser & analog/digital pipeline
// ---------------------------------------------------------------------------

/**
 * Canonicalize a filter band type name. Accepts SciPy and MATLAB aliases
 * (`low`, `lowpass`, `high`, `highpass`, `band`, `bandpass`, `stop`, `bandstop`,
 * `bands`) and throws `TypeError` for unknown strings.
 */
export function normalizeBtype(btype: FilterBtype | string): FilterBtype {
  if (typeof btype !== 'string') {
    throw new TypeError(`filter design: btype must be a string (got ${typeof btype})`);
  }
  const key = btype.toLowerCase().replace(/[\s_-]+/g, '');
  const aliases: Record<string, FilterBtype> = {
    low: 'low',
    lowpass: 'low',
    high: 'high',
    highpass: 'high',
    bandpass: 'bandpass',
    band: 'bandpass',
    bandstop: 'bandstop',
    stop: 'bandstop',
    bands: 'bandstop',
  };
  const canonical = aliases[key];
  if (canonical === undefined) {
    throw new TypeError(
      `filter design: unknown btype ${JSON.stringify(btype)}; expected 'low', 'high', 'bandpass' or 'bandstop'`
    );
  }
  return canonical;
}

/** Parsed IIR design options after resolving positional and object arguments. */
export interface ResolvedIirOptions {
  btype: FilterBtype;
  analog: boolean;
  output: FilterOutput;
  fs?: number;
}

/**
 * Parse `(btypeOrOpts?, optsOrDomain?)` arguments shared by `butter`, `cheby1`,
 * `cheby2`, `ellip`, `bessel`, and `besself`.
 *
 * Supports:
 * - `(N, Wn)` -> digital lowpass (or bandpass if `defaultBandForPair` and `Wn` is pair)
 * - `(N, Wn, 'high')`
 * - `(N, Wn, 's')` (MATLAB analog flag)
 * - `(N, Wn, 'high', 's')` (MATLAB analog flag after btype)
 * - `(N, Wn, 'high', { analog, output, fs })`
 * - `(N, Wn, { btype, analog, output, fs })`
 */
export function parseIirDesignArgs(
  fn: string,
  btypeOrOpts?: FilterBtype | string | IirDesignOptions,
  optsOrDomain?: IirDesignOptions | 's' | 'z',
  defaults: { analog?: boolean; btype?: FilterBtype } = {}
): ResolvedIirOptions {
  let btypeRaw: string | undefined = defaults.btype;
  let analog = defaults.analog ?? false;
  let output: FilterOutput = 'ba';
  let fs: number | undefined;

  if (typeof btypeOrOpts === 'string') {
    if (btypeOrOpts === 's') {
      analog = true;
    } else if (btypeOrOpts === 'z') {
      analog = false;
    } else {
      btypeRaw = btypeOrOpts;
    }
  } else if (typeof btypeOrOpts === 'object' && btypeOrOpts !== null) {
    if (btypeOrOpts.btype !== undefined) btypeRaw = btypeOrOpts.btype;
    if (btypeOrOpts.analog !== undefined) analog = btypeOrOpts.analog;
    if (btypeOrOpts.output !== undefined) output = btypeOrOpts.output;
    if (btypeOrOpts.fs !== undefined) fs = btypeOrOpts.fs;
  } else if (btypeOrOpts !== undefined) {
    throw new TypeError(
      `${fn}: expected btype string or options object (got ${typeof btypeOrOpts})`
    );
  }

  if (typeof optsOrDomain === 'string') {
    if (optsOrDomain === 's') analog = true;
    else if (optsOrDomain === 'z') analog = false;
    else {
      throw new TypeError(
        `${fn}: expected options object or 's'/'z' domain flag (got ${JSON.stringify(optsOrDomain)})`
      );
    }
  } else if (typeof optsOrDomain === 'object' && optsOrDomain !== null) {
    if (optsOrDomain.btype !== undefined) btypeRaw = optsOrDomain.btype;
    if (optsOrDomain.analog !== undefined) analog = optsOrDomain.analog;
    if (optsOrDomain.output !== undefined) output = optsOrDomain.output;
    if (optsOrDomain.fs !== undefined) fs = optsOrDomain.fs;
  } else if (optsOrDomain !== undefined) {
    throw new TypeError(`${fn}: expected options object (got ${typeof optsOrDomain})`);
  }

  if (output !== 'ba' && output !== 'zpk' && output !== 'sos') {
    throw new TypeError(
      `${fn}: output must be 'ba', 'zpk', or 'sos' (got ${JSON.stringify(output)})`
    );
  }
  if (analog && fs !== undefined) {
    throw new RangeError(`${fn}: fs cannot be specified for an analog filter`);
  }
  if (fs !== undefined && (typeof fs !== 'number' || !Number.isFinite(fs) || !(fs > 0))) {
    throw new RangeError(`${fn}: fs must be a positive finite number (got ${fs})`);
  }

  const btype = normalizeBtype(btypeRaw ?? 'low');
  return { btype, analog, output, fs };
}

/** Validate `Wn` for digital (`0 < Wn < 1` after `fs` scaling) or analog (`Wn > 0`). */
export function validateIirWn(
  fn: string,
  Wn: number | readonly number[],
  btype: FilterBtype,
  analog: boolean,
  fs?: number
): number[] {
  const needsPair = btype === 'bandpass' || btype === 'bandstop';
  let arr: number[];
  if (typeof Wn === 'number') {
    arr = [Wn];
  } else if (Array.isArray(Wn) || (ArrayBuffer.isView(Wn) && !(Wn instanceof DataView))) {
    arr = Array.from(Wn as ArrayLike<number>, (v) => {
      if (typeof v !== 'number') {
        throw new TypeError(`${fn}: Wn entries must be numbers (got ${typeof v})`);
      }
      return v;
    });
  } else {
    throw new TypeError(`${fn}: Wn must be a number or numeric array (got ${typeof Wn})`);
  }

  if (needsPair && arr.length !== 2) {
    throw new RangeError(`${btype} filter design requires Wn = [low, high]`);
  }
  if (!needsPair && arr.length !== 1) {
    throw new RangeError(`${btype} filter design requires a scalar Wn`);
  }

  const scaled = !analog && fs !== undefined ? arr.map((w) => (2 * w) / fs) : arr;
  for (const w of scaled) {
    if (!Number.isFinite(w)) {
      throw new RangeError(`${fn}: Wn must be finite (got ${w})`);
    }
    if (analog) {
      if (!(w > 0)) throw new RangeError(`${fn}: analog Wn must be strictly positive (got ${w})`);
    } else {
      if (!(w > 0 && w < 1)) {
        throw new RangeError('Wn must satisfy 0 < Wn < 1 (normalized to Nyquist)');
      }
    }
  }
  if (needsPair && !(scaled[0] < scaled[1])) {
    throw new RangeError('Wn[0] must be less than Wn[1]');
  }
  return scaled;
}

/**
 * Shared analog-prototype -> band-transform -> (optional bilinear) -> output
 * pipeline for `butter`, `cheby1`, `cheby2`, `ellip`, `bessel`, and `iirfilter`.
 *
 * Matches `scipy.signal.iirfilter`'s exact pipeline (`fs = 2` pre-warping).
 */
export function designFromAnalogProto(
  fn: string,
  proto: AnalogProto,
  Wn: number | readonly number[],
  resolved: ResolvedIirOptions
): IirDesignResult {
  const { btype, analog, output, fs } = resolved;
  const WnArr = validateIirWn(fn, Wn, btype, analog, fs);
  const internalFs = 2;
  const warped = analog
    ? WnArr
    : WnArr.map((w) => 2 * internalFs * Math.tan((Math.PI * w) / internalFs));

  let { z, p, k } = proto;
  if (btype === 'low') {
    ({ z, p, k } = lp2lpZpk(z, p, k, warped[0]));
  } else if (btype === 'high') {
    ({ z, p, k } = lp2hpZpk(z, p, k, warped[0]));
  } else {
    const bw = warped[1] - warped[0];
    const wo = Math.sqrt(warped[0] * warped[1]);
    ({ z, p, k } = btype === 'bandpass' ? lp2bpZpk(z, p, k, wo, bw) : lp2bsZpk(z, p, k, wo, bw));
  }

  if (!analog) {
    // A bandstop design maps a prototype zero at the origin to infinity, which bilinearZpk rejects.
    ({ z, p, k } = bilinearRoots(z, p, k, 2 * internalFs));
  }

  if (output === 'zpk') return { z, p, k };
  if (output === 'sos') {
    if (analog) {
      throw new RangeError(`${fn}: output='sos' is only supported for digital filters`);
    }
    return zpk2sosNearest(z, p, k, false);
  }
  return zpkToTf(z, p, k);
}

/** Validate positive integer filter order for IIR design functions. */
export function validateIirOrder(fn: string, N: number, maxOrder = 1000): void {
  if (typeof N !== 'number') {
    throw new TypeError(`${fn}: order N must be a positive integer (got ${typeof N})`);
  }
  if (!Number.isInteger(N) || N < 1) {
    throw new RangeError(`${fn}: order N must be a positive integer`);
  }
  assertLoopOrder(fn, 'N', N, maxOrder);
}
