/**
 * Digital frequency transformations of a transfer function (MATLAB `iirftransf`, `iirlp2lp`,
 * `iirlp2hp`, ..., `iirshiftc`). Each function replaces `z` by an allpass mapping filter of
 * `./allpass-mappings.ts`; all frequencies are fractions of the Nyquist frequency.
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import {
  allReal,
  complexCoefficients,
  multiplyPolynomials,
  readCoefficients,
  realParts,
  scalePolynomial,
  type CoefficientInput,
} from './complex-polynomials.js';
import {
  allpasslp2lp,
  allpasslp2hp,
  allpasslp2bp,
  allpasslp2bs,
  allpasslp2mb,
  allpasslp2xn,
  allpassrateup,
  allpassshift,
  allpasslp2bpc,
  allpasslp2bsc,
  allpasslp2mbc,
  allpasslp2xc,
  allpassbpc2bpc,
  allpassshiftc,
  type AllpassMapping,
  type MappingBand,
} from './allpass-mappings.js';
import type { RealVec } from '../filters/filter-transforms.js';

/** Filter after a frequency transformation, with the mapping filter that was used. */
export interface TransformedFilter<T extends number | Complex = number> {
  /** Numerator coefficients in ascending powers of `z^-1`. */
  b: T[];
  /** Denominator coefficients in ascending powers of `z^-1`; the first one is 1. */
  a: T[];
  /** Numerator of the allpass mapping filter. */
  allpassNum: T[];
  /** Denominator of the allpass mapping filter. */
  allpassDen: T[];
}

/** `Σ p_k den^k num^(n - k)`: `P(z^-1)` after the substitution, times `num^n`. */
function substitute(
  p: readonly Complex[],
  num: readonly Complex[],
  den: readonly Complex[],
  order: number
): Complex[] {
  // Horner's scheme in den / num: multiply by num for every step, add the next den power.
  let powers: Complex[] = [new Complex(1, 0)];
  let sum: Complex[] = [p[0] ?? new Complex(0, 0)];
  for (let k = 1; k <= order; k++) {
    sum = multiplyPolynomials(sum, num);
    powers = multiplyPolynomials(powers, den);
    const c = p[k];
    if (c !== undefined) sum = sum.map((v, i) => v.add(powers[i].multiply(c)));
  }
  return sum;
}

function transform(
  fn: string,
  b: unknown,
  a: unknown,
  num: readonly Complex[],
  den: readonly Complex[]
): { b: Complex[]; a: Complex[] } {
  const bc = readCoefficients(fn, 'b', b);
  const ac = readCoefficients(fn, 'a', a);
  if (ac[0].abs() === 0) throw new RangeError(`${fn}: a[0] must not be 0`);
  if (num.length !== den.length) {
    throw new RangeError(
      `${fn}: the mapping filter needs a numerator and denominator of one length`
    );
  }
  const order = Math.max(bc.length, ac.length) - 1;
  const outB = substitute(bc, num, den, order);
  const outA = substitute(ac, num, den, order);
  const lead = outA[0];
  if (lead.abs() === 0) {
    throw new RangeError(`${fn}: the transformed filter is not causal`);
  }
  const scale = new Complex(1, 0).divide(lead);
  return { b: scalePolynomial(outB, scale), a: scalePolynomial(outA, scale) };
}

function realTransform(
  fn: string,
  b: RealVec,
  a: RealVec,
  { num, den }: AllpassMapping
): TransformedFilter {
  const out = transform(fn, b, a, complexCoefficients(num), complexCoefficients(den));
  if (!allReal(out.b) || !allReal(out.a)) {
    throw new TypeError(`${fn}: b and a must be real (use the complex transformation)`);
  }
  return { b: realParts(out.b), a: realParts(out.a), allpassNum: num, allpassDen: den };
}

function complexTransform(
  fn: string,
  b: CoefficientInput,
  a: CoefficientInput,
  { num, den }: AllpassMapping<Complex>
): TransformedFilter<Complex> {
  return { ...transform(fn, b, a, num, den), allpassNum: num, allpassDen: den };
}

/**
 * Frequency transformation of an IIR filter by any allpass mapping filter, matching MATLAB
 * `iirftransf(OrigNum, OrigDen, FTFNum, FTFDen)`: `z` is replaced by
 * `ftfNum(z^-1) / ftfDen(z^-1)`.
 *
 * @param b - Numerator of the prototype
 * @param a - Denominator of the prototype
 * @param ftfNum - Numerator of the mapping filter
 * @param ftfDen - Denominator of the mapping filter
 * @returns `{ b, a }` with `a[0] = 1`; the coefficients are real numbers if all arguments are real
 * @example
 * const { num, den } = allpasslp2lp(0.5, 0.25);
 * iirftransf(b, a, num, den);
 */
export function iirftransf(
  b: RealVec,
  a: RealVec,
  ftfNum: RealVec,
  ftfDen: RealVec
): { b: number[]; a: number[] };
export function iirftransf(
  b: CoefficientInput,
  a: CoefficientInput,
  ftfNum: CoefficientInput,
  ftfDen: CoefficientInput
): { b: number[] | Complex[]; a: number[] | Complex[] };
export function iirftransf(
  b: CoefficientInput,
  a: CoefficientInput,
  ftfNum: CoefficientInput,
  ftfDen: CoefficientInput
): { b: number[] | Complex[]; a: number[] | Complex[] } {
  const fn = 'iirftransf';
  const num = readCoefficients(fn, 'ftfNum', ftfNum);
  const den = readCoefficients(fn, 'ftfDen', ftfDen);
  const out = transform(fn, b, a, num, den);
  return allReal(out.b) && allReal(out.a) ? { b: realParts(out.b), a: realParts(out.a) } : out;
}

/**
 * Transform an IIR filter by the real lowpass to lowpass mapping {@link allpasslp2lp}, matching MATLAB
 * `iirlp2lp(OrigNum, OrigDen, Wo, Wt)`.
 *
 * @param b - Numerator of the prototype
 * @param a - Denominator of the prototype
 * @param wo - Frequency of the prototype, in `(0, 1)`
 * @param wt - Frequency to which it moves, in `(0, 1)`
 * @returns The real coefficients `{ b, a }` and the mapping filter
 */
export function iirlp2lp(b: RealVec, a: RealVec, wo: number, wt: number): TransformedFilter {
  return realTransform('iirlp2lp', b, a, allpasslp2lp(wo, wt));
}

/**
 * Transform an IIR filter by the real lowpass to highpass mapping {@link allpasslp2hp}, matching MATLAB
 * `iirlp2hp(OrigNum, OrigDen, Wo, Wt)`.
 *
 * @param b - Numerator of the prototype
 * @param a - Denominator of the prototype
 * @param wo - Frequency of the prototype, in `(0, 1)`
 * @param wt - Frequency to which it moves, in `(0, 1)`
 * @returns The real coefficients `{ b, a }` and the mapping filter
 */
export function iirlp2hp(b: RealVec, a: RealVec, wo: number, wt: number): TransformedFilter {
  return realTransform('iirlp2hp', b, a, allpasslp2hp(wo, wt));
}

/**
 * Transform an IIR filter by the real lowpass to bandpass mapping {@link allpasslp2bp}, matching MATLAB
 * `iirlp2bp(OrigNum, OrigDen, Wo, Wt)`.
 *
 * @param b - Numerator of the prototype
 * @param a - Denominator of the prototype
 * @param wo - Frequency of the prototype, in `(0, 1)`
 * @param wt - Band edges `[w1, w2]`, `0 < w1 < w2 < 1`
 * @returns The real coefficients `{ b, a }` and the mapping filter
 */
export function iirlp2bp(
  b: RealVec,
  a: RealVec,
  wo: number,
  wt: readonly number[]
): TransformedFilter {
  return realTransform('iirlp2bp', b, a, allpasslp2bp(wo, wt));
}

/**
 * Transform an IIR filter by the real lowpass to bandstop mapping {@link allpasslp2bs}, matching MATLAB
 * `iirlp2bs(OrigNum, OrigDen, Wo, Wt)`.
 *
 * @param b - Numerator of the prototype
 * @param a - Denominator of the prototype
 * @param wo - Frequency of the prototype, in `(0, 1)`
 * @param wt - Band edges `[w1, w2]`, `0 < w1 < w2 < 1`
 * @returns The real coefficients `{ b, a }` and the mapping filter
 */
export function iirlp2bs(
  b: RealVec,
  a: RealVec,
  wo: number,
  wt: readonly number[]
): TransformedFilter {
  return realTransform('iirlp2bs', b, a, allpasslp2bs(wo, wt));
}

/**
 * Transform an IIR filter by the real lowpass to multiband mapping {@link allpasslp2mb}, matching MATLAB
 * `iirlp2mb(OrigNum, OrigDen, Wo, Wt)`.
 *
 * @param b - Numerator of the prototype
 * @param a - Denominator of the prototype
 * @param wo - Frequency of the prototype, in `(0, 1)`
 * @param wt - Band edges in increasing order, each in `(0, 1)`
 * @param pass - Band at zero frequency: `'pass'` (default) or `'stop'`
 * @returns The real coefficients `{ b, a }` and the mapping filter
 */
export function iirlp2mb(
  b: RealVec,
  a: RealVec,
  wo: number,
  wt: readonly number[],
  pass?: MappingBand
): TransformedFilter {
  return realTransform('iirlp2mb', b, a, allpasslp2mb(wo, wt, pass));
}

/**
 * Transform an IIR filter by the real multipoint mapping {@link allpasslp2xn}, matching MATLAB
 * `iirlp2xn(OrigNum, OrigDen, Wo, Wt)`.
 *
 * @param b - Numerator of the prototype
 * @param a - Denominator of the prototype
 * @param wo - Frequencies of the prototype, each in `[-1, 1]`
 * @param wt - Target frequencies in increasing order, each in `(0, 1)`
 * @param pass - What lies at zero frequency, see {@link allpasslp2xn}
 * @returns The real coefficients `{ b, a }` and the mapping filter
 */
export function iirlp2xn(
  b: RealVec,
  a: RealVec,
  wo: readonly number[],
  wt: readonly number[],
  pass?: MappingBand
): TransformedFilter {
  return realTransform('iirlp2xn', b, a, allpasslp2xn(wo, wt, pass));
}

/**
 * Transform an IIR filter by the upsampling mapping {@link allpassrateup}, matching MATLAB
 * `iirrateup(OrigNum, OrigDen, N)`.
 *
 * @param b - Numerator of the prototype
 * @param a - Denominator of the prototype
 * @param n - Upsampling factor, a positive integer
 * @returns The real coefficients `{ b, a }` and the mapping filter
 */
export function iirrateup(b: RealVec, a: RealVec, n: number): TransformedFilter {
  return realTransform('iirrateup', b, a, allpassrateup(n));
}

/**
 * Transform an IIR filter by the real frequency shift mapping {@link allpassshift}, matching MATLAB
 * `iirshift(OrigNum, OrigDen, Wo, Wt)`.
 *
 * @param b - Numerator of the prototype
 * @param a - Denominator of the prototype
 * @param wo - Frequency of the prototype, in `[0, 1)`
 * @param wt - Target frequency, in `(wo, 1)`
 * @returns The real coefficients `{ b, a }` and the mapping filter
 */
export function iirshift(b: RealVec, a: RealVec, wo: number, wt: number): TransformedFilter {
  return realTransform('iirshift', b, a, allpassshift(wo, wt));
}

/**
 * Transform an IIR filter by the real lowpass to complex bandpass mapping {@link allpasslp2bpc}, matching MATLAB
 * `iirlp2bpc(OrigNum, OrigDen, Wo, Wt)`.
 *
 * @param b - Numerator of the prototype
 * @param a - Denominator of the prototype
 * @param wo - Frequency of the prototype, in `(0, 1)`
 * @param wt - Band edges `[w1, w2]` in `[-1, 1]`, `w1 < w2`
 * @returns The complex coefficients `{ b, a }` and the mapping filter
 */
export function iirlp2bpc(
  b: CoefficientInput,
  a: CoefficientInput,
  wo: number,
  wt: readonly number[]
): TransformedFilter<Complex> {
  return complexTransform('iirlp2bpc', b, a, allpasslp2bpc(wo, wt));
}

/**
 * Transform an IIR filter by the real lowpass to complex bandstop mapping {@link allpasslp2bsc}, matching MATLAB
 * `iirlp2bsc(OrigNum, OrigDen, Wo, Wt)`.
 *
 * @param b - Numerator of the prototype
 * @param a - Denominator of the prototype
 * @param wo - Frequency of the prototype, in `(0, 1)`
 * @param wt - Band edges `[w1, w2]` in `[-1, 1]`, `w1 < w2`
 * @returns The complex coefficients `{ b, a }` and the mapping filter
 */
export function iirlp2bsc(
  b: CoefficientInput,
  a: CoefficientInput,
  wo: number,
  wt: readonly number[]
): TransformedFilter<Complex> {
  return complexTransform('iirlp2bsc', b, a, allpasslp2bsc(wo, wt));
}

/**
 * Transform an IIR filter by the real lowpass to complex multiband mapping {@link allpasslp2mbc}, matching MATLAB
 * `iirlp2mbc(OrigNum, OrigDen, Wo, Wt)`.
 *
 * @param b - Numerator of the prototype
 * @param a - Denominator of the prototype
 * @param wo - Frequency of the prototype, in `(0, 1)`
 * @param wt - An even number of band edges in increasing order, each in `[-1, 1]`
 * @returns The complex coefficients `{ b, a }` and the mapping filter
 */
export function iirlp2mbc(
  b: CoefficientInput,
  a: CoefficientInput,
  wo: number,
  wt: readonly number[]
): TransformedFilter<Complex> {
  return complexTransform('iirlp2mbc', b, a, allpasslp2mbc(wo, wt));
}

/**
 * Transform an IIR filter by the complex multipoint mapping {@link allpasslp2xc}, matching MATLAB
 * `iirlp2xc(OrigNum, OrigDen, Wo, Wt)`.
 *
 * @param b - Numerator of the prototype
 * @param a - Denominator of the prototype
 * @param wo - Frequencies of the prototype, each in `[-1, 1]`
 * @param wt - An even number of target frequencies in increasing order, each in `[-1, 1]`
 * @returns The complex coefficients `{ b, a }` and the mapping filter
 */
export function iirlp2xc(
  b: CoefficientInput,
  a: CoefficientInput,
  wo: readonly number[],
  wt: readonly number[]
): TransformedFilter<Complex> {
  return complexTransform('iirlp2xc', b, a, allpasslp2xc(wo, wt));
}

/**
 * Transform an IIR filter by the complex bandpass to complex bandpass mapping {@link allpassbpc2bpc}, matching MATLAB
 * `iirbpc2bpc(OrigNum, OrigDen, Wo, Wt)`.
 *
 * @param b - Numerator of the prototype
 * @param a - Denominator of the prototype
 * @param wo - Two band edges of the prototype in `[-1, 1]`
 * @param wt - Two target band edges in `[-1, 1]`
 * @returns The complex coefficients `{ b, a }` and the mapping filter
 */
export function iirbpc2bpc(
  b: CoefficientInput,
  a: CoefficientInput,
  wo: readonly number[],
  wt: readonly number[]
): TransformedFilter<Complex> {
  return complexTransform('iirbpc2bpc', b, a, allpassbpc2bpc(wo, wt));
}

/**
 * Transform an IIR filter by the complex frequency shift mapping {@link allpassshiftc}, matching MATLAB
 * `iirshiftc(OrigNum, OrigDen, Wo, Wt)`.
 *
 * @param b - Numerator of the prototype
 * @param a - Denominator of the prototype
 * @param wo - Frequency of the prototype, in `[-1, 1]`
 * @param wt - Target frequency, in `[-1, 1]`
 * @returns The complex coefficients `{ b, a }` and the mapping filter
 */
export function iirshiftc(
  b: CoefficientInput,
  a: CoefficientInput,
  wo: number,
  wt: number
): TransformedFilter<Complex> {
  return complexTransform('iirshiftc', b, a, allpassshiftc(wo, wt));
}
