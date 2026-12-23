/**
 * Operations on wavelet coefficients: `WaveletMapIndexed`, `WaveletThreshold` and
 * `WaveletBestBasis` (Wolfram Language).
 *
 * @packageDocumentation
 */
import { positiveNumber } from '../spectral/spectral-options.js';
import {
  checkWaveletData,
  indexKey,
  type WaveletCoefficients,
  type WaveletData,
  type WaveletIndex,
} from './wavelet-data.js';

const isDetail = (index: WaveletIndex): boolean => index.some((i) => i !== 0);

const flat = (values: WaveletCoefficients): number[] => values.flatMap((v: number | number[]) => v);

const isVector = (values: WaveletCoefficients): values is number[] => typeof values[0] === 'number';

function mapValues(values: WaveletCoefficients, f: (v: number) => number): WaveletCoefficients {
  return isVector(values) ? values.map(f) : values.map((row) => row.map(f));
}

/** Coefficients of the basis, in the order of the basis. */
function basisArrays(fn: string, data: WaveletData): [WaveletIndex, WaveletCoefficients][] {
  const stored = new Map(data.coefficients.map(([index, values]) => [indexKey(index), values]));
  return data.basis.map((index) => {
    const values = stored.get(indexKey(index));
    if (values === undefined) {
      throw new RangeError(`${fn}: the data has no coefficients for the index [${index.join()}]`);
    }
    return [index, values];
  });
}

/** Check a list of indices against the basis and return the test for membership. */
function indexFilter(
  fn: string,
  data: WaveletData,
  indices: readonly WaveletIndex[] | undefined
): (index: WaveletIndex) => boolean {
  if (indices === undefined) return () => true;
  if (!Array.isArray(indices) || !indices.every((i) => Array.isArray(i))) {
    throw new TypeError(`${fn}: indices must be a list of wavelet indices such as [[0, 1], [1]]`);
  }
  const known = new Set(data.basis.map(indexKey));
  for (const index of indices) {
    if (!known.has(indexKey(index))) {
      throw new RangeError(`${fn}: the basis has no index [${index.join()}]`);
    }
  }
  const wanted = new Set(indices.map(indexKey));
  return (index) => wanted.has(indexKey(index));
}

/**
 * Apply a function to the coefficient arrays of a wavelet transform — Wolfram Language
 * `WaveletMapIndexed`. The result holds the arrays of the basis only, because the arrays of the
 * intermediate levels would not agree with the changed ones.
 *
 * @param f - Function of the coefficients and their index; it returns an array of the same shape
 * @param data - Result of a wavelet transform
 * @param indices - Indices to change (default: the whole basis)
 * @returns New wavelet data for `InverseWaveletTransform`
 * @example
 * // Remove the finest details.
 * const dwt = DiscreteWaveletTransform([1, 2, 4, 8], 'haar');
 * InverseWaveletTransform(WaveletMapIndexed((c) => c.map(() => 0), dwt, [[1]]));
 */
export function WaveletMapIndexed(
  f: (coefficients: WaveletCoefficients, index: WaveletIndex) => WaveletCoefficients,
  data: WaveletData,
  indices?: readonly WaveletIndex[]
): WaveletData {
  const fn = 'WaveletMapIndexed';
  if (typeof f !== 'function') throw new TypeError(`${fn}: f must be a function`);
  checkWaveletData(fn, data);
  const wanted = indexFilter(fn, data, indices);
  const coefficients = basisArrays(fn, data).map(
    ([index, values]): [WaveletIndex, WaveletCoefficients] => {
      if (!wanted(index)) return [index, values];
      const copy = isVector(values) ? values.slice() : values.map((row) => row.slice());
      const result = f(copy, index);
      if (!sameShape(values, result)) {
        throw new RangeError(
          `${fn}: f must return numbers in the shape of its input (index [${index.join()}])`
        );
      }
      return [index, result];
    }
  );
  return { ...data, coefficients };
}

function sameShape(a: WaveletCoefficients, b: unknown): boolean {
  const numbers = (row: readonly number[], other: unknown): boolean =>
    Array.isArray(other) &&
    other.length === row.length &&
    other.every((v) => typeof v === 'number');
  if (isVector(a)) return numbers(a, b);
  return Array.isArray(b) && b.length === a.length && a.every((row, i) => numbers(row, b[i]));
}

/** How a threshold changes a coefficient; `δ` is the threshold. */
export type ThresholdFunction = 'Hard' | 'Soft' | 'Firm' | 'PiecewiseGarrote' | 'SmoothGarrote';

/**
 * Rule for the threshold. `'Universal'`: `σ √(2 ln N)`; `'SURE'`: the minimum of Stein's unbiased
 * risk estimate; `'GCV'`: the minimum of the generalized cross validation. The `...Level` forms
 * compute one threshold for each coefficient array.
 */
export type ThresholdRule =
  'Universal' | 'UniversalLevel' | 'SURE' | 'SURELevel' | 'GCV' | 'GCVLevel';

/**
 * Threshold of {@link WaveletThreshold}: a named method, or a function with a value or a rule and
 * its parameters (`['Firm', δ, r, p]`, `['SmoothGarrote', δ, n]`).
 */
export type WaveletThresholdSpec =
  | 'Universal'
  | 'UniversalLevel'
  | 'VisuShrink'
  | 'SURE'
  | 'SURELevel'
  | 'SUREShrink'
  | 'GCV'
  | 'GCVLevel'
  | readonly ['Hard' | 'Soft' | 'PiecewiseGarrote', number | ThresholdRule]
  | readonly ['Firm', number | ThresholdRule, number, number?]
  | readonly ['SmoothGarrote', number | ThresholdRule, number?];

type ThresholdParts = readonly [ThresholdFunction, number | ThresholdRule, ...number[]];

const NAMED: Readonly<Record<string, ThresholdParts>> = {
  Universal: ['Hard', 'Universal'],
  UniversalLevel: ['Hard', 'UniversalLevel'],
  VisuShrink: ['Soft', 'Universal'],
  SURE: ['Hard', 'SURE'],
  SURELevel: ['Hard', 'SURELevel'],
  SUREShrink: ['Soft', 'SURE'],
  GCV: ['Soft', 'GCV'],
  GCVLevel: ['Soft', 'GCVLevel'],
};

const RULES: readonly string[] = [
  'Universal',
  'UniversalLevel',
  'SURE',
  'SURELevel',
  'GCV',
  'GCVLevel',
];

const FUNCTION_NAMES: readonly string[] = [
  'Hard',
  'Soft',
  'Firm',
  'PiecewiseGarrote',
  'SmoothGarrote',
];

function readSpec(fn: string, spec: WaveletThresholdSpec): ThresholdParts {
  if (typeof spec === 'string') {
    if (!Object.hasOwn(NAMED, spec)) {
      throw new RangeError(
        `${fn}: unknown method '${spec}' (use ${Object.keys(NAMED).join(', ')})`
      );
    }
    return NAMED[spec];
  }
  if (!Array.isArray(spec)) {
    throw new TypeError(`${fn}: the threshold must be a name or [function, value, ...]`);
  }
  const [name, value, ...parameters] = spec as readonly [
    ThresholdFunction,
    number | ThresholdRule,
    ...(number | undefined)[],
  ];
  if (!FUNCTION_NAMES.includes(name)) {
    throw new RangeError(
      `${fn}: unknown threshold function '${String(name)}' (use ${FUNCTION_NAMES.join(', ')})`
    );
  }
  if (typeof value === 'number') {
    if (!(value >= 0 && value < Infinity)) {
      throw new RangeError(`${fn}: the threshold must be finite and not negative (got ${value})`);
    }
  } else if (!RULES.includes(value)) {
    throw new RangeError(
      `${fn}: the threshold must be a number or one of ${RULES.join(', ')} (got ${String(value)})`
    );
  }
  if (name === 'Firm') {
    const r = positiveNumber(fn, 'r', parameters[0]);
    const p = parameters[1] ?? 0;
    if (!(typeof p === 'number' && p >= 0 && p <= 1)) {
      throw new RangeError(`${fn}: p must be between 0 and 1 (got ${String(p)})`);
    }
    return [name, value, r, p];
  }
  if (name === 'SmoothGarrote') return [name, value, positiveNumber(fn, 'n', parameters[0] ?? 1)];
  if (parameters.length > 0) throw new RangeError(`${fn}: '${name}' has no parameters`);
  return [name, value];
}

/** Thresholded value of a coefficient. */
function shrink(name: ThresholdFunction, x: number, d: number, a: number, b: number): number {
  const size = Math.abs(x);
  switch (name) {
    case 'Hard':
      return size > d ? x : 0;
    case 'Soft':
      return size > d ? Math.sign(x) * (size - d) : 0;
    case 'PiecewiseGarrote':
      return size > d ? x - (d * d) / x : 0;
    case 'SmoothGarrote':
      return x === 0 ? 0 : x / (1 + (d / size) ** (2 * a));
    case 'Firm': {
      const lower = d - a * b * d;
      const upper = lower + a * d;
      if (size <= lower) return 0;
      return size > upper ? x : (Math.sign(x) * upper * (size - lower)) / (upper - lower);
    }
  }
}

function median(values: readonly number[]): number {
  const sorted = Float64Array.from(values).sort();
  const half = sorted.length >> 1;
  return sorted.length % 2 === 1 ? sorted[half] : (sorted[half - 1] + sorted[half]) / 2;
}

/** Threshold of a rule for the coefficients `x` with the noise level `sigma`. */
function thresholdOf(rule: string, x: number[], sigma: number, total: number): number {
  if (rule.startsWith('Universal')) return sigma * Math.sqrt(2 * Math.log(total));
  const sizes = Float64Array.from(x, Math.abs).sort();
  const n = sizes.length;
  let energy = 0;
  let best = 0;
  let least = Infinity;
  for (let i = 0; i < n; i++) {
    const t = sizes[i];
    energy += t * t;
    // Equal values are zeroed together.
    if (i + 1 < n && sizes[i + 1] === t) continue;
    const zeros = i + 1;
    const loss = energy + (n - zeros) * t * t;
    const risk = rule.startsWith('SURE')
      ? loss - 2 * sigma * sigma * zeros
      : (n * loss) / (zeros * zeros);
    if (risk < least) {
      least = risk;
      best = t;
    }
  }
  // Without a threshold the SURE risk is 0 in this scale: keep the coefficients.
  return rule.startsWith('SURE') && least >= 0 ? 0 : best;
}

/**
 * Shrink the detail coefficients of a wavelet transform — Wolfram Language `WaveletThreshold`. The
 * coarse coefficients (index `[0, ..., 0]`) do not change.
 *
 * The noise level `σ` is the median absolute value of the finest details divided by 0.6745; the
 * `...Level` rules take it from each array. `N` is the number of samples of the data.
 *
 * - `'Universal'` (default): hard, threshold `σ √(2 ln N)`; `'VisuShrink'`: soft, same threshold
 * - `'SURE'`, `'SURELevel'`: hard with Stein's unbiased risk estimate; `'SUREShrink'`: soft
 * - `'GCV'`, `'GCVLevel'`: soft with generalized cross validation, which needs no noise level
 *
 * @param data - Result of a wavelet transform
 * @param threshold - {@link WaveletThresholdSpec}
 * @param indices - Detail indices to change (default: all of the basis)
 * @returns New wavelet data for `InverseWaveletTransform`
 */
export function WaveletThreshold(
  data: WaveletData,
  threshold: WaveletThresholdSpec = 'Universal',
  indices?: readonly WaveletIndex[]
): WaveletData {
  const fn = 'WaveletThreshold';
  checkWaveletData(fn, data);
  const [name, value, a = 0, b = 0] = readSpec(fn, threshold);
  const chosen = indexFilter(fn, data, indices);
  const wanted = (index: WaveletIndex): boolean =>
    indices === undefined ? isDetail(index) : chosen(index);
  const arrays = basisArrays(fn, data);
  const total = data.dimensions.reduce((s, n) => s * n, 1);
  const noise = (values: number[]): number => median(values.map(Math.abs)) / 0.6745;
  let level: (values: number[]) => number;
  if (typeof value === 'number') {
    level = () => value;
  } else if (value.endsWith('Level')) {
    level = (values) => thresholdOf(value, values, noise(values), total);
  } else {
    const details = arrays.filter(([index]) => wanted(index)).flatMap(([, v]) => flat(v));
    // Finest details: the basis arrays that are highpass at the first level.
    const finest = arrays.filter(([index]) => index[0] !== 0);
    const diagonal = finest.filter(([index]) => index[0] === 2 ** data.dimensions.length - 1);
    const sigma = noise((diagonal.length > 0 ? diagonal : finest).flatMap(([, v]) => flat(v)));
    const common = details.length === 0 ? 0 : thresholdOf(value, details, sigma, total);
    level = () => common;
  }
  const coefficients = arrays.map(([index, values]): [WaveletIndex, WaveletCoefficients] => {
    if (!wanted(index)) return [index, values];
    const d = level(flat(values));
    return [index, mapValues(values, (v) => shrink(name, v, d, a, b))];
  });
  return { ...data, coefficients };
}

/** Cost of {@link WaveletBestBasis}: a name with its parameter, or an additive function. */
export type BestBasisCost =
  | 'ShannonEntropy'
  | 'LogEnergy'
  | readonly ['Norm', number]
  | readonly ['Threshold', number]
  | ((coefficients: number[]) => number);

function costFunction(fn: string, cost: BestBasisCost): (x: number[]) => number {
  if (typeof cost === 'function') {
    return (x) => {
      const value = cost(x);
      if (typeof value !== 'number' || Number.isNaN(value)) {
        throw new TypeError(`${fn}: the cost function must return a number`);
      }
      return value;
    };
  }
  const sum = (f: (v: number) => number) => (x: number[]) => x.reduce((s, v) => s + f(v), 0);
  if (cost === 'ShannonEntropy') return sum((v) => (v === 0 ? 0 : -v * v * Math.log(v * v)));
  if (cost === 'LogEnergy') return sum((v) => (v === 0 ? 0 : Math.log(v * v)));
  if (Array.isArray(cost)) {
    const [name, parameter]: readonly unknown[] = cost;
    if (name === 'Norm') {
      const p = positiveNumber(fn, 'p', parameter);
      return sum((v) => Math.abs(v) ** p);
    }
    if (name === 'Threshold') {
      const d = positiveNumber(fn, 'threshold', parameter);
      return sum((v) => (Math.abs(v) > d ? 1 : 0));
    }
  }
  throw new RangeError(
    `${fn}: the cost must be 'ShannonEntropy', 'LogEnergy', ['Norm', p], ['Threshold', d] or a function`
  );
}

/**
 * Best basis of a wavelet packet transform (Coifman and Wickerhauser, 1992) — Wolfram Language
 * `WaveletBestBasis`: the set of tree nodes that represents the data with the least total cost. A
 * node is split only when its children cost less.
 *
 * - `'ShannonEntropy'` (default): `-Σ x² ln x²`; `'LogEnergy'`: `Σ ln x²` over the nonzero values
 * - `['Norm', p]`: `Σ |x|^p`; `['Threshold', δ]`: the number of values above `δ`
 * - a function of a list of coefficients that is additive for joined lists and 0 for zeros
 *
 * @param data - Result of `DiscreteWaveletPacketTransform` or `StationaryWaveletPacketTransform`
 * @param cost - {@link BestBasisCost}
 * @returns The same coefficients with the new `basis`
 */
export function WaveletBestBasis(
  data: WaveletData,
  cost: BestBasisCost = 'ShannonEntropy'
): WaveletData {
  const fn = 'WaveletBestBasis';
  checkWaveletData(fn, data);
  if (!data.transform.includes('Packet')) {
    throw new RangeError(`${fn}: the data must be the result of a wavelet packet transform`);
  }
  const f = costFunction(fn, cost);
  const costs = new Map(data.coefficients.map(([index, v]) => [indexKey(index), f(flat(v))]));
  const children = 2 ** data.dimensions.length;
  const best = (index: WaveletIndex): { cost: number; basis: WaveletIndex[] } => {
    const own = costs.get(indexKey(index));
    if (own === undefined && index.length > 0) {
      throw new RangeError(
        `${fn}: the data has no coefficients for the index [${index.join()}]; use the result of the transform itself`
      );
    }
    const alone = { cost: own ?? Infinity, basis: [index] };
    if (index.length >= data.refinement) return alone;
    const parts = Array.from({ length: children }, (_, i) => best([...index, i]));
    const split = parts.reduce((s, p) => s + p.cost, 0);
    return split < alone.cost || index.length === 0
      ? { cost: split, basis: parts.flatMap((p) => p.basis) }
      : alone;
  };
  return { ...data, basis: best([]).basis };
}
