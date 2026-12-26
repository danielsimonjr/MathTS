/**
 * Interpolation to a higher rate (`interpolateSignal`), and estimates of missing samples
 * (`fillgaps`).
 *
 * @packageDocumentation
 */
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { assertAllocSize } from '../../shared/limits.js';
import { solveDenseLinear } from '../../numeric/splines-and-interpolation/helpers.js';
import { arburg } from '../linear-prediction/ar-estimators.js';
import {
  checkOptions,
  finiteSignal,
  integerInRange,
  type SignalInput,
} from '../spectral/spectral-options.js';
import { exactSinc } from '../wavelets/bandlimited-wavelets.js';

/** Options for {@link interpolateSignal}. */
export interface InterpolateSignalOptions {
  /** Half the number of input samples that make one output sample (default 4). */
  n?: number;
  /** Bandwidth of the signal as a fraction of its Nyquist frequency, in `(0, 1]` (default 0.5). */
  cutoff?: number;
}

/**
 * Weights of the `2 l` samples at `-l + 1, ..., l` for the value at `offset` in `(0, 1)`: the
 * least-squares interpolator of signals with a flat spectrum on `[-alpha, alpha]` (Oetken, Parks and
 * Schüssler 1975).
 */
function interpolationWeights(fn: string, l: number, alpha: number, offset: number): number[] {
  const size = 2 * l;
  const gram = Array.from({ length: size }, (_, i) =>
    Array.from({ length: size }, (__, j) => exactSinc(alpha * (i - j)))
  );
  const target = Array.from({ length: size }, (_, i) => exactSinc(alpha * (i - l + 1 - offset)));
  return solveDenseLinear(gram, target, fn);
}

/**
 * Raise the sample rate by an integer factor with a lowpass interpolation filter, matching MATLAB
 * `interp(x, r, n, cutoff)`. (The name `interp` is that of the NumPy linear interpolation.)
 *
 * The filter minimizes the mean square error for signals with the bandwidth `cutoff`, and the input
 * samples stay unchanged in the output: `y[k r] = x[k]`. Beyond its ends the signal goes on turned
 * by 180° about the first and the last sample.
 *
 * @param x - Signal with at least `2 n + 1` samples
 * @param r - Interpolation factor, a positive integer
 * @param opts - {@link InterpolateSignalOptions}
 * @returns `r * x.length` samples
 * @throws RangeError if the filter cannot be computed because `n` is too large for `cutoff`
 */
export function interpolateSignal(
  x: SignalInput,
  r: number,
  opts?: InterpolateSignalOptions
): number[] {
  const fn = 'interpolateSignal';
  const o = checkOptions(fn, opts, ['n', 'cutoff']);
  const l = integerInRange(fn, 'n', o.n ?? 4, 1, 64);
  const cutoff = o.cutoff ?? 0.5;
  if (typeof cutoff !== 'number') throw new TypeError(`${fn}: cutoff must be a number`);
  if (!(cutoff > 0 && cutoff <= 1)) {
    throw new RangeError(`${fn}: cutoff must be in (0, 1] (got ${cutoff})`);
  }
  integerInRange(fn, 'r', r, 1);
  const samples = finiteSignal(fn, x, 'x', 2 * l + 1);
  const size = samples.length;
  assertAllocSize(fn, [size, r]);
  const at = (i: number): number => {
    if (i < 0) return 2 * samples[0] - samples[-i];
    return i < size ? samples[i] : 2 * samples[size - 1] - samples[2 * size - 2 - i];
  };
  const out = new Array<number>(size * r);
  for (let phase = 0; phase < r; phase++) {
    const weights = phase === 0 ? undefined : interpolationWeights(fn, l, cutoff, phase / r);
    for (let k = 0; k < size; k++) {
      let sum = 0;
      if (weights === undefined) sum = samples[k];
      else for (let i = 0; i < 2 * l; i++) sum += weights[i] * at(k - l + 1 + i);
      out[k * r + phase] = sum;
    }
  }
  return out;
}

/** Options for {@link fillgaps}. */
export interface FillgapsOptions {
  /** Largest number of samples on each side of a gap that the model uses (default: all). */
  maxlen?: number;
  /** Order of the autoregressive models, or `'aic'` (default) for the Akaike criterion. */
  order?: number | 'aic';
}

/** Autoregressive coefficients of a segment; the order is limited by its length. */
function fitSegment(segment: number[], order: number | 'aic'): number[] {
  const n = segment.length;
  const energy = segment.reduce((s, v) => s + v * v, 0);
  if (n < 2 || energy === 0) return [];
  const highest = Math.min(n - 1, order === 'aic' ? Math.ceil(10 * Math.log10(n)) : order);
  if (order !== 'aic') return highest === 0 ? [] : arburg(segment, highest).a.slice(1);
  let best: number[] = [];
  let lowest = n * Math.log(energy / n);
  for (let p = 1; p <= highest; p++) {
    const model = arburg(segment, p);
    // The model is exact; a higher order only fits rounding errors.
    if (!(model.e > 1e-24 * (energy / n))) return model.a.slice(1);
    const aic = n * Math.log(model.e) + 2 * p;
    if (aic < lowest) {
      lowest = aic;
      best = model.a.slice(1);
    }
  }
  return best;
}

/** Continue `segment` by `count` samples with its autoregressive model. */
function extrapolate(segment: number[], order: number | 'aic', count: number): number[] {
  const a = fitSegment(segment, order);
  const y = segment.slice();
  for (let i = 0; i < count; i++) {
    let s = 0;
    for (let j = 0; j < a.length; j++) s -= a[j] * y[y.length - 1 - j];
    y.push(s);
  }
  return y.slice(segment.length);
}

/**
 * Replace `NaN` samples by estimates from autoregressive models of the samples on both sides,
 * matching MATLAB `fillgaps(x, maxlen, order)`.
 *
 * For each gap, a Burg model of the samples before it predicts forwards, and a model of the samples
 * after it predicts backwards; the estimate moves linearly from the first prediction to the second.
 * A gap at an end of the signal has one prediction only. The samples between two gaps belong to
 * both of them; the models use given samples only, never estimates.
 *
 * @param x - Signal; `NaN` marks a missing sample
 * @param opts - {@link FillgapsOptions}
 * @returns The signal without missing samples
 * @throws RangeError if all samples are missing or a sample is infinite
 */
export function fillgaps(x: SignalInput, opts?: FillgapsOptions): number[] {
  const fn = 'fillgaps';
  const o = checkOptions(fn, opts, ['maxlen', 'order']);
  const samples = numberVector(fn, x);
  if (samples.length === 0) return [];
  const infinite = samples.findIndex((v) => v === Infinity || v === -Infinity);
  if (infinite >= 0) throw new RangeError(`${fn}: x must not be infinite (index ${infinite})`);
  const maxlen =
    o.maxlen === undefined ? samples.length : integerInRange(fn, 'maxlen', o.maxlen, 1);
  const order = o.order ?? 'aic';
  if (order !== 'aic') integerInRange(fn, 'order', order, 0);
  if (samples.every(Number.isNaN)) throw new RangeError(`${fn}: all samples are missing`);

  const out = samples.slice();
  let i = 0;
  while (i < samples.length) {
    if (!Number.isNaN(samples[i])) {
      i++;
      continue;
    }
    let end = i;
    while (end < samples.length && Number.isNaN(samples[end])) end++;
    let from = i;
    while (from > 0 && i - from < maxlen && !Number.isNaN(samples[from - 1])) from--;
    let to = end;
    while (to < samples.length && to - end < maxlen && !Number.isNaN(samples[to])) to++;
    const gap = end - i;
    const forward = i > 0 ? extrapolate(samples.slice(from, i), order, gap) : undefined;
    const backward =
      end < samples.length
        ? extrapolate(samples.slice(end, to).reverse(), order, gap).reverse()
        : undefined;
    for (let k = 0; k < gap; k++) {
      const weight = (k + 1) / (gap + 1);
      const f = forward?.[k] ?? backward?.[k] ?? 0;
      const b = backward?.[k] ?? f;
      out[i + k] = (1 - weight) * f + weight * b;
    }
    i = end;
  }
  return out;
}
