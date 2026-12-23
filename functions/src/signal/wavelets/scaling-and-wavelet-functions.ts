/**
 * Values of scaling functions and wavelets: `WaveletPhi` and `WaveletPsi` (Wolfram Language).
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { lstsq } from '@danielsimonjr/mathts-matrix';
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { checkOptions, oneOf, type SignalInput } from '../spectral/spectral-options.js';
import { meyerScaling, meyerWavelet, shannonWavelet, exactSinc } from './bandlimited-wavelets.js';
import {
  battleLemarieFilter,
  cardinalSpline,
  highpassOf,
  lowpassPair,
  orthonormalSplineWeights,
  type IndexedFilter,
  type WaveletSpec,
} from './biorthogonal-filters.js';
import { isWavelet, type Wavelet } from './wavelet-families.js';

/** Options for {@link WaveletPhi} and {@link WaveletPsi}. */
export interface WaveletFunctionOptions {
  /** Which function of a biorthogonal wavelet (default `'Primal'`). */
  form?: 'Primal' | 'Dual';
}

type RealFunction = (x: number) => number;

/**
 * Solution of `φ(x) = 2 Σ a_n φ(2x - n)` for a finite filter.
 *
 * The values `φ(x0 + i)` at the integer translates of one point solve a linear recursion in the
 * binary digits of `x0` (Daubechies and Lagarias). A double has a finite number of digits, so the
 * recursion ends at the values at the integers; there is no table and no interpolation.
 */
function refinable({ start, taps }: IndexedFilter): RealFunction {
  const size = taps.length - 1;
  if (size === 0) throw new RangeError('a filter with one tap has no scaling function');
  const at = (k: number): number => 2 * (taps[k] ?? 0);
  const digit = [0, 1].map((d) =>
    Array.from({ length: size }, (_, i) =>
      Array.from({ length: size }, (_, j) => at(2 * i + d - j))
    )
  );
  // Values at the integers: the eigenvector of digit 0 with the eigenvalue 1 and the sum 1.
  const system = digit[0].map((row, i) => row.map((v, j) => (i === j ? v - 1 : v)));
  const integers = lstsq(
    [...system, new Array<number>(size).fill(1)],
    [...new Array<number>(size).fill(0), 1]
  );
  const times = (M: number[][], v: number[]): number[] =>
    M.map((row) => row.reduce((s, a, j) => s + a * v[j], 0));
  const error = times(digit[0], integers).reduce(
    (m, v, i) => Math.max(m, Math.abs(v - integers[i])),
    0
  );
  if (!(error < 1e-8)) throw new RangeError('the filter has no scaling function at the integers');

  const values = (fraction: number): number[] => {
    if (fraction === 0) return integers;
    const digits: number[] = [];
    for (let rest = fraction; rest > 0;) {
      rest *= 2;
      const d = rest >= 1 ? 1 : 0;
      digits.push(d);
      rest -= d;
    }
    let v = integers;
    for (let k = digits.length - 1; k >= 0; k--) v = times(digit[digits[k]], v);
    if (!v.every((e) => Math.abs(e) < 1e6)) {
      throw new RangeError('the scaling function of this filter is not bounded');
    }
    return v;
  };
  return (x) => {
    const u = x - start;
    const whole = Math.floor(u);
    return whole < 0 || whole >= size ? 0 : values(u - whole)[whole];
  };
}

/** `2 Σ b_n φ(2x - n)`. */
function fromHighpass(phi: RealFunction, { start, taps }: IndexedFilter): RealFunction {
  return (x) => 2 * taps.reduce((s, b, i) => s + b * phi(2 * x - start - i), 0);
}

/** Scaling function of the splines of a degree with orthonormal translates. */
function battleLemarieScaling(degree: number): RealFunction {
  const p = degree + 1;
  const weights = orthonormalSplineWeights(p);
  const left = -Math.floor(p / 2);
  return (x) => {
    let sum = 0;
    // The spline of index k has the support [k + left, k + left + p].
    const last = Math.min(weights.length - 1, Math.floor(x - left));
    for (let k = Math.max(1 - weights.length, Math.ceil(x - left - p)); k <= last; k++) {
      sum += weights[Math.abs(k)] * cardinalSpline(p, x - k - left);
    }
    return sum;
  };
}

/** Largest lag of the exact Battle-Lemarié filter that matters in double precision. */
const EXACT_LIMIT = 400;

const functionCache = new Map<string, { phi: RealFunction; psi: RealFunction }>();

/** Both functions of a wavelet with a scaling function. */
function discreteFunctions(
  fn: string,
  wave: WaveletSpec,
  form: 'Primal' | 'Dual'
): { phi: RealFunction; psi: RealFunction } {
  if (isWavelet(wave)) {
    const n = Number(wave.parameters[0]);
    if (wave.family === 'Shannon') return { phi: exactSinc, psi: shannonWavelet };
    if (wave.family === 'Meyer') {
      return { phi: (x) => meyerScaling(n, x), psi: (x) => meyerWavelet(n, x) };
    }
  }
  const { primal, dual } = lowpassPair(fn, wave);
  const key = `${form} ${isWavelet(wave) ? `${wave.family} ${wave.parameters.join(' ')}` : String(wave)}`;
  let pair = functionCache.get(key);
  if (pair === undefined) {
    if (isWavelet(wave) && wave.family === 'BattleLemarie') {
      const phi = battleLemarieScaling(Number(wave.parameters[0]));
      const exact = battleLemarieFilter(Number(wave.parameters[0]), EXACT_LIMIT);
      pair = { phi, psi: fromHighpass(phi, highpassOf(exact)) };
    } else {
      const [own, other] = form === 'Primal' ? [primal, dual] : [dual, primal];
      const phi = refinable(own);
      pair = { phi, psi: fromHighpass(phi, highpassOf(other)) };
    }
    if (functionCache.size >= 64) functionCache.clear();
    functionCache.set(key, pair);
  }
  return pair;
}

/** Natural logarithm of `n!` as a sum: exact enough for the orders of the Paul wavelet. */
function logFactorial(n: number): number {
  let sum = 0;
  for (let k = 2; k <= n; k++) sum += Math.log(k);
  return sum;
}

/** Wavelet function of a family in closed form, or `undefined` for a family with filters. */
function closedForm(wave: Wavelet): ((x: number) => number | Complex) | undefined {
  const [p] = wave.parameters.map(Number);
  const quarter = Math.PI ** -0.25;
  switch (wave.family) {
    case 'DGaussian': {
      // d^n/dx^n exp(-x²/2) = (-1)^n He_n(x) exp(-x²/2); gamma(n + 1/2) as a product.
      let scale = Math.sqrt(Math.PI);
      for (let k = 0; k < p; k++) scale *= k + 0.5;
      return (x) => {
        let [previous, he] = [0, 1];
        for (let k = 0; k < p; k++) [previous, he] = [he, x * he - k * previous];
        const g = Math.exp((-x * x) / 2);
        return g === 0 ? 0 : (-he * g) / Math.sqrt(scale);
      };
    }
    case 'Gabor':
      return (x) => {
        const g = quarter * Math.exp((-x * x) / 2);
        return new Complex(g * Math.cos(p * x), g * Math.sin(p * x));
      };
    case 'MexicanHat':
      return (x) => {
        const u = (x / p) ** 2;
        const g = Math.exp(-u / 2);
        return g === 0 ? 0 : (2 / Math.sqrt(3 * p)) * quarter * (1 - u) * g;
      };
    case 'Morlet': {
      const w = Math.PI * Math.sqrt(2 / Math.LN2);
      return (x) => quarter * Math.cos(w * x) * Math.exp((-x * x) / 2);
    }
    case 'Paul': {
      const scale =
        Math.exp(p * Math.LN2 + logFactorial(p) - logFactorial(2 * p) / 2) / Math.sqrt(Math.PI);
      return (x) => {
        const r = scale * (1 + x * x) ** (-(p + 1) / 2);
        const turn = (p + 1) * Math.atan(x) + (Math.PI / 2) * (p % 4);
        return new Complex(r * Math.cos(turn), r * Math.sin(turn));
      };
    }
    default:
      return undefined;
  }
}

function readForm(fn: string, opts: WaveletFunctionOptions | undefined): 'Primal' | 'Dual' {
  const { form = 'Primal' } = checkOptions(fn, opts, ['form']);
  return oneOf(fn, 'form', form, ['Primal', 'Dual']);
}

function evaluate<T>(fn: string, f: (x: number) => T, x: number | SignalInput): T | T[] {
  const one = (v: number): T => {
    if (!Number.isFinite(v)) throw new RangeError(`${fn}: x must be finite (got ${v})`);
    return f(v);
  };
  return typeof x === 'number' ? one(x) : numberVector(fn, x).map(one);
}

/**
 * Scaling function of a wavelet — Wolfram Language `WaveletPhi`.
 *
 * A wavelet with finite filters is evaluated from its refinement equation at the exact binary
 * value of `x`; the others have closed forms or a Fourier integral.
 *
 * @param wave - Wavelet name, `[family, order]` or a wavelet object
 * @param x - Point or vector of points
 * @param opts - {@link WaveletFunctionOptions}
 * @returns Value, or one value per point
 * @throws RangeError for a wavelet without a scaling function, such as `MorletWavelet()`
 * @example
 * WaveletPhi('haar', 0.25); // 1
 * WaveletPhi(BiorthogonalSplineWavelet(2, 2), 0.5); // 0.5
 */
export function WaveletPhi(wave: WaveletSpec, x: number, opts?: WaveletFunctionOptions): number;
export function WaveletPhi(
  wave: WaveletSpec,
  x: SignalInput,
  opts?: WaveletFunctionOptions
): number[];
export function WaveletPhi(
  wave: WaveletSpec,
  x: number | SignalInput,
  opts?: WaveletFunctionOptions
): number | number[] {
  const fn = 'WaveletPhi';
  return evaluate(fn, discreteFunctions(fn, wave, readForm(fn, opts)).phi, x);
}

/**
 * Wavelet function — Wolfram Language `WaveletPsi`. For a wavelet with a scaling function it is
 * `ψ(x) = 2 Σ b_n φ(2x - n)` with the highpass filter of {@link WaveletFilterCoefficients}.
 *
 * @param wave - Wavelet name, `[family, order]` or a wavelet object
 * @param x - Point or vector of points
 * @param opts - {@link WaveletFunctionOptions}
 * @returns Value, or one value per point; `Complex` for the Gabor and Paul wavelets
 * @example
 * WaveletPsi('haar', [0.25, 0.75]); // [1, -1]
 * WaveletPsi(MexicanHatWavelet(), 0); // 0.8673250705840776
 */
export function WaveletPsi(
  wave: WaveletSpec,
  x: number,
  opts?: WaveletFunctionOptions
): number | Complex;
export function WaveletPsi(
  wave: WaveletSpec,
  x: SignalInput,
  opts?: WaveletFunctionOptions
): (number | Complex)[];
export function WaveletPsi(
  wave: WaveletSpec,
  x: number | SignalInput,
  opts?: WaveletFunctionOptions
): number | Complex | (number | Complex)[] {
  const fn = 'WaveletPsi';
  const form = readForm(fn, opts);
  const closed = isWavelet(wave) ? closedForm(wave) : undefined;
  return evaluate<number | Complex>(fn, closed ?? discreteFunctions(fn, wave, form).psi, x);
}
