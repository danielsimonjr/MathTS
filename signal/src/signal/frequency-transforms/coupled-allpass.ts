/**
 * Coupled allpass structures (MATLAB `iirpowcomp`, `ca2tf`, `tf2ca`, `cl2tf`, `tf2cl`) and the wave
 * digital form of allpass sections (`allpass2wdf`, `wdf2allpass`).
 *
 * A classical lowpass or bandpass filter `H = B / A` with a linear-phase numerator and `|H| <= 1`
 * is half the sum of two allpass filters `A_i = z^-n conj(D_i(1/conj(z))) / D_i(z)`, and half their
 * difference is the power-complementary filter `G` with `|H|² + |G|² = 1` (Vaidyanathan, Mitra and
 * Neuvo, IEEE Trans. ASSP 34, 1986).
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { solveLeastSquaresQR } from '../../numeric/splines-and-interpolation/helpers.js';
import {
  toComplexRoot,
  type ComplexRootInput,
  type RealVec,
} from '../filters/filter-transforms.js';
import {
  allReal,
  combinePolynomials,
  complexCoefficients,
  complexPolynomialRoots,
  conjugateReverse,
  multiplyPolynomials,
  polynomialFromRoots,
  polynomialValue,
  readCoefficients,
  realParts,
  scalePolynomial,
  type CoefficientInput,
} from './complex-polynomials.js';

/** The two unit-modulus factors `[β1, β2]` in `H = (β1 A1 + β2 A2) / 2`. */
export type CoupledPhase = readonly [ComplexRootInput, ComplexRootInput];

/** Power-complementary filter of {@link iirpowcomp}. */
export interface PowerComplement {
  /** Numerator of the power-complementary filter. */
  bp: number[];
  /** Denominator, the denominator of the given filter with `ap[0] = 1`. */
  ap: number[];
  /** Factor `c` (1 or `i`) for which `(b ± c bp) / a` are allpass filters. */
  c: Complex;
}

/** Coupled allpass form of a transfer function, see {@link tf2ca}. */
export interface CoupledAllpass<T extends number | Complex = number | Complex> {
  /** Denominator of the first allpass filter, with `d1[0] = 1`. */
  d1: T[];
  /** Denominator of the second allpass filter, with `d2[0] = 1`. */
  d2: T[];
  /** Phase factors `[β1, β2]` of the sum; `[1, 1]` for an odd-order lowpass filter. */
  beta: [Complex, Complex];
}

/** Coupled lattice form of a transfer function, see {@link tf2cl}. */
export interface CoupledLattice {
  /** Reflection coefficients of the first allpass filter. */
  k1: number[] | Complex[];
  /** Reflection coefficients of the second allpass filter. */
  k2: number[] | Complex[];
  /** Phase factors `[β1, β2]` of the sum. */
  beta: [Complex, Complex];
}

/** Result of {@link ca2tf} and {@link cl2tf}. */
export interface CoupledTransfer {
  /** Numerator of the sum of the two allpass filters. */
  b: number[] | Complex[];
  /** Common denominator. */
  a: number[] | Complex[];
  /** Numerator of the power-complementary filter (the difference of the allpass filters). */
  bp: number[] | Complex[];
}

/** 1 for a symmetric sequence, -1 for an antisymmetric one, 0 otherwise. */
function symmetry(b: readonly number[]): 1 | -1 | 0 {
  const n = b.length;
  const tol = 1e-9 * Math.max(...b.map(Math.abs));
  if (b.every((v, i) => Math.abs(v - b[n - 1 - i]) <= tol)) return 1;
  return b.every((v, i) => Math.abs(v + b[n - 1 - i]) <= tol) ? -1 : 0;
}

/** Real polynomial `q` of length `n` with `q² = r`; undefined if `r` is not a square. */
function polynomialSquareRoot(r: readonly number[], n: number): number[] | undefined {
  const scale = Math.max(...r.map(Math.abs));
  const start = r.findIndex((v) => Math.abs(v) > 1e-14 * scale);
  if (start < 0 || start % 2 !== 0 || r[start] < 0) return undefined;
  const m = start / 2;
  const q = new Array<number>(n).fill(0);
  q[m] = Math.sqrt(r[start]);
  for (let i = m + 1; i < n; i++) {
    let s = r[m + i];
    for (let j = m + 1; j < i; j++) s -= q[j] * q[m + i - j];
    q[i] = s / (2 * q[m]);
  }
  const residual = (): number[] =>
    r.map((v, k) => {
      let s = v;
      for (let i = Math.max(0, k - n + 1); i <= Math.min(k, n - 1); i++) s -= q[i] * q[k - i];
      return s;
    });
  // Gauss-Newton steps remove the rounding errors that the recursion collects.
  for (let step = 0; step < 4; step++) {
    const e = residual();
    const jacobian = r.map((_, k) =>
      Array.from({ length: n }, (__, i) => (k - i >= 0 && k - i < n ? 2 * q[k - i] : 0))
    );
    const delta = solveLeastSquaresQR(jacobian, e, 'iirpowcomp');
    delta.forEach((v, i) => (q[i] += v));
  }
  return Math.max(...residual().map(Math.abs)) <= 1e-8 * scale ? q : undefined;
}

/**
 * Power-complementary IIR filter `G = bp / ap` with `|H|² + |G|² = 1`, matching MATLAB
 * `iirpowcomp(b, a)`. A lowpass filter gives a highpass filter with the same 3 dB frequency.
 *
 * @param b - Numerator, symmetric or antisymmetric, as all classical designs have it
 * @param a - Denominator
 * @returns `{ bp, ap, c }`; the sign of `bp` is that of a positive first coefficient
 * @throws RangeError if `b` has no linear phase, or if no such filter exists (`|H| > 1`, or
 *   `1 - |H|²` is not the square of a filter of the same order)
 * @example
 * const { b, a } = ellip(5, 1, 40, 0.4);
 * const { bp, ap } = iirpowcomp(b, a);
 */
export function iirpowcomp(b: RealVec, a: RealVec): PowerComplement {
  const first = powerComplement('iirpowcomp', b, a);
  if (first.bp.every((v) => v === 0)) return first;
  if (complexPolynomialRoots(complexCoefficients(first.ap)).some((r) => !(r.abs() < 1)))
    return first;
  // The difference of the two allpass filters has none of the rounding errors of the square root.
  const { d1, d2, beta } = splitAllpass('iirpowcomp', b, a, first);
  const { bp } = coupledTransfer(monic('', 'd1', d1), monic('', 'd2', d2), beta);
  if (!isRealArray(bp)) return first;
  const sign = bp.reduce((sum, v, i) => sum + v * first.bp[i], 0) < 0 ? -1 : 1;
  return { ...first, bp: bp.map((v) => sign * v) };
}

function isRealArray(p: number[] | Complex[]): p is number[] {
  return typeof p[0] === 'number';
}

/** {@link iirpowcomp} by the square root of `|A|² - |B|²`. */
function powerComplement(fn: string, b: RealVec, a: RealVec): PowerComplement {
  const bc = readCoefficients(fn, 'b', b);
  const ac = readCoefficients(fn, 'a', a);
  if (!allReal(bc) || !allReal(ac)) throw new TypeError(`${fn}: b and a must be real`);
  if (ac[0].re === 0) throw new RangeError(`${fn}: a[0] must not be 0`);
  const n = Math.max(bc.length, ac.length);
  const pad = (p: readonly Complex[]): number[] =>
    Array.from({ length: n }, (_, i) => (p[i]?.re ?? 0) / ac[0].re);
  const num = pad(bc);
  const den = pad(ac);
  const parity = symmetry(num);
  if (parity === 0) throw new RangeError(`${fn}: b must be symmetric or antisymmetric`);
  const product = (p: readonly number[], q: readonly number[]): number[] =>
    realParts(multiplyPolynomials(complexCoefficients(p), complexCoefficients(q)));
  const power = product(den, den.slice().reverse());
  const square = product(num, num);
  const r = power.map((v, i) => v - parity * square[i]);
  if (Math.max(...r.map(Math.abs)) <= 1e-14 * Math.max(...power.map(Math.abs))) {
    return { bp: num.map(() => 0), ap: den, c: new Complex(1, 0) };
  }
  const even = polynomialSquareRoot(r, n);
  const bp =
    even ??
    polynomialSquareRoot(
      r.map((v) => -v),
      n
    );
  if (bp === undefined) {
    throw new RangeError(`${fn}: the filter has no power-complementary filter of the same order`);
  }
  const same = (even === undefined ? -1 : 1) === parity;
  return { bp, ap: den, c: same ? new Complex(0, 1) : new Complex(1, 0) };
}

function realIfPossible(p: Complex[]): number[] | Complex[] {
  const scale = Math.max(...p.map((v) => v.abs()));
  return p.every((v) => Math.abs(v.im) <= 1e-12 * scale) ? realParts(p) : p;
}

function readPhase(
  fn: string,
  beta: ComplexRootInput | CoupledPhase | undefined
): [Complex, Complex] {
  if (beta === undefined) return [new Complex(1, 0), new Complex(1, 0)];
  if (Array.isArray(beta)) {
    if (beta.length !== 2)
      throw new RangeError(`${fn}: beta must be a factor or a pair of factors`);
    return [toComplexRoot(beta[0], fn), toComplexRoot(beta[1], fn)];
  }
  const second = toComplexRoot(beta, fn);
  return [new Complex(second.re, -second.im), second];
}

function coupledTransfer(
  d1: readonly Complex[],
  d2: readonly Complex[],
  [beta1, beta2]: readonly [Complex, Complex]
): CoupledTransfer {
  const first = multiplyPolynomials(conjugateReverse(d1), d2);
  const second = multiplyPolynomials(conjugateReverse(d2), d1);
  const half = new Complex(0.5, 0);
  const sum = combinePolynomials(first, second, beta1.multiply(half), beta2.multiply(half));
  const difference = combinePolynomials(
    first,
    second,
    beta1.multiply(half),
    beta2.multiply(new Complex(-0.5, 0))
  );
  const scale = Math.max(...difference.map((v) => v.abs()));
  const imaginary = difference.every((v) => Math.abs(v.re) <= 1e-12 * scale);
  return {
    b: realIfPossible(sum),
    a: realIfPossible(multiplyPolynomials(d1, d2)),
    bp: realIfPossible(
      imaginary && scale > 0 ? scalePolynomial(difference, new Complex(0, -1)) : difference
    ),
  };
}

function monic(fn: string, name: string, d: unknown): Complex[] {
  const p = readCoefficients(fn, name, d);
  if (p[0].abs() === 0) throw new RangeError(`${fn}: ${name}[0] must not be 0`);
  return p.map((v) => v.divide(p[0]));
}

/**
 * Transfer function of two coupled allpass filters, matching MATLAB `ca2tf(d1, d2, beta)`:
 * `H = (conj(β) A1 + β A2) / 2`.
 *
 * @param d1 - Denominator of the first allpass filter
 * @param d2 - Denominator of the second allpass filter
 * @param beta - Factor `β` (default 1), or the pair `[β1, β2]` that {@link tf2ca} returns
 * @returns `{ b, a, bp }`, with `bp` the numerator of the power-complementary filter
 */
export function ca2tf(
  d1: CoefficientInput,
  d2: CoefficientInput,
  beta?: ComplexRootInput | CoupledPhase
): CoupledTransfer {
  const fn = 'ca2tf';
  return coupledTransfer(monic(fn, 'd1', d1), monic(fn, 'd2', d2), readPhase(fn, beta));
}

/**
 * Coupled allpass form of a transfer function, matching MATLAB `tf2ca(b, a)`:
 * `H = (β1 A1 + β2 A2) / 2` with `A_i` the allpass filter that has the denominator `d_i`.
 *
 * An odd-order lowpass or highpass filter gives two real allpass filters. An even order gives
 * complex ones, with `d2 = conj(d1)`.
 *
 * @param b - Numerator, symmetric or antisymmetric
 * @param a - Denominator of a stable filter
 * @throws RangeError as {@link iirpowcomp}
 * @example
 * const { b, a } = ellip(5, 1, 40, 0.4);
 * const { d1, d2, beta } = tf2ca(b, a);
 * ca2tf(d1, d2, beta); // b and a again
 */
export function tf2ca(b: RealVec, a: RealVec): CoupledAllpass {
  return splitAllpass('tf2ca', b, a, powerComplement('tf2ca', b, a));
}

function splitAllpass(
  fn: string,
  b: RealVec,
  a: RealVec,
  { bp, ap, c }: PowerComplement
): CoupledAllpass {
  const den = complexCoefficients(ap);
  const n = ap.length;
  const lead = readCoefficients(fn, 'a', a)[0].re;
  const bn = Array.from(readCoefficients(fn, 'b', b), (v) => new Complex(v.re / lead, 0));
  while (bn.length < n) bn.push(new Complex(0, 0));
  const one = new Complex(1, 0);
  const plus = combinePolynomials(bn, complexCoefficients(bp), one, c);
  const minus = combinePolynomials(bn, complexCoefficients(bp), one, new Complex(-c.re, -c.im));
  // Every pole belongs to one allpass filter; it is a zero of the numerator of the other one.
  const first: Complex[] = [];
  const second: Complex[] = [];
  for (const pole of complexPolynomialRoots(den)) {
    if (!(pole.abs() < 1)) throw new RangeError(`${fn}: the filter must be stable`);
    const inFirst = polynomialValue(plus, pole).abs() > polynomialValue(minus, pole).abs();
    (inFirst ? first : second).push(pole);
  }
  const d1 = polynomialFromRoots(first);
  const d2 = polynomialFromRoots(second);
  const factor = (target: readonly Complex[], p: readonly Complex[], q: readonly Complex[]) => {
    const shape = multiplyPolynomials(conjugateReverse(p), q);
    let sum = new Complex(0, 0);
    let norm = 0;
    shape.forEach((v, i) => {
      sum = sum.add(target[i].multiply(new Complex(v.re, -v.im)));
      norm += v.re * v.re + v.im * v.im;
    });
    return new Complex(sum.re / norm, sum.im / norm);
  };
  const clean = (v: Complex): Complex => (Math.abs(v.im) < 1e-9 ? new Complex(v.re, 0) : v);
  return {
    d1: realIfPossible(d1),
    d2: realIfPossible(d2),
    beta: [clean(factor(plus, d1, d2)), clean(factor(minus, d2, d1))],
  };
}

/** Reflection coefficients of a monic polynomial, first order first. */
function reflectionCoefficients(fn: string, d: readonly Complex[]): Complex[] {
  let p = d.slice();
  const k: Complex[] = [];
  while (p.length > 1) {
    const last = p[p.length - 1];
    const rest = 1 - (last.re * last.re + last.im * last.im);
    if (!(rest > 0)) throw new RangeError(`${fn}: the allpass filters must be stable`);
    k.unshift(last);
    const reversed = conjugateReverse(p);
    p = p
      .slice(0, -1)
      .map((v, i) => v.sub(last.multiply(reversed[i])).multiply(new Complex(1 / rest, 0)));
  }
  return k;
}

/** Monic polynomial with the given reflection coefficients. */
function polynomialFromReflection(k: readonly Complex[]): Complex[] {
  let p: Complex[] = [new Complex(1, 0)];
  for (const r of k) {
    const reversed = [new Complex(0, 0), ...conjugateReverse(p)];
    p = [...p, new Complex(0, 0)].map((v, i) => v.add(r.multiply(reversed[i])));
  }
  return p;
}

function readReflection(fn: string, name: string, k: unknown): Complex[] {
  if (Array.isArray(k) && k.length === 0) return [];
  return readCoefficients(fn, name, k);
}

/**
 * Coupled allpass lattice to transfer function, matching MATLAB `cl2tf(k1, k2, beta)`.
 *
 * @param k1 - Reflection coefficients of the first allpass filter, as {@link poly2rc} gives them
 * @param k2 - Reflection coefficients of the second allpass filter
 * @param beta - Factor `β` (default 1), or the pair `[β1, β2]` that {@link tf2cl} returns
 */
export function cl2tf(
  k1: readonly ComplexRootInput[] | RealVec,
  k2: readonly ComplexRootInput[] | RealVec,
  beta?: ComplexRootInput | CoupledPhase
): CoupledTransfer {
  const fn = 'cl2tf';
  return coupledTransfer(
    polynomialFromReflection(readReflection(fn, 'k1', k1)),
    polynomialFromReflection(readReflection(fn, 'k2', k2)),
    readPhase(fn, beta)
  );
}

/**
 * Transfer function to coupled allpass lattice, matching MATLAB `tf2cl(b, a)`: {@link tf2ca} with
 * the reflection coefficients in place of the denominators.
 *
 * @param b - Numerator, symmetric or antisymmetric
 * @param a - Denominator of a stable filter
 */
export function tf2cl(b: RealVec, a: RealVec): CoupledLattice {
  const fn = 'tf2cl';
  const { d1, d2, beta } = tf2ca(b, a);
  const lattice = (d: number[] | Complex[] | (number | Complex)[]): number[] | Complex[] =>
    realIfPossible(reflectionCoefficients(fn, readCoefficients(fn, 'd', d)));
  return { k1: lattice(d1), k2: lattice(d2), beta };
}

type Sections = readonly (readonly number[])[];

/** Apply `convert` to one section or to each section of a cascade. */
function eachSection(
  fn: string,
  value: readonly number[] | Sections,
  convert: (section: number[]) => number[]
): number[] | number[][] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new TypeError(`${fn}: give the coefficients of one section or an array of sections`);
  }
  const read = (section: unknown): number[] => {
    const c = readCoefficients(fn, 'coefficients', section);
    if (!allReal(c)) throw new TypeError(`${fn}: the coefficients must be real`);
    if (c.length !== 1 && c.length !== 2 && c.length !== 4) {
      throw new RangeError(`${fn}: a section must have 1, 2 or 4 coefficients (got ${c.length})`);
    }
    return convert(realParts(c));
  };
  return Array.isArray(value[0]) ? value.map(read) : read(value);
}

/**
 * Allpass coefficients to wave digital filter coefficients, matching MATLAB `allpass2wdf(A)`.
 *
 * A section holds the denominator coefficients without the leading 1: `[a1]` gives `[a1]` and
 * `[a1, a2]` gives `[a2, a1 / (1 + a2)]`. In general the result is the list of reflection
 * coefficients, highest order first; all are smaller than 1 in magnitude for a stable section.
 *
 * @param a - One section with 1, 2 or 4 coefficients, or an array of sections
 * @example
 * allpass2wdf([0.5, 0.25]); // [0.25, 0.4]
 */
export function allpass2wdf(a: readonly number[]): number[];
export function allpass2wdf(a: Sections): number[][];
export function allpass2wdf(a: readonly number[] | Sections): number[] | number[][] {
  const fn = 'allpass2wdf';
  return eachSection(fn, a, (section) =>
    realParts(reflectionCoefficients(fn, complexCoefficients([1, ...section]))).reverse()
  );
}

/**
 * Wave digital filter coefficients to allpass coefficients, matching MATLAB `wdf2allpass(W)`: the
 * inverse of {@link allpass2wdf}.
 *
 * @param w - One section with 1, 2 or 4 coefficients in `(-1, 1)`, or an array of sections
 */
export function wdf2allpass(w: readonly number[]): number[];
export function wdf2allpass(w: Sections): number[][];
export function wdf2allpass(w: readonly number[] | Sections): number[] | number[][] {
  const fn = 'wdf2allpass';
  return eachSection(fn, w, (section) => {
    if (section.some((v) => !(Math.abs(v) < 1))) {
      throw new RangeError(`${fn}: the coefficients must be in (-1, 1)`);
    }
    return realParts(
      polynomialFromReflection(complexCoefficients(section.slice().reverse()))
    ).slice(1);
  });
}
