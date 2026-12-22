/**
 * Mathcad IIR analog prototype and band-mapping filter design API
 * (`#1697` / SIG-2-p2 — 5 rows):
 *
 * - `cheby`: Chebyshev Type-I analog lowpass prototype (`mathcad:cheby`)
 * - `iirlow`: Digital lowpass IIR designer (`mathcad:iirlow`)
 * - `iirhigh`: Digital highpass IIR designer (`mathcad:iirhigh`)
 * - `iirpass`: Digital bandpass IIR designer (`mathcad:iirpass`)
 * - `iirstop`: Digital bandstop IIR designer (`mathcad:iirstop`)
 *
 * Uses the exact ZPK analog-to-digital bilinear pipeline (`lp2*_zpk` +
 * `bilinear_zpk`), matching `scipy.signal.butter` / `cheby1` / `cheby2` /
 * `ellip` across all four band types.
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { zpk2sos } from './iir-design.js';
import {
  bilinear_zpk,
  lp2bp_zpk,
  lp2bs_zpk,
  lp2hp_zpk,
  lp2lp_zpk,
  type P2RootInput,
  type P2ZpkResult,
} from './p2-zpk-transforms.js';

/** Filter family identifier accepted by {@link iirlow}, {@link iirhigh}, {@link iirpass}, and {@link iirstop}. */
export type MathcadIirFamily =
  'butter' | 'b' | 'cheby1' | 'cheby' | 'c1' | 'cheby2' | 'c2' | 'ellip' | 'e';

/** Custom analog prototype input accepted directly by Mathcad IIR band mappers. */
export interface AnalogPrototypeInput {
  readonly z: readonly P2RootInput[];
  readonly p: readonly P2RootInput[];
  readonly k: number;
}

/** Return object of {@link cheby}: both ZPK and polynomial `(b, a)` analog prototype. */
export interface ChebyAnalogPrototype extends P2ZpkResult {
  /** Analog numerator coefficients (highest power of `s` first). */
  b: number[];
  /** Analog denominator coefficients (highest power of `s` first). */
  a: number[];
}

/** Options for {@link iirlow}, {@link iirhigh}, {@link iirpass}, and {@link iirstop}. */
export interface MathcadIirOptions {
  /** Passband ripple in dB for Chebyshev-I / elliptic prototypes (default `1.0`). */
  rp?: number;
  /** Stopband attenuation in dB for Chebyshev-II / elliptic prototypes (default `40.0`). */
  rs?: number;
  /** Sampling frequency (default `2.0`, so cutoffs are normalized in `(0, 1)` where `1` = Nyquist). */
  fs?: number;
  /** Return format: `'ba'` (default), `'zpk'`, or `'sos'`. */
  output?: 'ba' | 'zpk' | 'sos';
}

/** Digital filter output returned by {@link iirlow}, {@link iirhigh}, {@link iirpass}, and {@link iirstop}. */
export type MathcadIirResult = { b: number[]; a: number[] } | P2ZpkResult | number[][];

// ---------------------------------------------------------------------------
// Internal Complex & Elliptic Helpers (exact Landen AGM, 0 casts)
// ---------------------------------------------------------------------------

function cMulIir(a: Complex, b: Complex): Complex {
  return new Complex(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
}

function cDivIir(a: Complex, b: Complex): Complex {
  const d = b.re * b.re + b.im * b.im;
  return new Complex((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
}

function realPolyFromZpk(roots: readonly Complex[], gain: number): number[] {
  let poly: Complex[] = [new Complex(1, 0)];
  for (let i = 0; i < roots.length; i++) {
    const r = roots[i];
    const next = Array.from({ length: poly.length + 1 }, () => new Complex(0, 0));
    for (let j = 0; j < poly.length; j++) {
      next[j] = new Complex(next[j].re + poly[j].re, next[j].im + poly[j].im);
      const prod = cMulIir(poly[j], r);
      next[j + 1] = new Complex(next[j + 1].re - prod.re, next[j + 1].im - prod.im);
    }
    poly = next;
  }
  return poly.map((c) => c.re * gain);
}

function ellipK(m: number): number {
  let a = 1;
  let b = Math.sqrt(1 - m);
  for (let i = 0; i < 60; i++) {
    const na = 0.5 * (a + b);
    const nb = Math.sqrt(a * b);
    if (Math.abs(na - nb) <= 1e-15 * na) {
      a = na;
      break;
    }
    a = na;
    b = nb;
  }
  return Math.PI / (2 * a);
}

function ellipJ(u: number, m: number): { sn: number; cn: number; dn: number } {
  if (m < 1e-15) {
    return { sn: Math.sin(u), cn: Math.cos(u), dn: 1 };
  }
  if (1 - m < 1e-15) {
    const t = Math.tanh(u);
    const s = 1 / Math.cosh(u);
    return { sn: t, cn: s, dn: s };
  }
  const a: number[] = [1];
  const b: number[] = [Math.sqrt(1 - m)];
  const c: number[] = [Math.sqrt(m)];
  let n = 0;
  while (Math.abs(c[n]) > 1e-15 && n < 30) {
    const an = a[n];
    const bn = b[n];
    a.push(0.5 * (an + bn));
    b.push(Math.sqrt(an * bn));
    c.push(0.5 * (an - bn));
    n++;
  }
  let phi = 2 ** n * a[n] * u;
  for (let k = n; k >= 1; k--) {
    phi = 0.5 * (phi + Math.asin((c[k] / a[k]) * Math.sin(phi)));
  }
  const sn = Math.sin(phi);
  const cn = Math.cos(phi);
  const dn = Math.sqrt(Math.max(0, 1 - m * sn * sn));
  return { sn, cn, dn };
}

function ellipDeg(N: number, m1: number): number {
  const k1 = ellipK(m1);
  const k1p = ellipK(1 - m1);
  const q1 = Math.exp((-Math.PI * k1p) / k1);
  const q = q1 ** (1 / N);
  let num = 0;
  let den = 1;
  for (let i = 0; i <= 7; i++) {
    num += q ** (i * (i + 1));
    if (i >= 1) den += 2 * q ** (i * i);
  }
  const k = 2 * q ** 0.25 * (num / den);
  const kSq = k * k;
  return Math.min(1 - 1e-15, Math.max(1e-15, kSq * kSq));
}

function arcJacSc1(w: number, m: number): number {
  // Inverse Jacobi sc(u, m) = w via Landen descent (matching SciPy _arc_jac_sc1)
  const k = Math.sqrt(m);
  const kp = Math.sqrt(1 - m);
  // Solve sn(u, 1-m) / cn(u, 1-m) = w using Newton on ellipJ(u, 1-m)
  const mComp = 1 - m;
  let u = Math.atan(w);
  for (let iter = 0; iter < 30; iter++) {
    const { sn, cn, dn } = ellipJ(u, mComp);
    const sc = sn / cn;
    const f = sc - w;
    if (Math.abs(f) < 1e-14 * (1 + Math.abs(w))) break;
    const dsc = dn / (cn * cn);
    u -= f / dsc;
  }
  void k;
  void kp;
  return u;
}

function buildButterProto(N: number): P2ZpkResult {
  const p: Complex[] = [];
  for (let i = 0; i < N; i++) {
    const m = -N + 1 + 2 * i;
    const theta = (Math.PI * m) / (2 * N);
    p.push(new Complex(-Math.cos(theta), -Math.sin(theta)));
  }
  return { z: [], p, k: 1.0 };
}

function buildCheby1Proto(N: number, rp: number): P2ZpkResult {
  if (!(rp > 0) || !Number.isFinite(rp)) {
    throw new RangeError('cheby: ripple rp must be finite and > 0 dB');
  }
  if (N === 0) return { z: [], p: [], k: 10 ** (-rp / 20) };
  const eps = Math.sqrt(10 ** (0.1 * rp) - 1);
  const mu = Math.asinh(1 / eps) / N;
  const p: Complex[] = [];
  let prod = new Complex(1, 0);
  for (let i = 0; i < N; i++) {
    const m = -N + 1 + 2 * i;
    const theta = (Math.PI * m) / (2 * N);
    const re = -Math.sinh(mu) * Math.cos(theta);
    const im = -Math.cosh(mu) * Math.sin(theta);
    const pole = new Complex(re, im);
    p.push(pole);
    prod = cMulIir(prod, new Complex(-re, -im));
  }
  let k = prod.re;
  if (N % 2 === 0) k /= Math.sqrt(1 + eps * eps);
  return { z: [], p, k };
}

function buildCheby2Proto(N: number, rs: number): P2ZpkResult {
  if (!(rs > 0) || !Number.isFinite(rs)) {
    throw new RangeError('cheby2 prototype: attenuation rs must be finite and > 0 dB');
  }
  if (N === 0) return { z: [], p: [], k: 1.0 };
  const de = 1 / Math.sqrt(10 ** (0.1 * rs) - 1);
  const mu = Math.asinh(1 / de) / N;
  const z: Complex[] = [];
  const p: Complex[] = [];
  let prodZ = new Complex(1, 0);
  let prodP = new Complex(1, 0);
  for (let i = 0; i < N; i++) {
    const m = -N + 1 + 2 * i;
    const theta = (Math.PI * m) / (2 * N);
    if (!(N % 2 === 1 && m === 0)) {
      const zi = new Complex(0, 1 / Math.sin(theta));
      z.push(zi);
      prodZ = cMulIir(prodZ, new Complex(-zi.re, -zi.im));
    }
    const shRe = Math.sinh(mu) * Math.cos(theta);
    const shIm = Math.cosh(mu) * Math.sin(theta);
    const pole = cDivIir(new Complex(-1, 0), new Complex(shRe, shIm));
    p.push(pole);
    prodP = cMulIir(prodP, new Complex(-pole.re, -pole.im));
  }
  const k = cDivIir(prodP, prodZ).re;
  return { z, p, k };
}

function buildEllipProto(N: number, rp: number, rs: number): P2ZpkResult {
  if (!(rp > 0 && rs > rp) || !Number.isFinite(rp) || !Number.isFinite(rs)) {
    throw new RangeError('ellip prototype: require finite 0 < rp < rs');
  }
  if (N === 0) return { z: [], p: [], k: 10 ** (-rp / 20) };
  const epsSq = 10 ** (0.1 * rp) - 1;
  const eps = Math.sqrt(epsSq);
  if (N === 1) {
    const p0 = -Math.sqrt(1 / epsSq);
    return { z: [], p: [new Complex(p0, 0)], k: -p0 };
  }
  const ck1Sq = epsSq / (10 ** (0.1 * rs) - 1);
  const k1 = ellipK(ck1Sq);
  const m = ellipDeg(N, ck1Sq);
  const capK = ellipK(m);
  const sqrtM = Math.sqrt(m);

  const r = arcJacSc1(1 / eps, ck1Sq);
  const v0 = (capK * r) / (N * k1);
  const { sn: sv, cn: cv, dn: dv } = ellipJ(v0, 1 - m);

  const z: Complex[] = [];
  const p: Complex[] = [];
  for (let j = 1 - (N % 2); j < N; j += 2) {
    const { sn: s, cn: c, dn: d } = ellipJ((j * capK) / N, m);
    if (Math.abs(s) > 1e-14) {
      const zi = 1 / (sqrtM * s);
      z.push(new Complex(0, zi), new Complex(0, -zi));
    }
    const denom = 1 - (d * sv) ** 2;
    const pre = -(c * d * sv * cv) / denom;
    const pim = -(s * dv) / denom;
    if (Math.abs(pim) > 1e-13 * (1 + Math.abs(pre))) {
      p.push(new Complex(pre, pim), new Complex(pre, -pim));
    } else {
      p.push(new Complex(pre, 0));
    }
  }
  let prodP = new Complex(1, 0);
  let prodZ = new Complex(1, 0);
  for (let i = 0; i < p.length; i++) prodP = cMulIir(prodP, new Complex(-p[i].re, -p[i].im));
  for (let i = 0; i < z.length; i++) prodZ = cMulIir(prodZ, new Complex(-z[i].re, -z[i].im));
  let k = cDivIir(prodP, prodZ).re;
  if (N % 2 === 0) k /= Math.sqrt(1 + epsSq);
  return { z, p, k };
}

function resolvePrototype(
  typeOrProto: MathcadIirFamily | AnalogPrototypeInput,
  order: number | undefined,
  opts: MathcadIirOptions | undefined,
  fn: string
): P2ZpkResult {
  if (typeof typeOrProto === 'object' && typeOrProto !== null) {
    if ('z' in typeOrProto && 'p' in typeOrProto && 'k' in typeOrProto) {
      return lp2lp_zpk(typeOrProto.z, typeOrProto.p, typeOrProto.k, 1.0);
    }
    throw new TypeError(`${fn}: prototype object must have { z, p, k }`);
  }
  if (typeof typeOrProto !== 'string') {
    throw new TypeError(`${fn}: type must be a filter family string or { z, p, k } prototype`);
  }
  if (typeof order !== 'number' || !Number.isInteger(order) || order < 1) {
    throw new RangeError(`${fn}: order must be a positive integer`);
  }
  const fam = typeOrProto.toLowerCase();
  const rp = opts?.rp ?? 1.0;
  const rs = opts?.rs ?? 40.0;
  if (fam === 'butter' || fam === 'b') return buildButterProto(order);
  if (fam === 'cheby1' || fam === 'cheby' || fam === 'c1') return buildCheby1Proto(order, rp);
  if (fam === 'cheby2' || fam === 'c2') return buildCheby2Proto(order, rs);
  if (fam === 'ellip' || fam === 'e') return buildEllipProto(order, rp, rs);
  throw new RangeError(`${fn}: unknown filter family "${typeOrProto}"`);
}

function finalizeDigitalZpk(
  zpk: P2ZpkResult,
  output: 'ba' | 'zpk' | 'sos',
  fn: string
): MathcadIirResult {
  if (output === 'zpk') return zpk;
  if (output === 'sos') return zpk2sos(zpk.z, zpk.p, zpk.k);
  if (output === 'ba') {
    return {
      b: realPolyFromZpk(zpk.z, zpk.k),
      a: realPolyFromZpk(zpk.p, 1),
    };
  }
  throw new RangeError(`${fn}: output must be 'ba', 'zpk', or 'sos'`);
}

function validateNormalizedEdge(fn: string, cutoff: number, fs: number): number {
  if (typeof fs !== 'number' || !Number.isFinite(fs) || fs <= 0) {
    throw new RangeError(`${fn}: fs must be finite and > 0`);
  }
  if (typeof cutoff !== 'number' || !Number.isFinite(cutoff)) {
    throw new TypeError(`${fn}: cutoff frequency must be a finite number`);
  }
  const wn = cutoff / (0.5 * fs);
  if (!(wn > 0 && wn < 1)) {
    throw new RangeError(`${fn}: normalized cutoff must lie strictly in (0, 1) (got ${wn})`);
  }
  return wn;
}

// ===========================================================================
// Row 7: cheby (Mathcad Chebyshev Type-I analog lowpass prototype)
// ===========================================================================

/**
 * Design a Chebyshev Type-I analog lowpass prototype filter of order `n` and
 * passband ripple `ripple` dB (`Mathcad: cheby`, matching `scipy.signal.cheb1ap`).
 *
 * Returns both `{ z, p, k }` and expanded analog polynomial coefficients `{ b, a }`.
 *
 * @param n - Filter order (non-negative integer).
 * @param ripple - Maximum passband ripple in dB (`> 0`, default `1.0`).
 */
export function cheby(n: number, ripple = 1.0): ChebyAnalogPrototype {
  if (typeof n !== 'number' || !Number.isInteger(n) || n < 0) {
    throw new RangeError('cheby: order n must be a non-negative integer');
  }
  if (typeof ripple !== 'number' || !Number.isFinite(ripple) || ripple <= 0) {
    throw new RangeError('cheby: ripple must be a finite positive number (dB)');
  }
  const zpk = buildCheby1Proto(n, ripple);
  return {
    z: zpk.z,
    p: zpk.p,
    k: zpk.k,
    b: realPolyFromZpk(zpk.z, zpk.k),
    a: realPolyFromZpk(zpk.p, 1),
  };
}

// ===========================================================================
// Rows 28-31: iirlow, iirhigh, iirpass, iirstop
// ===========================================================================

function parseSingleBandArgs(
  typeOrProto: MathcadIirFamily | AnalogPrototypeInput,
  orderOrCutoff: number,
  cutoffOrOpts?: number | MathcadIirOptions,
  optsMaybe?: MathcadIirOptions,
  fn = 'iirlow'
): { proto: P2ZpkResult; wn: number; output: 'ba' | 'zpk' | 'sos' } {
  let proto: P2ZpkResult;
  let cutoff: number;
  let opts: MathcadIirOptions | undefined;
  if (typeof typeOrProto === 'object' && typeOrProto !== null) {
    cutoff = orderOrCutoff;
    opts = typeof cutoffOrOpts === 'object' ? cutoffOrOpts : optsMaybe;
    proto = resolvePrototype(typeOrProto, undefined, opts, fn);
  } else {
    if (typeof cutoffOrOpts !== 'number') {
      throw new TypeError(`${fn}: expected (family, order, cutoff, opts?)`);
    }
    cutoff = cutoffOrOpts;
    opts = optsMaybe;
    proto = resolvePrototype(typeOrProto, orderOrCutoff, opts, fn);
  }
  const fs = opts?.fs ?? 2.0;
  const wn = validateNormalizedEdge(fn, cutoff, fs);
  return { proto, wn, output: opts?.output ?? 'ba' };
}

/**
 * Design a digital lowpass IIR filter from a named prototype family or an
 * analog `{ z, p, k }` prototype (`Mathcad: iirlow`).
 */
export function iirlow(
  proto: AnalogPrototypeInput,
  cutoff: number,
  opts?: MathcadIirOptions
): MathcadIirResult;
export function iirlow(
  family: MathcadIirFamily,
  order: number,
  cutoff: number,
  opts?: MathcadIirOptions
): MathcadIirResult;
export function iirlow(
  typeOrProto: MathcadIirFamily | AnalogPrototypeInput,
  orderOrCutoff: number,
  cutoffOrOpts?: number | MathcadIirOptions,
  optsMaybe?: MathcadIirOptions
): MathcadIirResult {
  const { proto, wn, output } = parseSingleBandArgs(
    typeOrProto,
    orderOrCutoff,
    cutoffOrOpts,
    optsMaybe,
    'iirlow'
  );
  const fsInternal = 2.0;
  const warped = 2 * fsInternal * Math.tan((Math.PI * wn) / fsInternal);
  const analog = lp2lp_zpk(proto.z, proto.p, proto.k, warped);
  const digital = bilinear_zpk(analog.z, analog.p, analog.k, fsInternal);
  return finalizeDigitalZpk(digital, output, 'iirlow');
}

/**
 * Design a digital highpass IIR filter from a named prototype family or an
 * analog `{ z, p, k }` prototype (`Mathcad: iirhigh`).
 */
export function iirhigh(
  proto: AnalogPrototypeInput,
  cutoff: number,
  opts?: MathcadIirOptions
): MathcadIirResult;
export function iirhigh(
  family: MathcadIirFamily,
  order: number,
  cutoff: number,
  opts?: MathcadIirOptions
): MathcadIirResult;
export function iirhigh(
  typeOrProto: MathcadIirFamily | AnalogPrototypeInput,
  orderOrCutoff: number,
  cutoffOrOpts?: number | MathcadIirOptions,
  optsMaybe?: MathcadIirOptions
): MathcadIirResult {
  const { proto, wn, output } = parseSingleBandArgs(
    typeOrProto,
    orderOrCutoff,
    cutoffOrOpts,
    optsMaybe,
    'iirhigh'
  );
  const fsInternal = 2.0;
  const warped = 2 * fsInternal * Math.tan((Math.PI * wn) / fsInternal);
  const analog = lp2hp_zpk(proto.z, proto.p, proto.k, warped);
  const digital = bilinear_zpk(analog.z, analog.p, analog.k, fsInternal);
  return finalizeDigitalZpk(digital, output, 'iirhigh');
}

function isMathcadIirOptions(
  x: number | readonly [number, number] | MathcadIirOptions | undefined
): x is MathcadIirOptions {
  return typeof x === 'object' && x !== null && !Array.isArray(x);
}

function parseDualBandArgs(
  typeOrProto: MathcadIirFamily | AnalogPrototypeInput,
  orderOrLow: number | readonly [number, number],
  lowOrHighOrOpts?: number | readonly [number, number] | MathcadIirOptions,
  highOrOpts?: number | MathcadIirOptions,
  optsMaybe?: MathcadIirOptions,
  fn = 'iirpass'
): { proto: P2ZpkResult; wnLow: number; wnHigh: number; output: 'ba' | 'zpk' | 'sos' } {
  let proto: P2ZpkResult;
  let low: number;
  let high: number;
  let opts: MathcadIirOptions | undefined;

  if (typeof typeOrProto === 'object' && typeOrProto !== null) {
    if (Array.isArray(orderOrLow)) {
      [low, high] = orderOrLow;
      opts = isMathcadIirOptions(lowOrHighOrOpts) ? lowOrHighOrOpts : undefined;
    } else if (typeof orderOrLow === 'number' && typeof lowOrHighOrOpts === 'number') {
      low = orderOrLow;
      high = lowOrHighOrOpts;
      opts = isMathcadIirOptions(highOrOpts) ? highOrOpts : undefined;
    } else {
      throw new TypeError(
        `${fn}: expected (proto, low, high, opts?) or (proto, [low, high], opts?)`
      );
    }
    proto = resolvePrototype(typeOrProto, undefined, opts, fn);
  } else {
    if (typeof orderOrLow !== 'number') {
      throw new TypeError(`${fn}: order must be a positive integer`);
    }
    if (Array.isArray(lowOrHighOrOpts)) {
      [low, high] = lowOrHighOrOpts;
      opts = isMathcadIirOptions(highOrOpts) ? highOrOpts : optsMaybe;
    } else if (typeof lowOrHighOrOpts === 'number' && typeof highOrOpts === 'number') {
      low = lowOrHighOrOpts;
      high = highOrOpts;
      opts = optsMaybe;
    } else {
      throw new TypeError(
        `${fn}: expected (family, order, low, high, opts?) or (family, order, [low, high], opts?)`
      );
    }
    proto = resolvePrototype(typeOrProto, orderOrLow, opts, fn);
  }
  const fs = opts?.fs ?? 2.0;
  const wnLow = validateNormalizedEdge(fn, low, fs);
  const wnHigh = validateNormalizedEdge(fn, high, fs);
  if (!(wnLow < wnHigh)) {
    throw new RangeError(
      `${fn}: low cutoff (${low}) must be strictly less than high cutoff (${high})`
    );
  }
  return { proto, wnLow, wnHigh, output: opts?.output ?? 'ba' };
}

/**
 * Design a digital bandpass IIR filter from a named prototype family or an
 * analog `{ z, p, k }` prototype (`Mathcad: iirpass`).
 */
export function iirpass(
  proto: AnalogPrototypeInput,
  low: number,
  high: number,
  opts?: MathcadIirOptions
): MathcadIirResult;
export function iirpass(
  proto: AnalogPrototypeInput,
  band: readonly [number, number],
  opts?: MathcadIirOptions
): MathcadIirResult;
export function iirpass(
  family: MathcadIirFamily,
  order: number,
  low: number,
  high: number,
  opts?: MathcadIirOptions
): MathcadIirResult;
export function iirpass(
  family: MathcadIirFamily,
  order: number,
  band: readonly [number, number],
  opts?: MathcadIirOptions
): MathcadIirResult;
export function iirpass(
  typeOrProto: MathcadIirFamily | AnalogPrototypeInput,
  orderOrLow: number | readonly [number, number],
  lowOrHighOrOpts?: number | readonly [number, number] | MathcadIirOptions,
  highOrOpts?: number | MathcadIirOptions,
  optsMaybe?: MathcadIirOptions
): MathcadIirResult {
  const { proto, wnLow, wnHigh, output } = parseDualBandArgs(
    typeOrProto,
    orderOrLow,
    lowOrHighOrOpts,
    highOrOpts,
    optsMaybe,
    'iirpass'
  );
  const fsInternal = 2.0;
  const w0 = 2 * fsInternal * Math.tan((Math.PI * wnLow) / fsInternal);
  const w1 = 2 * fsInternal * Math.tan((Math.PI * wnHigh) / fsInternal);
  const bw = w1 - w0;
  const wo = Math.sqrt(w0 * w1);
  const analog = lp2bp_zpk(proto.z, proto.p, proto.k, wo, bw);
  const digital = bilinear_zpk(analog.z, analog.p, analog.k, fsInternal);
  return finalizeDigitalZpk(digital, output, 'iirpass');
}

/**
 * Design a digital bandstop IIR filter from a named prototype family or an
 * analog `{ z, p, k }` prototype (`Mathcad: iirstop`).
 */
export function iirstop(
  proto: AnalogPrototypeInput,
  low: number,
  high: number,
  opts?: MathcadIirOptions
): MathcadIirResult;
export function iirstop(
  proto: AnalogPrototypeInput,
  band: readonly [number, number],
  opts?: MathcadIirOptions
): MathcadIirResult;
export function iirstop(
  family: MathcadIirFamily,
  order: number,
  low: number,
  high: number,
  opts?: MathcadIirOptions
): MathcadIirResult;
export function iirstop(
  family: MathcadIirFamily,
  order: number,
  band: readonly [number, number],
  opts?: MathcadIirOptions
): MathcadIirResult;
export function iirstop(
  typeOrProto: MathcadIirFamily | AnalogPrototypeInput,
  orderOrLow: number | readonly [number, number],
  lowOrHighOrOpts?: number | readonly [number, number] | MathcadIirOptions,
  highOrOpts?: number | MathcadIirOptions,
  optsMaybe?: MathcadIirOptions
): MathcadIirResult {
  const { proto, wnLow, wnHigh, output } = parseDualBandArgs(
    typeOrProto,
    orderOrLow,
    lowOrHighOrOpts,
    highOrOpts,
    optsMaybe,
    'iirstop'
  );
  const fsInternal = 2.0;
  const w0 = 2 * fsInternal * Math.tan((Math.PI * wnLow) / fsInternal);
  const w1 = 2 * fsInternal * Math.tan((Math.PI * wnHigh) / fsInternal);
  const bw = w1 - w0;
  const wo = Math.sqrt(w0 * w1);
  const analog = lp2bs_zpk(proto.z, proto.p, proto.k, wo, bw);
  const digital = bilinear_zpk(analog.z, analog.p, analog.k, fsInternal);
  return finalizeDigitalZpk(digital, output, 'iirstop');
}
