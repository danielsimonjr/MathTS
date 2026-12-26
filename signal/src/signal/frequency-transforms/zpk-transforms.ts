/**
 * Digital frequency transformations of a filter in zero-pole-gain form (MATLAB `zpkftransf`,
 * `zpklp2lp`, `zpklp2hp`, ..., `zpkshiftc`). Each function replaces `z` by an allpass mapping filter
 * of `./allpass-mappings.ts`. The zeros and poles are mapped one by one, so the result keeps its
 * accuracy at orders where the coefficients of a transfer function do not.
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { coerceZpk, type ComplexRootInput } from '../filters/filter-transforms.js';
import {
  complexPolynomialRoots,
  readCoefficients,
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

/** Zeros, poles and gain after a frequency transformation. */
export interface TransformedZpk {
  /** Zeros. */
  z: Complex[];
  /** Poles. */
  p: Complex[];
  /** Gain; complex when the mapping filter is complex and turns the phase. */
  k: number | Complex;
}

/** Zeros, poles and gain, with the mapping filter that was used. */
export interface MappedZpk<T extends number | Complex = number> extends TransformedZpk {
  /** Numerator of the allpass mapping filter. */
  allpassNum: T[];
  /** Denominator of the allpass mapping filter. */
  allpassDen: T[];
}

type Roots = readonly ComplexRootInput[];

/** Leading nonzero coefficient; `p` is not zero. */
function leading(fn: string, p: readonly Complex[]): Complex {
  const lead = p.find((c) => c.re !== 0 || c.im !== 0);
  if (lead === undefined) throw new RangeError(`${fn}: the mapping filter is constant`);
  return lead;
}

function transform(
  fn: string,
  z: Roots,
  p: Roots,
  k: number,
  num: readonly Complex[],
  den: readonly Complex[]
): TransformedZpk {
  const filter = coerceZpk(fn, z, p, k);
  if (num.length !== den.length) {
    throw new RangeError(
      `${fn}: the mapping filter needs a numerator and denominator of one length`
    );
  }
  let gain = new Complex(filter.k, 0);
  // z - r becomes (num - r den) / den.
  const map = (roots: readonly Complex[], invert: boolean): Complex[] =>
    roots.flatMap((r) => {
      const poly = num.map((v, i) => v.sub(r.multiply(den[i])));
      const lead = leading(fn, poly);
      gain = invert ? gain.divide(lead) : gain.multiply(lead);
      return complexPolynomialRoots(poly);
    });
  const zeros = map(filter.z, false);
  const poles = map(filter.p, true);
  const excess = filter.p.length - filter.z.length;
  const denominatorRoots = complexPolynomialRoots(den);
  const lead = leading(fn, den);
  for (let i = 0; i < Math.abs(excess); i++) {
    (excess > 0 ? zeros : poles).push(...denominatorRoots);
    gain = excess > 0 ? gain.multiply(lead) : gain.divide(lead);
  }
  return { z: zeros, p: poles, k: gain.im === 0 ? gain.re : gain };
}

/** For a real mapping of a filter with conjugate roots the gain is real up to rounding. */
function realGain(k: number | Complex): number | Complex {
  if (typeof k === 'number') return k;
  return Math.abs(k.im) <= 1e-9 * k.abs() ? k.re : k;
}

function mapped<T extends number | Complex>(
  fn: string,
  z: Roots,
  p: Roots,
  k: number,
  { num, den }: AllpassMapping<T>
): MappedZpk<T> {
  const out = transform(
    fn,
    z,
    p,
    k,
    readCoefficients(fn, 'num', num),
    readCoefficients(fn, 'den', den)
  );
  const real = num.every((v) => typeof v === 'number');
  return { ...out, k: real ? realGain(out.k) : out.k, allpassNum: num, allpassDen: den };
}

/**
 * Frequency transformation in zero-pole-gain form by any allpass mapping filter, matching MATLAB
 * `zpkftransf(Z, P, K, FTFNum, FTFDen)`: `z` is replaced by `ftfNum(z^-1) / ftfDen(z^-1)`.
 *
 * @param z - Zeros of the prototype
 * @param p - Poles of the prototype
 * @param k - Gain of the prototype
 * @param ftfNum - Numerator of the mapping filter
 * @param ftfDen - Denominator of the mapping filter
 */
export function zpkftransf(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number,
  ftfNum: CoefficientInput,
  ftfDen: CoefficientInput
): TransformedZpk {
  const fn = 'zpkftransf';
  return transform(
    fn,
    z,
    p,
    k,
    readCoefficients(fn, 'ftfNum', ftfNum),
    readCoefficients(fn, 'ftfDen', ftfDen)
  );
}

/**
 * Transform zeros, poles and gain by the real lowpass to lowpass mapping {@link allpasslp2lp}, matching MATLAB
 * `zpklp2lp(Z, P, K, Wo, Wt)`.
 *
 * @param z - Zeros of the prototype
 * @param p - Poles of the prototype
 * @param k - Gain of the prototype
 * @param wo - Frequency of the prototype, in `(0, 1)`
 * @param wt - Frequency to which it moves, in `(0, 1)`
 */
export function zpklp2lp(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number,
  wo: number,
  wt: number
): MappedZpk {
  return mapped('zpklp2lp', z, p, k, allpasslp2lp(wo, wt));
}

/**
 * Transform zeros, poles and gain by the real lowpass to highpass mapping {@link allpasslp2hp}, matching MATLAB
 * `zpklp2hp(Z, P, K, Wo, Wt)`.
 *
 * @param z - Zeros of the prototype
 * @param p - Poles of the prototype
 * @param k - Gain of the prototype
 * @param wo - Frequency of the prototype, in `(0, 1)`
 * @param wt - Frequency to which it moves, in `(0, 1)`
 */
export function zpklp2hp(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number,
  wo: number,
  wt: number
): MappedZpk {
  return mapped('zpklp2hp', z, p, k, allpasslp2hp(wo, wt));
}

/**
 * Transform zeros, poles and gain by the real lowpass to bandpass mapping {@link allpasslp2bp}, matching MATLAB
 * `zpklp2bp(Z, P, K, Wo, Wt)`.
 *
 * @param z - Zeros of the prototype
 * @param p - Poles of the prototype
 * @param k - Gain of the prototype
 * @param wo - Frequency of the prototype, in `(0, 1)`
 * @param wt - Band edges `[w1, w2]`, `0 < w1 < w2 < 1`
 */
export function zpklp2bp(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number,
  wo: number,
  wt: readonly number[]
): MappedZpk {
  return mapped('zpklp2bp', z, p, k, allpasslp2bp(wo, wt));
}

/**
 * Transform zeros, poles and gain by the real lowpass to bandstop mapping {@link allpasslp2bs}, matching MATLAB
 * `zpklp2bs(Z, P, K, Wo, Wt)`.
 *
 * @param z - Zeros of the prototype
 * @param p - Poles of the prototype
 * @param k - Gain of the prototype
 * @param wo - Frequency of the prototype, in `(0, 1)`
 * @param wt - Band edges `[w1, w2]`, `0 < w1 < w2 < 1`
 */
export function zpklp2bs(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number,
  wo: number,
  wt: readonly number[]
): MappedZpk {
  return mapped('zpklp2bs', z, p, k, allpasslp2bs(wo, wt));
}

/**
 * Transform zeros, poles and gain by the real lowpass to multiband mapping {@link allpasslp2mb}, matching MATLAB
 * `zpklp2mb(Z, P, K, Wo, Wt)`.
 *
 * @param z - Zeros of the prototype
 * @param p - Poles of the prototype
 * @param k - Gain of the prototype
 * @param wo - Frequency of the prototype, in `(0, 1)`
 * @param wt - Band edges in increasing order, each in `(0, 1)`
 * @param pass - Band at zero frequency: `'pass'` (default) or `'stop'`
 */
export function zpklp2mb(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number,
  wo: number,
  wt: readonly number[],
  pass?: MappingBand
): MappedZpk {
  return mapped('zpklp2mb', z, p, k, allpasslp2mb(wo, wt, pass));
}

/**
 * Transform zeros, poles and gain by the real multipoint mapping {@link allpasslp2xn}, matching MATLAB
 * `zpklp2xn(Z, P, K, Wo, Wt)`.
 *
 * @param z - Zeros of the prototype
 * @param p - Poles of the prototype
 * @param k - Gain of the prototype
 * @param wo - Frequencies of the prototype, each in `[-1, 1]`
 * @param wt - Target frequencies in increasing order, each in `(0, 1)`
 * @param pass - What lies at zero frequency, see {@link allpasslp2xn}
 */
export function zpklp2xn(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number,
  wo: readonly number[],
  wt: readonly number[],
  pass?: MappingBand
): MappedZpk {
  return mapped('zpklp2xn', z, p, k, allpasslp2xn(wo, wt, pass));
}

/**
 * Transform zeros, poles and gain by the upsampling mapping {@link allpassrateup}, matching MATLAB
 * `zpkrateup(Z, P, K, N)`.
 *
 * @param z - Zeros of the prototype
 * @param p - Poles of the prototype
 * @param k - Gain of the prototype
 * @param n - Upsampling factor, a positive integer
 */
export function zpkrateup(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number,
  n: number
): MappedZpk {
  return mapped('zpkrateup', z, p, k, allpassrateup(n));
}

/**
 * Transform zeros, poles and gain by the real frequency shift mapping {@link allpassshift}, matching MATLAB
 * `zpkshift(Z, P, K, Wo, Wt)`.
 *
 * @param z - Zeros of the prototype
 * @param p - Poles of the prototype
 * @param k - Gain of the prototype
 * @param wo - Frequency of the prototype, in `[0, 1)`
 * @param wt - Target frequency, in `(wo, 1)`
 */
export function zpkshift(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number,
  wo: number,
  wt: number
): MappedZpk {
  return mapped('zpkshift', z, p, k, allpassshift(wo, wt));
}

/**
 * Transform zeros, poles and gain by the real lowpass to complex bandpass mapping {@link allpasslp2bpc}, matching MATLAB
 * `zpklp2bpc(Z, P, K, Wo, Wt)`.
 *
 * @param z - Zeros of the prototype
 * @param p - Poles of the prototype
 * @param k - Gain of the prototype
 * @param wo - Frequency of the prototype, in `(0, 1)`
 * @param wt - Band edges `[w1, w2]` in `[-1, 1]`, `w1 < w2`
 */
export function zpklp2bpc(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number,
  wo: number,
  wt: readonly number[]
): MappedZpk<Complex> {
  return mapped('zpklp2bpc', z, p, k, allpasslp2bpc(wo, wt));
}

/**
 * Transform zeros, poles and gain by the real lowpass to complex bandstop mapping {@link allpasslp2bsc}, matching MATLAB
 * `zpklp2bsc(Z, P, K, Wo, Wt)`.
 *
 * @param z - Zeros of the prototype
 * @param p - Poles of the prototype
 * @param k - Gain of the prototype
 * @param wo - Frequency of the prototype, in `(0, 1)`
 * @param wt - Band edges `[w1, w2]` in `[-1, 1]`, `w1 < w2`
 */
export function zpklp2bsc(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number,
  wo: number,
  wt: readonly number[]
): MappedZpk<Complex> {
  return mapped('zpklp2bsc', z, p, k, allpasslp2bsc(wo, wt));
}

/**
 * Transform zeros, poles and gain by the real lowpass to complex multiband mapping {@link allpasslp2mbc}, matching MATLAB
 * `zpklp2mbc(Z, P, K, Wo, Wt)`.
 *
 * @param z - Zeros of the prototype
 * @param p - Poles of the prototype
 * @param k - Gain of the prototype
 * @param wo - Frequency of the prototype, in `(0, 1)`
 * @param wt - An even number of band edges in increasing order, each in `[-1, 1]`
 */
export function zpklp2mbc(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number,
  wo: number,
  wt: readonly number[]
): MappedZpk<Complex> {
  return mapped('zpklp2mbc', z, p, k, allpasslp2mbc(wo, wt));
}

/**
 * Transform zeros, poles and gain by the complex multipoint mapping {@link allpasslp2xc}, matching MATLAB
 * `zpklp2xc(Z, P, K, Wo, Wt)`.
 *
 * @param z - Zeros of the prototype
 * @param p - Poles of the prototype
 * @param k - Gain of the prototype
 * @param wo - Frequencies of the prototype, each in `[-1, 1]`
 * @param wt - An even number of target frequencies in increasing order, each in `[-1, 1]`
 */
export function zpklp2xc(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number,
  wo: readonly number[],
  wt: readonly number[]
): MappedZpk<Complex> {
  return mapped('zpklp2xc', z, p, k, allpasslp2xc(wo, wt));
}

/**
 * Transform zeros, poles and gain by the complex bandpass to complex bandpass mapping {@link allpassbpc2bpc}, matching MATLAB
 * `zpkbpc2bpc(Z, P, K, Wo, Wt)`.
 *
 * @param z - Zeros of the prototype
 * @param p - Poles of the prototype
 * @param k - Gain of the prototype
 * @param wo - Two band edges of the prototype in `[-1, 1]`
 * @param wt - Two target band edges in `[-1, 1]`
 */
export function zpkbpc2bpc(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number,
  wo: readonly number[],
  wt: readonly number[]
): MappedZpk<Complex> {
  return mapped('zpkbpc2bpc', z, p, k, allpassbpc2bpc(wo, wt));
}

/**
 * Transform zeros, poles and gain by the complex frequency shift mapping {@link allpassshiftc}, matching MATLAB
 * `zpkshiftc(Z, P, K, Wo, Wt)`.
 *
 * @param z - Zeros of the prototype
 * @param p - Poles of the prototype
 * @param k - Gain of the prototype
 * @param wo - Frequency of the prototype, in `[-1, 1]`
 * @param wt - Target frequency, in `[-1, 1]`
 */
export function zpkshiftc(
  z: readonly ComplexRootInput[],
  p: readonly ComplexRootInput[],
  k: number,
  wo: number,
  wt: number
): MappedZpk<Complex> {
  return mapped('zpkshiftc', z, p, k, allpassshiftc(wo, wt));
}
