/**
 * Descriptive statistics completion part 2 — Wolfram functional descriptors, GLM link/offset
 * specifications, listable threading, and modeling/spatial option constructors.
 *
 * Covers #1684 (`STAT-4-p2`) rows:
 * 7 (`CriterionFunction`), 14 (`DispersionEstimatorFunction`), 15 (`DistanceFunction`),
 * 21 (`FitDegree`), 35 (`LinearOffsetFunction`), 36 (`LinkFunction`), 37 (`Listable`),
 * 49 (`NominalVariables`), 55 (`PerformanceGoal`), 76 (`SignificanceLevel`),
 * 85 (`SpatialNoiseLevel`), 86 (`SpatialTrendFunction`), 87 (`StrataVariables`).
 *
 * @packageDocumentation
 */
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import { _normalCdfStd, _normalQuantileStd } from '../families/scalars.js';
import {
  QnDispersion,
  QuartileDeviation,
  SnDispersion,
} from '../descriptive-measures/descriptive-p2-moments.js';

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v) && !ArrayBuffer.isView(v);
}

// ============================================================================
// Row 7: CriterionFunction
// ============================================================================

/** Built-in criterion names for {@link CriterionFunction}. */
export type CriterionName = 'AIC' | 'BIC' | 'AICc' | 'SSE' | 'MSE' | 'RMSE';

/** Inputs for evaluating an information or error criterion. */
export interface CriterionInput {
  logLikelihood?: number;
  rss?: number;
  n: number;
  k: number;
}

/** Validated criterion descriptor returned by {@link CriterionFunction}. */
export interface CriterionFunctionSpec {
  readonly kind: 'CriterionFunction';
  readonly name: string;
  evaluate: (input: CriterionInput) => number;
}

/**
 * Construct a validated model-selection or clustering criterion descriptor
 * (Wolfram `CriterionFunction`).
 *
 * Supports `'AIC'`, `'BIC'`, `'AICc'`, `'SSE'`, `'MSE'`, `'RMSE'`, or a custom callback.
 *
 * @param spec - Built-in criterion name or custom `(input) => number` function
 * @returns A {@link CriterionFunctionSpec}
 */
export function CriterionFunction(
  spec: CriterionName | ((input: CriterionInput) => number) = 'BIC'
): CriterionFunctionSpec {
  if (typeof spec === 'function') {
    return { kind: 'CriterionFunction', name: 'Custom', evaluate: spec };
  }
  if (typeof spec !== 'string') {
    throw new TypeError('CriterionFunction: expected a criterion name or function');
  }
  const evalRssLL = (inp: CriterionInput): number => {
    if (inp.logLikelihood !== undefined) return inp.logLikelihood;
    if (inp.rss !== undefined && inp.n > 0) {
      const mse = Math.max(1e-300, inp.rss / inp.n);
      return -0.5 * inp.n * (Math.log(2 * Math.PI * mse) + 1);
    }
    throw new RangeError('CriterionFunction: provide logLikelihood or rss with positive n');
  };
  switch (spec) {
    case 'AIC':
      return {
        kind: 'CriterionFunction',
        name: 'AIC',
        evaluate: (inp) => 2 * inp.k - 2 * evalRssLL(inp),
      };
    case 'BIC':
      return {
        kind: 'CriterionFunction',
        name: 'BIC',
        evaluate: (inp) => inp.k * Math.log(inp.n) - 2 * evalRssLL(inp),
      };
    case 'AICc':
      return {
        kind: 'CriterionFunction',
        name: 'AICc',
        evaluate: (inp) => {
          const aic = 2 * inp.k - 2 * evalRssLL(inp);
          const denom = inp.n - inp.k - 1;
          return denom > 0 ? aic + (2 * inp.k * (inp.k + 1)) / denom : Infinity;
        },
      };
    case 'SSE':
      return {
        kind: 'CriterionFunction',
        name: 'SSE',
        evaluate: (inp) => {
          if (inp.rss === undefined)
            throw new RangeError('CriterionFunction(SSE): rss is required');
          return inp.rss;
        },
      };
    case 'MSE':
      return {
        kind: 'CriterionFunction',
        name: 'MSE',
        evaluate: (inp) => {
          if (inp.rss === undefined || inp.n <= 0) {
            throw new RangeError('CriterionFunction(MSE): rss and positive n are required');
          }
          return inp.rss / inp.n;
        },
      };
    case 'RMSE':
      return {
        kind: 'CriterionFunction',
        name: 'RMSE',
        evaluate: (inp) => {
          if (inp.rss === undefined || inp.n <= 0) {
            throw new RangeError('CriterionFunction(RMSE): rss and positive n are required');
          }
          return Math.sqrt(inp.rss / inp.n);
        },
      };
    default:
      throw new TypeError(`CriterionFunction: unknown criterion "${String(spec)}"`);
  }
}

// ============================================================================
// Row 14: DispersionEstimatorFunction
// ============================================================================

/** Built-in dispersion estimator names for {@link DispersionEstimatorFunction}. */
export type DispersionEstimatorName =
  'StandardDeviation' | 'Variance' | 'MAD' | 'IQR' | 'Qn' | 'Sn' | 'QuartileDeviation';

/** Validated dispersion estimator descriptor returned by {@link DispersionEstimatorFunction}. */
export interface DispersionEstimatorSpec {
  readonly kind: 'DispersionEstimatorFunction';
  readonly name: string;
  evaluate: (data: readonly number[] | Float64Array) => number;
}

/**
 * Construct a dispersion estimator descriptor (Wolfram `DispersionEstimatorFunction`).
 *
 * @param spec - Estimator name (`'StandardDeviation'`, `'Variance'`, `'MAD'`, `'IQR'`, `'Qn'`,
 *   `'Sn'`, `'QuartileDeviation'`) or custom function
 * @returns A {@link DispersionEstimatorSpec}
 */
export function DispersionEstimatorFunction(
  spec: DispersionEstimatorName | ((data: readonly number[]) => number) = 'StandardDeviation'
): DispersionEstimatorSpec {
  if (typeof spec === 'function') {
    return {
      kind: 'DispersionEstimatorFunction',
      name: 'Custom',
      evaluate: (d) => spec(numberVector('DispersionEstimatorFunction', d)),
    };
  }
  const sampleVar = (a: number[]): number => {
    if (a.length < 2) return NaN;
    const m = a.reduce((s, v) => s + v, 0) / a.length;
    return a.reduce((s, v) => s + (v - m) * (v - m), 0) / (a.length - 1);
  };
  const medianOf = (a: number[]): number => {
    const s = a.slice().sort((u, v) => u - v);
    const mid = s.length >> 1;
    return s.length % 2 === 1 ? s[mid] : 0.5 * (s[mid - 1] + s[mid]);
  };
  switch (spec) {
    case 'StandardDeviation':
      return {
        kind: 'DispersionEstimatorFunction',
        name: spec,
        evaluate: (d) => Math.sqrt(sampleVar(numberVector('DispersionEstimatorFunction', d))),
      };
    case 'Variance':
      return {
        kind: 'DispersionEstimatorFunction',
        name: spec,
        evaluate: (d) => sampleVar(numberVector('DispersionEstimatorFunction', d)),
      };
    case 'MAD':
      return {
        kind: 'DispersionEstimatorFunction',
        name: spec,
        evaluate: (d) => {
          const a = numberVector('DispersionEstimatorFunction', d);
          const med = medianOf(a);
          return medianOf(a.map((v) => Math.abs(v - med)));
        },
      };
    case 'IQR':
      return {
        kind: 'DispersionEstimatorFunction',
        name: spec,
        evaluate: (d) => 2 * QuartileDeviation(d),
      };
    case 'Qn':
      return { kind: 'DispersionEstimatorFunction', name: spec, evaluate: (d) => QnDispersion(d) };
    case 'Sn':
      return { kind: 'DispersionEstimatorFunction', name: spec, evaluate: (d) => SnDispersion(d) };
    case 'QuartileDeviation':
      return {
        kind: 'DispersionEstimatorFunction',
        name: spec,
        evaluate: (d) => QuartileDeviation(d),
      };
    default:
      throw new TypeError(`DispersionEstimatorFunction: unknown estimator "${String(spec)}"`);
  }
}

// ============================================================================
// Row 15: DistanceFunction
// ============================================================================

/** Built-in distance metric names for {@link DistanceFunction}. */
export type DistanceFunctionName =
  | 'Euclidean'
  | 'SquaredEuclidean'
  | 'Manhattan'
  | 'Chebyshev'
  | 'Cosine'
  | 'Correlation'
  | 'Canberra'
  | 'BrayCurtis'
  | 'Hamming'
  | 'Jaccard';

/** Validated distance metric descriptor returned by {@link DistanceFunction}. */
export interface DistanceFunctionSpec {
  readonly kind: 'DistanceFunction';
  readonly name: string;
  evaluate: (a: readonly number[] | Float64Array, b: readonly number[] | Float64Array) => number;
}

/**
 * Construct a validated vector distance metric descriptor (Wolfram `DistanceFunction`).
 *
 * @param spec - Metric name (`'Euclidean'`, `'Manhattan'`, `'Chebyshev'`, `'Cosine'`,
 *   `'Correlation'`, `'Canberra'`, `'BrayCurtis'`, `'Hamming'`, `'Jaccard'`, `'SquaredEuclidean'`)
 *   or custom `(a, b) => number`
 * @returns A {@link DistanceFunctionSpec}
 */
export function DistanceFunction(
  spec:
    DistanceFunctionName | ((a: readonly number[], b: readonly number[]) => number) = 'Euclidean'
): DistanceFunctionSpec {
  if (typeof spec === 'function') {
    return {
      kind: 'DistanceFunction',
      name: 'Custom',
      evaluate: (a, b) =>
        spec(numberVector('DistanceFunction a', a), numberVector('DistanceFunction b', b)),
    };
  }
  const pair = (
    a: readonly number[] | Float64Array,
    b: readonly number[] | Float64Array
  ): [number[], number[]] => {
    const va = numberVector('DistanceFunction a', a);
    const vb = numberVector('DistanceFunction b', b);
    if (va.length !== vb.length) {
      throw new RangeError(`DistanceFunction: length mismatch (${va.length} vs ${vb.length})`);
    }
    return [va, vb];
  };
  switch (spec) {
    case 'Euclidean':
      return {
        kind: 'DistanceFunction',
        name: spec,
        evaluate: (a, b) => {
          const [va, vb] = pair(a, b);
          let s = 0;
          for (let i = 0; i < va.length; i++) s += (va[i] - vb[i]) * (va[i] - vb[i]);
          return Math.sqrt(s);
        },
      };
    case 'SquaredEuclidean':
      return {
        kind: 'DistanceFunction',
        name: spec,
        evaluate: (a, b) => {
          const [va, vb] = pair(a, b);
          let s = 0;
          for (let i = 0; i < va.length; i++) s += (va[i] - vb[i]) * (va[i] - vb[i]);
          return s;
        },
      };
    case 'Manhattan':
      return {
        kind: 'DistanceFunction',
        name: spec,
        evaluate: (a, b) => {
          const [va, vb] = pair(a, b);
          let s = 0;
          for (let i = 0; i < va.length; i++) s += Math.abs(va[i] - vb[i]);
          return s;
        },
      };
    case 'Chebyshev':
      return {
        kind: 'DistanceFunction',
        name: spec,
        evaluate: (a, b) => {
          const [va, vb] = pair(a, b);
          let m = 0;
          for (let i = 0; i < va.length; i++) {
            const d = Math.abs(va[i] - vb[i]);
            if (d > m) m = d;
          }
          return m;
        },
      };
    case 'Cosine':
      return {
        kind: 'DistanceFunction',
        name: spec,
        evaluate: (a, b) => {
          const [va, vb] = pair(a, b);
          let dot = 0;
          let na = 0;
          let nb = 0;
          for (let i = 0; i < va.length; i++) {
            dot += va[i] * vb[i];
            na += va[i] * va[i];
            nb += vb[i] * vb[i];
          }
          return na === 0 || nb === 0 ? NaN : 1 - dot / Math.sqrt(na * nb);
        },
      };
    case 'Correlation':
      return {
        kind: 'DistanceFunction',
        name: spec,
        evaluate: (a, b) => {
          const [va, vb] = pair(a, b);
          const n = va.length;
          const ma = va.reduce((s, v) => s + v, 0) / n;
          const mb = vb.reduce((s, v) => s + v, 0) / n;
          let sxy = 0;
          let sxx = 0;
          let syy = 0;
          for (let i = 0; i < n; i++) {
            const da = va[i] - ma;
            const db = vb[i] - mb;
            sxy += da * db;
            sxx += da * da;
            syy += db * db;
          }
          return sxx === 0 || syy === 0 ? NaN : 1 - sxy / Math.sqrt(sxx * syy);
        },
      };
    case 'Canberra':
      return {
        kind: 'DistanceFunction',
        name: spec,
        evaluate: (a, b) => {
          const [va, vb] = pair(a, b);
          let s = 0;
          for (let i = 0; i < va.length; i++) {
            const den = Math.abs(va[i]) + Math.abs(vb[i]);
            if (den > 0) s += Math.abs(va[i] - vb[i]) / den;
          }
          return s;
        },
      };
    case 'BrayCurtis':
      return {
        kind: 'DistanceFunction',
        name: spec,
        evaluate: (a, b) => {
          const [va, vb] = pair(a, b);
          let num = 0;
          let den = 0;
          for (let i = 0; i < va.length; i++) {
            num += Math.abs(va[i] - vb[i]);
            den += Math.abs(va[i] + vb[i]);
          }
          return den === 0 ? 0 : num / den;
        },
      };
    case 'Hamming':
      return {
        kind: 'DistanceFunction',
        name: spec,
        evaluate: (a, b) => {
          const [va, vb] = pair(a, b);
          let diff = 0;
          for (let i = 0; i < va.length; i++) if (va[i] !== vb[i]) diff++;
          return va.length === 0 ? 0 : diff / va.length;
        },
      };
    case 'Jaccard':
      return {
        kind: 'DistanceFunction',
        name: spec,
        evaluate: (a, b) => {
          const [va, vb] = pair(a, b);
          let inter = 0;
          let uni = 0;
          for (let i = 0; i < va.length; i++) {
            const fa = va[i] !== 0;
            const fb = vb[i] !== 0;
            if (fa || fb) uni++;
            if (fa && fb) inter++;
          }
          return uni === 0 ? 0 : 1 - inter / uni;
        },
      };
    default:
      throw new TypeError(`DistanceFunction: unknown distance metric "${String(spec)}"`);
  }
}

// ============================================================================
// Row 21: FitDegree
// ============================================================================

/** Validated polynomial fit degree descriptor returned by {@link FitDegree}. */
export interface FitDegreeSpec {
  readonly kind: 'FitDegree';
  readonly degree: number | readonly number[];
}

/**
 * Construct a validated polynomial regression degree specification (Wolfram `FitDegree`).
 *
 * @param degree - Non-negative integer or array of non-negative integers
 * @returns A {@link FitDegreeSpec}
 */
export function FitDegree(degree: number | readonly number[]): FitDegreeSpec {
  if (typeof degree === 'number') {
    if (!Number.isInteger(degree) || degree < 0) {
      throw new RangeError(`FitDegree: degree must be a non-negative integer (got ${degree})`);
    }
    return { kind: 'FitDegree', degree };
  }
  if (
    Array.isArray(degree) &&
    degree.length > 0 &&
    degree.every((d) => Number.isInteger(d) && d >= 0)
  ) {
    return { kind: 'FitDegree', degree: Array.from(degree) };
  }
  throw new TypeError('FitDegree: expected a non-negative integer or non-empty integer array');
}

// ============================================================================
// Row 35: LinearOffsetFunction
// ============================================================================

/** Validated GLM linear offset descriptor returned by {@link LinearOffsetFunction}. */
export interface LinearOffsetSpec {
  readonly kind: 'LinearOffsetFunction';
  evaluate: (index: number, predictors?: readonly number[]) => number;
}

/**
 * Construct a GLM linear predictor offset specification (Wolfram `LinearOffsetFunction`).
 *
 * @param offset - Constant scalar, per-observation numeric array, or callback `(index, predictors) => number`
 * @returns A {@link LinearOffsetSpec}
 */
export function LinearOffsetFunction(
  offset: number | readonly number[] | ((index: number, predictors?: readonly number[]) => number)
): LinearOffsetSpec {
  if (typeof offset === 'number') {
    if (!Number.isFinite(offset))
      throw new RangeError('LinearOffsetFunction: constant offset must be finite');
    return { kind: 'LinearOffsetFunction', evaluate: () => offset };
  }
  if (Array.isArray(offset)) {
    const arr = numberVector('LinearOffsetFunction', offset);
    return {
      kind: 'LinearOffsetFunction',
      evaluate: (idx: number) => {
        if (idx < 0 || idx >= arr.length) {
          throw new RangeError(`LinearOffsetFunction: index ${idx} out of range`);
        }
        return arr[idx];
      },
    };
  }
  if (typeof offset === 'function') {
    return { kind: 'LinearOffsetFunction', evaluate: offset };
  }
  throw new TypeError('LinearOffsetFunction: expected a number, numeric array, or function');
}

// ============================================================================
// Row 36: LinkFunction
// ============================================================================

/** Built-in GLM link function names for {@link LinkFunction}. */
export type LinkFunctionName =
  'Identity' | 'Log' | 'Logit' | 'Probit' | 'CLogLog' | 'Inverse' | 'Sqrt' | 'InverseSquared';

/** GLM link function descriptor returned by {@link LinkFunction}. */
export interface LinkFunctionSpec {
  readonly kind: 'LinkFunction';
  readonly name: string;
  link: (mu: number) => number;
  inverse: (eta: number) => number;
  derivative: (mu: number) => number;
}

/**
 * Construct a Generalized Linear Model (GLM) link function descriptor (Wolfram `LinkFunction`).
 *
 * Provides exact `.link(mu)`, `.inverse(eta)`, and `.derivative(mu)` (`d eta / d mu`) for
 * `'Identity'`, `'Log'`, `'Logit'`, `'Probit'`, `'CLogLog'`, `'Inverse'`, `'Sqrt'`,
 * `'InverseSquared'`, or a custom `{ link, inverse, derivative }` triple.
 *
 * @param spec - Built-in link name or custom `{ link, inverse, derivative }`
 * @returns A {@link LinkFunctionSpec}
 */
export function LinkFunction(
  spec:
    | LinkFunctionName
    | {
        link: (mu: number) => number;
        inverse: (eta: number) => number;
        derivative: (mu: number) => number;
      } = 'Identity'
): LinkFunctionSpec {
  if (isPlainObject(spec)) {
    if (
      typeof spec.link !== 'function' ||
      typeof spec.inverse !== 'function' ||
      typeof spec.derivative !== 'function'
    ) {
      throw new TypeError(
        'LinkFunction: custom spec must provide link, inverse, and derivative functions'
      );
    }
    return {
      kind: 'LinkFunction',
      name: 'Custom',
      link: spec.link,
      inverse: spec.inverse,
      derivative: spec.derivative,
    };
  }
  switch (spec) {
    case 'Identity':
      return {
        kind: 'LinkFunction',
        name: spec,
        link: (mu) => mu,
        inverse: (eta) => eta,
        derivative: () => 1,
      };
    case 'Log':
      return {
        kind: 'LinkFunction',
        name: spec,
        link: (mu) => Math.log(mu),
        inverse: (eta) => Math.exp(eta),
        derivative: (mu) => 1 / mu,
      };
    case 'Logit':
      return {
        kind: 'LinkFunction',
        name: spec,
        link: (mu) => Math.log(mu / (1 - mu)),
        inverse: (eta) => 1 / (1 + Math.exp(-eta)),
        derivative: (mu) => 1 / (mu * (1 - mu)),
      };
    case 'Probit':
      return {
        kind: 'LinkFunction',
        name: spec,
        link: (mu) => _normalQuantileStd(mu),
        inverse: (eta) => _normalCdfStd(eta),
        derivative: (mu) => {
          const z = _normalQuantileStd(mu);
          return Math.sqrt(2 * Math.PI) * Math.exp(0.5 * z * z);
        },
      };
    case 'CLogLog':
      return {
        kind: 'LinkFunction',
        name: spec,
        link: (mu) => Math.log(-Math.log(1 - mu)),
        inverse: (eta) => 1 - Math.exp(-Math.exp(eta)),
        derivative: (mu) => -1 / ((1 - mu) * Math.log(1 - mu)),
      };
    case 'Inverse':
      return {
        kind: 'LinkFunction',
        name: spec,
        link: (mu) => 1 / mu,
        inverse: (eta) => 1 / eta,
        derivative: (mu) => -1 / (mu * mu),
      };
    case 'Sqrt':
      return {
        kind: 'LinkFunction',
        name: spec,
        link: (mu) => Math.sqrt(mu),
        inverse: (eta) => eta * eta,
        derivative: (mu) => 0.5 / Math.sqrt(mu),
      };
    case 'InverseSquared':
      return {
        kind: 'LinkFunction',
        name: spec,
        link: (mu) => 1 / (mu * mu),
        inverse: (eta) => 1 / Math.sqrt(eta),
        derivative: (mu) => -2 / (mu * mu * mu),
      };
    default:
      throw new TypeError(`LinkFunction: unknown link function "${String(spec)}"`);
  }
}

// ============================================================================
// Row 37: Listable
// ============================================================================

/** Recursive array-or-scalar type used by {@link Listable}. */
export type NestedList<T> = T | NestedList<T>[];

function isScalarTuple<T>(args: readonly NestedList<T>[]): args is readonly T[] {
  return args.every((arg) => !Array.isArray(arg));
}

/**
 * Wrap any scalar or n-ary function so it automatically threads over nested arrays
 * (Wolfram `Listable` attribute).
 *
 * Scalars broadcast against arrays; sibling arrays at the same depth must have equal length.
 *
 * @param fn - Underlying scalar function
 * @returns Listable wrapper function
 */
export function Listable<T, R>(
  fn: (...args: readonly T[]) => R
): (...args: readonly NestedList<T>[]) => NestedList<R> {
  if (typeof fn !== 'function') throw new TypeError('Listable: argument must be a function');
  const threaded = (...args: readonly NestedList<T>[]): NestedList<R> => {
    if (isScalarTuple(args)) return fn(...args);
    let arrLen = -1;
    for (const arg of args) {
      if (Array.isArray(arg)) {
        if (arrLen === -1) arrLen = arg.length;
        else if (arg.length !== arrLen) {
          throw new RangeError(`Listable: mismatched array lengths (${arrLen} vs ${arg.length})`);
        }
      }
    }
    const out: NestedList<R>[] = new Array<NestedList<R>>(arrLen);
    for (let i = 0; i < arrLen; i++) {
      const sliced: NestedList<T>[] = args.map((arg) => (Array.isArray(arg) ? arg[i] : arg));
      out[i] = threaded(...sliced);
    }
    return out;
  };
  return threaded;
}

// ============================================================================
// Row 49: NominalVariables
// ============================================================================

/** Encoded matrix output of `NominalVariables(...).encode(table)`. */
export interface NominalEncodingResult {
  matrix: number[][];
  featureNames: string[];
  categories: Record<number, (string | number)[]>;
}

/** Validated nominal variable specification returned by {@link NominalVariables}. */
export interface NominalVariablesSpec {
  readonly kind: 'NominalVariables';
  readonly spec: 'All' | 'None' | readonly (number | string)[];
  encode: (
    table: readonly (readonly (string | number)[])[],
    opts?: { dropFirst?: boolean; columnNames?: readonly string[] }
  ) => NominalEncodingResult;
}

/**
 * Specify categorical/nominal columns and provide dummy/one-hot encoding
 * (Wolfram `NominalVariables`).
 *
 * @param spec - `'All'`, `'None'`, or array of 0-based column indices / column names
 * @returns A {@link NominalVariablesSpec} with `.encode(table, opts?)`
 */
export function NominalVariables(
  spec: 'All' | 'None' | readonly (number | string)[] = 'None'
): NominalVariablesSpec {
  if (spec !== 'All' && spec !== 'None' && !Array.isArray(spec)) {
    throw new TypeError(
      `NominalVariables: expected 'All', 'None', or an array of column indices/names`
    );
  }
  const normalized: 'All' | 'None' | readonly (number | string)[] = Array.isArray(spec)
    ? Array.from(spec)
    : spec;

  const encode = (
    table: readonly (readonly (string | number)[])[],
    opts?: { dropFirst?: boolean; columnNames?: readonly string[] }
  ): NominalEncodingResult => {
    if (!Array.isArray(table) || table.length === 0) {
      throw new RangeError('NominalVariables.encode: table must be non-empty');
    }
    const nCols = table[0].length;
    const dropFirst = opts?.dropFirst ?? false;
    const colNames = opts?.columnNames ?? Array.from({ length: nCols }, (_, j) => `x${j}`);

    const nominalIdx = new Set<number>();
    if (normalized === 'All') {
      for (let j = 0; j < nCols; j++) nominalIdx.add(j);
    } else if (Array.isArray(normalized)) {
      for (const entry of normalized) {
        if (typeof entry === 'number') {
          if (!Number.isInteger(entry) || entry < 0 || entry >= nCols) {
            throw new RangeError(`NominalVariables.encode: column index ${entry} out of range`);
          }
          nominalIdx.add(entry);
        } else {
          const idx = colNames.indexOf(entry);
          if (idx === -1)
            throw new RangeError(`NominalVariables.encode: unknown column "${entry}"`);
          nominalIdx.add(idx);
        }
      }
    }

    const categories: Record<number, (string | number)[]> = {};
    const featureNames: string[] = [];
    for (let j = 0; j < nCols; j++) {
      if (nominalIdx.has(j)) {
        const uniq = [...new Set(table.map((r) => r[j]))].sort((a, b) =>
          String(a).localeCompare(String(b))
        );
        categories[j] = uniq;
        const kept = dropFirst ? uniq.slice(1) : uniq;
        for (const cat of kept) featureNames.push(`${colNames[j]}=${String(cat)}`);
      } else {
        featureNames.push(colNames[j]);
      }
    }

    const matrix = table.map((row) => {
      const encoded: number[] = [];
      for (let j = 0; j < nCols; j++) {
        if (nominalIdx.has(j)) {
          const cats = categories[j];
          const start = dropFirst ? 1 : 0;
          for (let k = start; k < cats.length; k++) {
            encoded.push(row[j] === cats[k] ? 1 : 0);
          }
        } else {
          const v = Number(row[j]);
          if (Number.isNaN(v)) {
            throw new TypeError(
              `NominalVariables.encode: non-numeric value "${String(row[j])}" in numeric column ${j}`
            );
          }
          encoded.push(v);
        }
      }
      return encoded;
    });
    return { matrix, featureNames, categories };
  };

  return { kind: 'NominalVariables', spec: normalized, encode };
}

// ============================================================================
// Row 55: PerformanceGoal
// ============================================================================

/** Supported performance goals for {@link PerformanceGoal}. */
export type PerformanceGoalName = 'Speed' | 'Quality' | 'Memory' | 'Direct';

/** Validated performance goal descriptor returned by {@link PerformanceGoal}. */
export interface PerformanceGoalSpec {
  readonly kind: 'PerformanceGoal';
  readonly goal: PerformanceGoalName;
  readonly tolerance: number;
  readonly maxIterations: number;
}

/**
 * Construct a validated optimization/estimation performance goal descriptor
 * (Wolfram `PerformanceGoal`).
 *
 * @param goal - `'Speed'`, `'Quality'` (default), `'Memory'`, or `'Direct'`
 * @returns A {@link PerformanceGoalSpec}
 */
export function PerformanceGoal(goal: PerformanceGoalName = 'Quality'): PerformanceGoalSpec {
  switch (goal) {
    case 'Speed':
      return { kind: 'PerformanceGoal', goal, tolerance: 1e-4, maxIterations: 100 };
    case 'Quality':
      return { kind: 'PerformanceGoal', goal, tolerance: 1e-10, maxIterations: 1000 };
    case 'Memory':
      return { kind: 'PerformanceGoal', goal, tolerance: 1e-6, maxIterations: 300 };
    case 'Direct':
      return { kind: 'PerformanceGoal', goal, tolerance: 1e-12, maxIterations: 1 };
    default:
      throw new TypeError(`PerformanceGoal: invalid goal "${String(goal)}"`);
  }
}

// ============================================================================
// Row 76: SignificanceLevel
// ============================================================================

/** Validated significance level descriptor returned by {@link SignificanceLevel}. */
export interface SignificanceLevelSpec {
  readonly kind: 'SignificanceLevel';
  readonly alpha: number;
  readonly confidenceLevel: number;
  readonly zCriticalTwoSided: number;
  readonly zCriticalOneSided: number;
  reject: (pValue: number) => boolean;
}

/**
 * Construct a validated hypothesis-test significance level descriptor
 * (Wolfram `SignificanceLevel`).
 *
 * @param alpha - Significance level in `(0, 1)` (default `0.05`)
 * @returns A {@link SignificanceLevelSpec}
 */
export function SignificanceLevel(alpha = 0.05): SignificanceLevelSpec {
  if (typeof alpha !== 'number' || !Number.isFinite(alpha) || alpha <= 0 || alpha >= 1) {
    throw new RangeError(
      `SignificanceLevel: alpha must be strictly in (0, 1) (got ${String(alpha)})`
    );
  }
  return {
    kind: 'SignificanceLevel',
    alpha,
    confidenceLevel: 1 - alpha,
    zCriticalTwoSided: _normalQuantileStd(1 - alpha / 2),
    zCriticalOneSided: _normalQuantileStd(1 - alpha),
    reject: (pValue: number) => {
      if (typeof pValue !== 'number' || Number.isNaN(pValue)) return false;
      return pValue < alpha;
    },
  };
}

// ============================================================================
// Rows 85 & 86: SpatialNoiseLevel and SpatialTrendFunction
// ============================================================================

/** Validated spatial noise/nugget specification returned by {@link SpatialNoiseLevel}. */
export interface SpatialNoiseLevelSpec {
  readonly kind: 'SpatialNoiseLevel';
  readonly nugget: number | 'Automatic';
  readonly isAutomatic: boolean;
}

/**
 * Construct a validated spatial nugget / measurement-noise variance specification
 * (Wolfram `SpatialNoiseLevel`).
 *
 * @param nugget - Non-negative finite variance or `'Automatic'` (default `0`)
 * @returns A {@link SpatialNoiseLevelSpec}
 */
export function SpatialNoiseLevel(nugget: number | 'Automatic' = 0): SpatialNoiseLevelSpec {
  if (nugget === 'Automatic') {
    return { kind: 'SpatialNoiseLevel', nugget: 'Automatic', isAutomatic: true };
  }
  if (typeof nugget !== 'number' || !Number.isFinite(nugget) || nugget < 0) {
    throw new RangeError(
      `SpatialNoiseLevel: nugget must be non-negative and finite (got ${String(nugget)})`
    );
  }
  return { kind: 'SpatialNoiseLevel', nugget, isAutomatic: false };
}

/** Built-in spatial drift trend names for {@link SpatialTrendFunction}. */
export type SpatialTrendName = 'Constant' | 'Linear' | 'Quadratic';

/** Validated spatial drift trend descriptor returned by {@link SpatialTrendFunction}. */
export interface SpatialTrendSpec {
  readonly kind: 'SpatialTrendFunction';
  readonly name: string;
  basis: (point: readonly number[]) => number[];
}

/**
 * Construct a spatial drift / trend basis descriptor for Universal Kriging
 * (Wolfram `SpatialTrendFunction`).
 *
 * @param spec - `'Constant'` (default), `'Linear'`, `'Quadratic'`, or custom `(point) => number[]`
 * @returns A {@link SpatialTrendSpec}
 */
export function SpatialTrendFunction(
  spec: SpatialTrendName | ((point: readonly number[]) => number[]) = 'Constant'
): SpatialTrendSpec {
  if (typeof spec === 'function') {
    return { kind: 'SpatialTrendFunction', name: 'Custom', basis: spec };
  }
  switch (spec) {
    case 'Constant':
      return { kind: 'SpatialTrendFunction', name: spec, basis: () => [1] };
    case 'Linear':
      return { kind: 'SpatialTrendFunction', name: spec, basis: (p) => [1, ...p] };
    case 'Quadratic':
      return {
        kind: 'SpatialTrendFunction',
        name: spec,
        basis: (p) => {
          const out = [1, ...p];
          for (let i = 0; i < p.length; i++) {
            for (let j = i; j < p.length; j++) out.push(p[i] * p[j]);
          }
          return out;
        },
      };
    default:
      throw new TypeError(`SpatialTrendFunction: unknown trend "${String(spec)}"`);
  }
}

// ============================================================================
// Row 87: StrataVariables
// ============================================================================

/** Stratified grouping result of `StrataVariables(...).stratify(rows)`. */
export interface StratifyResult<T> {
  strataKeys: string[];
  strata: Record<string, T[]>;
  counts: Record<string, number>;
}

/** Validated stratification descriptor returned by {@link StrataVariables}. */
export interface StrataVariablesSpec {
  readonly kind: 'StrataVariables';
  readonly variables: readonly (number | string)[];
  stratify: <T extends readonly unknown[] | Record<string, unknown>>(
    rows: readonly T[]
  ) => StratifyResult<T>;
}

/**
 * Construct a stratification variable descriptor for stratified analysis and sampling
 * (Wolfram `StrataVariables`).
 *
 * @param variables - Column index/name or array of column indices/names defining strata
 * @returns A {@link StrataVariablesSpec} with `.stratify(rows)`
 */
export function StrataVariables(
  variables: number | string | readonly (number | string)[]
): StrataVariablesSpec {
  const vars = Array.isArray(variables) ? Array.from(variables) : [variables];
  if (vars.length === 0 || vars.some((v) => typeof v !== 'number' && typeof v !== 'string')) {
    throw new TypeError(
      'StrataVariables: variables must be a column index/name or non-empty array'
    );
  }

  const stratify = <T extends readonly unknown[] | Record<string, unknown>>(
    rows: readonly T[]
  ): StratifyResult<T> => {
    if (!Array.isArray(rows))
      throw new TypeError('StrataVariables.stratify: rows must be an array');
    const strata: Record<string, T[]> = {};
    const counts: Record<string, number> = {};
    const strataKeys: string[] = [];

    for (const row of rows) {
      const parts = vars.map((v) => {
        if (Array.isArray(row)) {
          if (typeof v !== 'number' || v < 0 || v >= row.length) {
            throw new RangeError(`StrataVariables.stratify: index ${String(v)} out of range`);
          }
          return String(row[v]);
        }
        return String((row as Record<string, unknown>)[String(v)]);
      });
      const key = parts.join('|');
      if (!(key in strata)) {
        strata[key] = [];
        counts[key] = 0;
        strataKeys.push(key);
      }
      strata[key].push(row);
      counts[key] += 1;
    }
    return { strataKeys, strata, counts };
  };

  return { kind: 'StrataVariables', variables: vars, stratify };
}
