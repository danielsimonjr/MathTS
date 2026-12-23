/**
 * Nonlinear fitting of {@link ScalarNode} parameters to columnar data.
 *
 * Reuses {@link compileScalarGradient}, {@link levenbergMarquardt}, {@link bfgs},
 * and {@link nelderMead}; loss sums use core {@link pairwiseSum} / {@link pairwiseDot}.
 *
 * @packageDocumentation
 */

import {
  divideByScale,
  norm2,
  pairwiseDot,
  pairwiseSum,
  powerOfTwoScaleOf,
  type SeededRng,
} from '@danielsimonjr/mathts-core';
import type { ScalarNode } from '@danielsimonjr/mathts-expression';
import { bfgs } from '../numeric/optimizers/bfgs.js';
import {
  nelderMead,
  levenbergMarquardt,
  type LMOptions,
} from '../numeric/optimizers/local-optimizers.js';
import {
  compileScalar,
  compileScalarGradient,
  type CompiledScalar,
  type CompiledScalarGradient,
} from './scalar-compile.js';
import type { ScalarAutodiffMode } from './tape-engine/reverse-sweep.js';
import { derivativeBarriers } from './scalar-differentiability.js';
import { lstsq, qr } from '@danielsimonjr/mathts-matrix';
import {
  assertMarginTargets,
  evalResolvedLossDerivUnweighted,
  evalResolvedLossUnweighted,
  HUBER_DELTA,
  resolveBuiltInLoss,
  type ElementwiseScalarLossFn,
  type NamedScalarLoss,
  type ResolvedBuiltInLoss,
  type ScalarLossOption,
  type ScalarLossReduction,
} from './scalar-losses.js';

export { HUBER_DELTA, type NamedScalarLoss };

/**
 * Residual a frozen row pays inside the fitter when the tree is invalid or
 * non-finite there. The search's `'penalize'` ranker reuses this exact number so
 * a penalized rank is comparable with a refit loss.
 *
 * @internal Used by the search ranker; not the package barrel.
 */
export const INVALID_ROW_PENALTY = 1e8;

/**
 * One row of a named loss. Shared by the search ranker and the fitter so
 * neither can drift apart. `l2` is `weight * residual²`.
 *
 * @internal Used by the search ranker; not the package barrel.
 */
export function namedScalarLossTerm(
  loss: NamedScalarLoss,
  pred: number,
  obs: number,
  weight: number,
  huberDelta: number = HUBER_DELTA
): number {
  if (loss === 'l2') {
    const a = pred - obs;
    return weight * a * a;
  }
  if (loss === 'l1') {
    return weight * Math.abs(pred - obs);
  }
  if (loss === 'huber') {
    const a = pred - obs;
    const abs = Math.abs(a);
    // Standard Huber (LossFunctions.jl HuberLoss): a^2/2 inside, d*(|a| - d/2) outside.
    const rho = abs <= huberDelta ? 0.5 * a * a : huberDelta * (abs - 0.5 * huberDelta);
    return weight * rho;
  }
  const resolved = resolveBuiltInLoss(loss, huberDelta, 'namedScalarLossTerm');
  return weight * evalResolvedLossUnweighted(resolved, pred, obs);
}

/**
 * Hall / ranking loss for a compiled batch using a pre-resolved built-in loss
 * or a custom elementwise loss function.
 *
 * @internal Used by the search ranker; not the package barrel.
 */
export function rankResolvedBatchLoss(
  resolved: ResolvedBuiltInLoss | null,
  customLoss: ElementwiseScalarLossFn | null,
  values: Float64Array,
  valid: Uint8Array,
  observed: Float64Array,
  weights?: Float64Array,
  reduction: ScalarLossReduction = 'sum'
): number {
  if (resolved !== null && resolved.name === 'l2' && weights === undefined && reduction === 'sum') {
    const terms = new Float64Array(observed.length);
    for (let i = 0; i < observed.length; i += 1) {
      if (valid[i] === 0) {
        return Number.POSITIVE_INFINITY;
      }
      const d = values[i]! - observed[i]!;
      terms[i] = d * d;
    }
    const total = pairwiseSum(terms);
    return Number.isFinite(total) ? total : Number.POSITIVE_INFINITY;
  }
  const terms: number[] = [];
  const activeWeights: number[] = [];
  for (let i = 0; i < observed.length; i += 1) {
    const w = weights === undefined ? 1 : weights[i]!;
    if (w === 0) {
      continue;
    }
    if (valid[i] === 0) {
      return Number.POSITIVE_INFINITY;
    }
    if (customLoss !== null) {
      const t = customLoss(values[i]!, observed[i]!, w);
      if (typeof t !== 'number') {
        throw new TypeError(
          `rankScalarBatchLoss: custom loss must return a number, got ${typeof t}`
        );
      }
      if (!Number.isFinite(t)) {
        return Number.POSITIVE_INFINITY;
      }
      terms.push(t);
    } else if (resolved !== null) {
      terms.push(w * evalResolvedLossUnweighted(resolved, values[i]!, observed[i]!));
    }
    if (reduction === 'mean') {
      activeWeights.push(w);
    }
  }
  if (terms.length === 0) {
    return Number.POSITIVE_INFINITY;
  }
  const sum = pairwiseSum(terms);
  const total = reduction === 'mean' ? sum / pairwiseSum(activeWeights) : sum;
  return Number.isFinite(total) ? total : Number.POSITIVE_INFINITY;
}

/**
 * Hall / ranking loss for a compiled batch. `'l2'` with weights omitted and
 * `'sum'` reduction is the search's sum of squares (`pairwiseSum` of `d²` over
 * every row); any invalid row, or a non-finite sum, is `+Infinity`. A zero
 * weight drops that row.
 *
 * @internal Used by the search ranker; not the package barrel.
 */
export function rankScalarBatchLoss(
  loss: ScalarLossOption,
  values: Float64Array,
  valid: Uint8Array,
  observed: Float64Array,
  weights?: Float64Array,
  huberDelta: number = HUBER_DELTA,
  reduction: ScalarLossReduction = 'sum'
): number {
  if (typeof loss === 'function') {
    return rankResolvedBatchLoss(null, loss, values, valid, observed, weights, reduction);
  }
  const resolved = resolveBuiltInLoss(loss, huberDelta, 'rankScalarBatchLoss');
  return rankResolvedBatchLoss(resolved, null, values, valid, observed, weights, reduction);
}

function prefix(msg: string): string {
  return `fitScalarParameters: ${msg}`;
}

class EvalBudgetExceeded extends Error {
  constructor() {
    super('fitScalarParameters: evaluation budget reached');
  }
}

/** Options for {@link fitScalarParameters}. */
export interface FitScalarOptions {
  readonly parameters: readonly string[];
  readonly initial?: ArrayLike<number>;
  /**
   * Elementwise loss: any named distance or margin loss (string name, parameterized
   * spec object, or descriptor from {@link huberLoss}, {@link quantileLoss}, etc.),
   * or a custom function `(pred, obs, weight) => number`. Default `'l2'`.
   */
  readonly loss?: ScalarLossOption;
  readonly weights?: Float64Array;
  /** Huber threshold d for loss `'huber'` when not set on a spec object (finite > 0, default 1). */
  readonly huberDelta?: number;
  /** How row losses are aggregated across positively weighted valid rows (`'sum'` or `'mean'`, default `'sum'`). */
  readonly lossReduction?: ScalarLossReduction;
  /**
   * Default: `'nelder-mead'` when a parameter reaches the result only through an
   * operator without a gradient, or through a step argument (`floor(a * x)`,
   * `greater(x, a)`), and for loss `'zero-one'`; else `'lm'` for `'l2'` and
   * `'bfgs'` for the other losses. `'lm'` and `'bfgs'` are a `RangeError` when an
   * operator over a parameter has no gradient.
   */
  readonly algorithm?: 'lm' | 'bfgs' | 'nelder-mead';
  readonly restarts?: number;
  readonly maxIterations?: number;
  /**
   * Maximum number of objective/residual evaluations across all attempts and
   * restarts (finite positive integer >= 1). When reached, fitting stops
   * immediately and returns the best finite point evaluated so far.
   * Default: unbounded.
   */
  readonly maxEvaluations?: number;
  readonly bounds?: readonly (readonly [number, number])[];
  readonly rng?: SeededRng;
  /**
   * How the partial derivatives are calculated: `'forward'` (default) or `'reverse'`,
   * which pays from about three parameters. The two agree up to rounding, so a fit can
   * end at a slightly different point.
   */
  readonly autodiff?: ScalarAutodiffMode;
}

/** Result of {@link fitScalarParameters}. */
export interface FitScalarResult {
  readonly parameters: Float64Array;
  readonly loss: number;
  readonly converged: boolean;
  readonly evaluations: number;
  readonly validRows: number;
  readonly standardErrors: Float64Array | null;
}

function isFiniteBound(v: number): boolean {
  return Number.isFinite(v);
}

function isFixedBound(lo: number, hi: number): boolean {
  return isFiniteBound(lo) && isFiniteBound(hi) && lo === hi;
}

function nudgeInterior(x: number, lo: number, hi: number): number {
  if (isFiniteBound(lo) && isFiniteBound(hi)) {
    const width = hi - lo;
    const scale = Number.isFinite(width) ? width : Math.max(Math.abs(lo), Math.abs(hi));
    const eps = Math.min(width / 4, 1e-8 * Math.max(1, scale));
    return Math.min(hi - eps, Math.max(lo + eps, x));
  }
  if (isFiniteBound(lo) && !isFiniteBound(hi)) {
    const interior = lo + 1e-8 * Math.max(1, Math.abs(lo));
    return Math.max(Number.isFinite(interior) ? interior : lo, x);
  }
  if (!isFiniteBound(lo) && isFiniteBound(hi)) {
    const interior = hi - 1e-8 * Math.max(1, Math.abs(hi));
    return Math.min(Number.isFinite(interior) ? interior : hi, x);
  }
  return x;
}

function xToZ(x: number, lo: number, hi: number): number {
  if (isFiniteBound(lo) && isFiniteBound(hi)) {
    const width = hi - lo;
    const t = Number.isFinite(width) ? (x - lo) / width : (x / 2 - lo / 2) / (hi / 2 - lo / 2);
    const clamped = Math.min(1 - 1e-15, Math.max(1e-15, t));
    return Math.log(clamped / (1 - clamped));
  }
  if (isFiniteBound(lo) && !isFiniteBound(hi)) {
    return Math.log(Math.max(x - lo, 1e-300));
  }
  if (!isFiniteBound(lo) && isFiniteBound(hi)) {
    return Math.log(Math.max(hi - x, 1e-300));
  }
  return x;
}

function zToX(z: number, lo: number, hi: number): number {
  if (isFiniteBound(lo) && isFiniteBound(hi)) {
    const s = 1 / (1 + Math.exp(-z));
    const width = hi - lo;
    return Number.isFinite(width) ? Math.min(hi, lo + width * s) : lo * (1 - s) + hi * s;
  }
  if (isFiniteBound(lo) && !isFiniteBound(hi)) {
    return lo + Math.exp(z);
  }
  if (!isFiniteBound(lo) && isFiniteBound(hi)) {
    return hi - Math.exp(z);
  }
  return z;
}

function dxDz(_x: number, z: number, lo: number, hi: number): number {
  if (isFiniteBound(lo) && isFiniteBound(hi)) {
    const ez = Math.exp(-z);
    const denom = (1 + ez) ** 2;
    const width = hi - lo;
    if (Number.isFinite(width)) return (width * ez) / denom;
    const s = 1 / (1 + Math.exp(-Math.abs(z)));
    const derivative = s * s * Math.exp(-Math.abs(z));
    return hi * derivative - lo * derivative;
  }
  if (isFiniteBound(lo) && !isFiniteBound(hi)) {
    return Math.exp(z);
  }
  if (!isFiniteBound(lo) && isFiniteBound(hi)) {
    return -Math.exp(z);
  }
  return 1;
}

// Classify the expression in the free parameters. Calls and powers are
// treated conservatively whenever they depend on a free parameter.
function parameterDegree(node: ScalarNode, free: ReadonlySet<string>): number {
  switch (node.kind) {
    case 'number':
      return 0;
    case 'symbol':
      return free.has(node.name) ? 1 : 0;
    case 'call':
      return parameterDegree(node.arg, free) === 0 ? 0 : Infinity;
    case 'op': {
      const degrees = node.args.map((child) => parameterDegree(child, free));
      if (node.op === '+') return Math.max(...degrees);
      if (node.op === '*') return degrees.reduce((sum, degree) => sum + degree, 0);
      return degrees.every((degree) => degree === 0) ? 0 : Infinity;
    }
  }
}

function sameParams(a: ArrayLike<number>, b: ArrayLike<number>): boolean {
  if (a.length !== b.length) {
    return false;
  }
  for (let i = 0; i < a.length; i++) {
    if (!Object.is(a[i], b[i])) {
      return false;
    }
  }
  return true;
}

/**
 * Fit free parameters of a scalar expression to observed data.
 *
 * @example
 * ```ts
 * import { fitScalarParameters, scalar } from '@danielsimonjr/mathts-functions';
 * const node = scalar.op('*', [scalar.symbol('a'), scalar.symbol('x')]);
 * const x = new Float64Array([1, 2, 3]);
 * const y = new Float64Array([2, 4, 6]);
 * const { parameters } = fitScalarParameters(node, [x], y, ['x'], {
 *   parameters: ['a'],
 *   restarts: 0,
 * });
 * parameters[0]; // 2
 * ```
 */
export function fitScalarParameters(
  node: ScalarNode,
  columns: readonly Float64Array[],
  observed: Float64Array,
  variables: readonly string[],
  options: FitScalarOptions
): FitScalarResult {
  const paramNames = options.parameters;
  const p = paramNames.length;
  const huberDelta = options.huberDelta ?? HUBER_DELTA;
  if (typeof huberDelta !== 'number' || !Number.isFinite(huberDelta) || huberDelta <= 0) {
    throw new RangeError(prefix('huberDelta must be a finite number > 0'));
  }

  const lossReduction = options.lossReduction ?? 'sum';
  if (lossReduction !== 'sum' && lossReduction !== 'mean') {
    throw new RangeError(
      prefix(`lossReduction must be 'sum' or 'mean', got '${String(lossReduction)}'`)
    );
  }

  const lossOpt = options.loss ?? 'l2';
  const customLoss = typeof lossOpt === 'function' ? lossOpt : null;
  const resolvedLoss =
    customLoss !== null ? null : resolveBuiltInLoss(lossOpt, huberDelta, 'fitScalarParameters');
  const isL2 = resolvedLoss !== null && resolvedLoss.name === 'l2';
  const isL1 = resolvedLoss !== null && resolvedLoss.name === 'l1';
  const isHuber = resolvedLoss !== null && resolvedLoss.name === 'huber';
  const isZeroOne = resolvedLoss !== null && resolvedLoss.name === 'zero-one';

  const barriers = derivativeBarriers(node, paramNames);
  const derivativeFree =
    isZeroOne || barriers.gradientless !== undefined || barriers.step !== undefined;
  const algorithm = options.algorithm ?? (derivativeFree ? 'nelder-mead' : isL2 ? 'lm' : 'bfgs');

  if (algorithm !== 'lm' && algorithm !== 'bfgs' && algorithm !== 'nelder-mead') {
    throw new RangeError(prefix(`unknown algorithm '${String(options.algorithm)}'`));
  }
  if (!isL2 && algorithm === 'lm') {
    throw new RangeError(prefix("'lm' is only valid for loss 'l2'"));
  }
  if (isZeroOne && algorithm === 'bfgs') {
    throw new RangeError(
      prefix("'bfgs' is not valid for non-differentiable loss 'zero-one'; use 'nelder-mead'")
    );
  }

  if (barriers.gradientless !== undefined && algorithm !== 'nelder-mead') {
    throw new RangeError(
      prefix(
        `'${algorithm}' needs a gradient, and operator '${barriers.gradientless}' has none; use 'nelder-mead'`
      )
    );
  }

  const restartsRaw = options.restarts ?? 2;
  if (!Number.isInteger(restartsRaw) || restartsRaw < 0) {
    throw new RangeError(prefix('restarts must be a non-negative integer'));
  }
  const restarts = restartsRaw;
  if (p > 0 && restarts > 0 && options.rng === undefined) {
    throw new TypeError(prefix('rng is required when restarts > 0'));
  }
  const rng = options.rng;

  const maxEvaluations = options.maxEvaluations;
  if (maxEvaluations !== undefined) {
    if (typeof maxEvaluations !== 'number') {
      throw new TypeError(prefix('maxEvaluations must be a positive integer'));
    }
    if (!Number.isInteger(maxEvaluations) || maxEvaluations < 1) {
      throw new RangeError(prefix('maxEvaluations must be a positive integer'));
    }
  }

  if (!(observed instanceof Float64Array)) {
    throw new RangeError(prefix('observed must be a Float64Array'));
  }
  const n = observed.length;
  if (resolvedLoss !== null && resolvedLoss.kind === 'margin') {
    assertMarginTargets(observed, resolvedLoss.name, 'fitScalarParameters');
  }
  if (options.weights !== undefined && !(options.weights instanceof Float64Array)) {
    throw new RangeError(prefix('weights must be a Float64Array when provided'));
  }
  if (options.weights !== undefined && options.weights.length !== n) {
    throw new RangeError(prefix('weights length must match observed length'));
  }
  const weights = options.weights;
  if (weights !== undefined) {
    for (let i = 0; i < n; i++) {
      const w = weights[i];
      if (!Number.isFinite(w) || w < 0) {
        throw new RangeError(prefix('weights must be finite and non-negative'));
      }
    }
  }

  if (options.initial !== undefined && options.initial.length !== p) {
    throw new RangeError(prefix('initial length must match parameters length'));
  }
  if (options.bounds !== undefined && options.bounds.length !== p) {
    throw new RangeError(prefix('bounds length must match parameters length'));
  }

  const boundsLo: number[] = new Array(p);
  const boundsHi: number[] = new Array(p);
  const fixed: boolean[] = new Array(p);
  for (let i = 0; i < p; i++) {
    if (options.bounds === undefined) {
      boundsLo[i] = Number.NEGATIVE_INFINITY;
      boundsHi[i] = Number.POSITIVE_INFINITY;
      fixed[i] = false;
    } else {
      const [lo, hi] = options.bounds[i];
      if (!isFiniteBound(lo) && lo !== Number.NEGATIVE_INFINITY) {
        throw new RangeError(prefix('bounds endpoints must be finite or ±Infinity'));
      }
      if (!isFiniteBound(hi) && hi !== Number.POSITIVE_INFINITY) {
        throw new RangeError(prefix('bounds endpoints must be finite or ±Infinity'));
      }
      if (isFiniteBound(lo) && isFiniteBound(hi) && lo > hi) {
        throw new RangeError(prefix('bounds lo must not exceed hi'));
      }
      boundsLo[i] = lo;
      boundsHi[i] = hi;
      fixed[i] = isFixedBound(lo, hi);
    }
  }

  const xBase = new Float64Array(p);
  for (let i = 0; i < p; i++) {
    const v = options.initial !== undefined ? Number(options.initial[i]) : 1;
    if (!Number.isFinite(v)) {
      throw new RangeError(prefix('initial values must be finite'));
    }
    xBase[i] = v;
  }

  for (let i = 0; i < p; i++) {
    if (fixed[i]) {
      xBase[i] = boundsLo[i];
    } else if (options.bounds !== undefined) {
      xBase[i] = nudgeInterior(xBase[i], boundsLo[i], boundsHi[i]);
    }
  }

  const compiled =
    barriers.gradientless === undefined
      ? compileScalarGradient(node, {
          variables,
          parameters: paramNames,
          autodiff: options.autodiff,
        })
      : withoutGradient(compileScalar(node, { variables, parameters: paramNames }));

  type EvalBatch = { values: Float64Array; grad: Float64Array; valid: Uint8Array };
  const valuesBuf = new Float64Array(n);
  const gradBuf = new Float64Array(n * p);
  let evaluations = 0;
  let cacheKey: Float64Array | null = null;
  let cacheVal: EvalBatch | null = null;

  function evaluateAt(x: ArrayLike<number>): EvalBatch {
    if (cacheVal !== null && cacheKey !== null && sameParams(x, cacheKey)) {
      return cacheVal;
    }
    if (maxEvaluations !== undefined && evaluations >= maxEvaluations) {
      throw new EvalBudgetExceeded();
    }
    evaluations++;
    const batch = compiled.evaluate(columns, x, { values: valuesBuf, grad: gradBuf });
    cacheKey = Float64Array.from(x);
    cacheVal = {
      values: Float64Array.from(batch.values),
      grad: Float64Array.from(batch.grad),
      valid: Uint8Array.from(batch.valid),
    };
    return cacheVal;
  }

  function rowIncluded(
    row: number,
    batch: { values: Float64Array; valid: Uint8Array },
    atFreeze: boolean,
    frozenValid: boolean
  ): boolean {
    if (!atFreeze) {
      return frozenValid;
    }
    if (batch.valid[row] !== 1) {
      return false;
    }
    const pred = batch.values[row];
    if (!Number.isFinite(pred)) {
      return false;
    }
    const obs = observed[row];
    if (!Number.isFinite(obs)) {
      return false;
    }
    if (weights !== undefined) {
      const w = weights[row];
      if (!Number.isFinite(w)) {
        throw new RangeError(prefix('weights must be finite'));
      }
      if (w < 0) {
        throw new RangeError(prefix('weights must be non-negative'));
      }
      if (w === 0) {
        return false;
      }
    }
    return true;
  }

  const freezeBatch = evaluateAt(xBase);
  const frozenRows: number[] = [];
  for (let i = 0; i < n; i++) {
    if (rowIncluded(i, freezeBatch, true, true)) {
      frozenRows.push(i);
    }
  }
  const m = frozenRows.length;
  if (m === 0) {
    throw new RangeError(prefix('no valid rows to fit'));
  }

  const freeIdx: number[] = [];
  for (let i = 0; i < p; i++) {
    if (!fixed[i]) {
      freeIdx.push(i);
    }
  }
  const pFree = freeIdx.length;

  const frozenWeightSum =
    weights === undefined ? m : pairwiseSum(frozenRows.map((row) => weights[row]!));

  if (p === 0) {
    const loss = computeLoss(freezeBatch, frozenRows, weights, true);
    return {
      parameters: new Float64Array(0),
      loss,
      converged: true,
      evaluations,
      validRows: m,
      standardErrors: null,
    };
  }

  if (pFree === 0) {
    const loss = computeLoss(freezeBatch, frozenRows, weights, true);
    const se = isL2 && m >= 1 ? new Float64Array(p) : null;
    return {
      parameters: Float64Array.from(xBase),
      loss,
      converged: true,
      evaluations,
      validRows: m,
      standardErrors: se,
    };
  }

  function rowActive(row: number, batch: { values: Float64Array; valid: Uint8Array }): boolean {
    if (batch.valid[row] !== 1) {
      return false;
    }
    const pred = batch.values[row];
    return Number.isFinite(pred);
  }

  function sqrtW(row: number): number {
    return weights === undefined ? 1 : Math.sqrt(weights[row]);
  }

  function wAt(row: number): number {
    return weights === undefined ? 1 : weights[row];
  }

  function computeLoss(
    batch: { values: Float64Array; valid: Uint8Array },
    rows: number[],
    wts: Float64Array | undefined,
    strictFreeze: boolean
  ): number {
    if (isL2) {
      const rVec: number[] = [];
      const wVec: number[] = [];
      for (const row of rows) {
        if (!rowActive(row, batch)) {
          if (strictFreeze) {
            continue;
          }
          return Number.POSITIVE_INFINITY;
        }
        rVec.push(sqrtW(row) * (batch.values[row] - observed[row]));
        if (lossReduction === 'mean') {
          wVec.push(wAt(row));
        }
      }
      if (rVec.length === 0) {
        return Number.POSITIVE_INFINITY;
      }
      const total = pairwiseDot(rVec, rVec);
      return lossReduction === 'mean' ? total / pairwiseSum(wVec) : total;
    }
    const terms: number[] = [];
    const wVec: number[] = [];
    for (const row of rows) {
      if (!rowActive(row, batch)) {
        if (strictFreeze) {
          continue;
        }
        return Number.POSITIVE_INFINITY;
      }
      const pred = batch.values[row];
      const obs = observed[row];
      const w = wts === undefined ? 1 : wts[row];
      if (resolvedLoss !== null) {
        terms.push(w * evalResolvedLossUnweighted(resolvedLoss, pred, obs));
      } else if (customLoss !== null) {
        const t = customLoss(pred, obs, w);
        if (typeof t !== 'number') {
          throw new TypeError(prefix(`custom loss must return a number, got ${typeof t}`));
        }
        if (!Number.isFinite(t)) {
          throw new RangeError(prefix('custom loss returned a non-finite value'));
        }
        terms.push(t);
      }
      if (lossReduction === 'mean') {
        wVec.push(w);
      }
    }
    if (terms.length === 0) {
      return Number.POSITIVE_INFINITY;
    }
    const total = pairwiseSum(terms);
    return lossReduction === 'mean' ? total / pairwiseSum(wVec) : total;
  }

  function buildLmResiduals(batch: EvalBatch): number[] {
    const r = new Array<number>(m);
    for (let j = 0; j < m; j++) {
      const row = frozenRows[j];
      if (!rowActive(row, batch)) {
        r[j] = INVALID_ROW_PENALTY;
      } else {
        const pred = batch.values[row];
        r[j] = sqrtW(row) * (pred - observed[row]);
      }
    }
    return r;
  }

  function buildJacobianColumns(
    x: number[],
    batch: EvalBatch,
    inZ: boolean,
    zVec: number[] | null
  ): number[][] {
    const cols: number[][] = freeIdx.map(() => new Array<number>(m).fill(0));
    for (let j = 0; j < m; j++) {
      const row = frozenRows[j];
      if (!rowActive(row, batch)) {
        continue;
      }
      const sw = sqrtW(row);
      for (let fi = 0; fi < freeIdx.length; fi++) {
        const pi = freeIdx[fi];
        const dPred = batch.grad[row * p + pi];
        if (!Number.isFinite(dPred)) {
          cols[fi][j] = Number.NaN;
          continue;
        }
        let dX = sw * dPred;
        if (inZ && zVec) {
          dX *= dxDz(x[pi], zVec[fi], boundsLo[pi], boundsHi[pi]);
        }
        cols[fi][j] = dX;
      }
    }
    return cols;
  }

  function jacobianMatrix(cols: number[][]): number[][] {
    const J: number[][] = new Array(m);
    for (let i = 0; i < m; i++) {
      J[i] = cols.map((col) => col[i]);
    }
    return J;
  }

  function scaledJacobian(cols: number[][]) {
    const scales = cols.map((col) => powerOfTwoScaleOf(col));
    return { J: jacobianMatrix(cols.map((col, i) => divideByScale(col, scales[i]))), scales };
  }

  let bestX = Float64Array.from(xBase);
  let bestLoss = computeLoss(freezeBatch, frozenRows, weights, true);
  let bestBatch: EvalBatch = freezeBatch;
  let bestConverged = pFree === 0;

  function withinBounds(x: ArrayLike<number>): boolean {
    for (let i = 0; i < p; i++) {
      const v = x[i];
      if (!Number.isFinite(v) || v < boundsLo[i] || v > boundsHi[i]) {
        return false;
      }
    }
    return true;
  }

  function noteEvaluated(x: ArrayLike<number>, batch: EvalBatch, loss: number): void {
    if (
      maxEvaluations !== undefined &&
      Number.isFinite(loss) &&
      loss < bestLoss &&
      withinBounds(x)
    ) {
      bestLoss = loss;
      bestX = Float64Array.from(x);
      bestBatch = batch;
      bestConverged = false;
    }
  }

  /**
   * One undamped GLS step from the least-squares problem J Δx = -r.
   * Returns null if a frozen row is inactive or the step is nonfinite.
   */
  function glsStep(
    x: Float64Array,
    precomputedBatch?: EvalBatch
  ): { x: Float64Array<ArrayBuffer>; loss: number; batch: EvalBatch } | null {
    const batch = precomputedBatch ?? evaluateAt(x);
    const rVec = new Array<number>(m);
    for (let j = 0; j < m; j++) {
      const row = frozenRows[j];
      if (!rowActive(row, batch)) {
        return null;
      }
      rVec[j] = sqrtW(row) * (batch.values[row] - observed[row]);
    }
    const cols = buildJacobianColumns(Array.from(x), batch, false, null);
    if (cols.some((col) => col.some((x) => !Number.isFinite(x)))) return null;
    if (rVec.some((r) => !Number.isFinite(r))) return null;
    const { J, scales } = scaledJacobian(cols);
    const correction = lstsq(J, rVec);
    const xNew = new Float64Array(x.length);
    xNew.set(x);
    for (let fi = 0; fi < pFree; fi++) {
      const step = -correction[fi] / scales[fi];
      if (!Number.isFinite(step)) {
        return null;
      }
      xNew[freeIdx[fi]] += step;
    }
    if (options.bounds !== undefined) {
      for (const pi of freeIdx) {
        xNew[pi] = nudgeInterior(xNew[pi], boundsLo[pi], boundsHi[pi]);
      }
    }
    const batchNew = evaluateAt(xNew);
    const lossNew = computeLoss(batchNew, frozenRows, weights, false);
    if (!Number.isFinite(lossNew)) {
      return null;
    }
    return { x: xNew, loss: lossNew, batch: batchNew };
  }

  function gradL2(x: number[], batch: EvalBatch): number[] {
    const rVec = new Array<number>(m);
    for (let j = 0; j < m; j++) {
      const row = frozenRows[j];
      if (!rowActive(row, batch)) {
        return freeIdx.map(() => Number.POSITIVE_INFINITY);
      }
      const pred = batch.values[row];
      rVec[j] = sqrtW(row) * (pred - observed[row]);
    }
    const cols = buildJacobianColumns(x, batch, false, null);
    return cols.map((col) => {
      if (col.some((v) => !Number.isFinite(v))) {
        return Number.POSITIVE_INFINITY;
      }
      const raw = 2 * pairwiseDot(rVec, col);
      return lossReduction === 'mean' ? raw / frozenWeightSum : raw;
    });
  }

  function projectRowWeightsToGrad(batch: EvalBatch, ws: readonly number[]): number[] {
    const mRows = frozenRows.length;
    const g = new Array<number>(freeIdx.length);
    for (let fi = 0; fi < freeIdx.length; fi++) {
      const pi = freeIdx[fi];
      const terms: number[] = [];
      for (let j = 0; j < mRows; j++) {
        const row = frozenRows[j];
        const dPred = batch.grad[row * p + pi];
        if (!Number.isFinite(dPred)) {
          return freeIdx.map(() => Number.POSITIVE_INFINITY);
        }
        terms.push(ws[j] * dPred);
      }
      const raw = pairwiseSum(terms);
      g[fi] = lossReduction === 'mean' ? raw / frozenWeightSum : raw;
    }
    return g;
  }

  function gradRobust(
    _x: number[],
    batch: EvalBatch,
    loss: 'l1' | 'huber',
    delta: number
  ): number[] {
    const mRows = frozenRows.length;
    const r = new Array<number>(mRows);
    const ws = new Array<number>(mRows);
    for (let j = 0; j < mRows; j++) {
      const row = frozenRows[j];
      if (!rowActive(row, batch)) {
        return freeIdx.map(() => Number.POSITIVE_INFINITY);
      }
      r[j] = batch.values[row] - observed[row];
    }
    if (loss === 'l1') {
      for (let j = 0; j < mRows; j++) {
        const row = frozenRows[j];
        ws[j] = wAt(row) * (r[j] === 0 ? 0 : Math.sign(r[j]));
      }
    } else {
      for (let j = 0; j < mRows; j++) {
        const row = frozenRows[j];
        ws[j] = wAt(row) * Math.max(-delta, Math.min(delta, r[j]));
      }
    }
    return projectRowWeightsToGrad(batch, ws);
  }

  function gradResolvedLoss(batch: EvalBatch, loss: ResolvedBuiltInLoss): number[] {
    const mRows = frozenRows.length;
    const ws = new Array<number>(mRows);
    for (let j = 0; j < mRows; j++) {
      const row = frozenRows[j];
      if (!rowActive(row, batch)) {
        return freeIdx.map(() => Number.POSITIVE_INFINITY);
      }
      const dLoss = evalResolvedLossDerivUnweighted(loss, batch.values[row], observed[row]);
      if (!Number.isFinite(dLoss)) {
        return freeIdx.map(() => Number.POSITIVE_INFINITY);
      }
      ws[j] = wAt(row) * dLoss;
    }
    return projectRowWeightsToGrad(batch, ws);
  }

  function scatterFreeGrad(gFree: number[]): number[] {
    const gFull = new Array<number>(p).fill(0);
    for (let fi = 0; fi < freeIdx.length; fi++) {
      gFull[freeIdx[fi]] = gFree[fi];
    }
    return gFull;
  }

  function xFromFreeZ(z: number[]): Float64Array {
    const x = Float64Array.from(xBase);
    for (let fi = 0; fi < freeIdx.length; fi++) {
      const pi = freeIdx[fi];
      x[pi] = zToX(z[fi], boundsLo[pi], boundsHi[pi]);
    }
    return x;
  }

  function perturbStart(base: Float64Array, attempt: number): Float64Array {
    if (attempt === 0) {
      return Float64Array.from(base);
    }
    const out = Float64Array.from(base);
    for (const pi of freeIdx) {
      const initial = base[pi];
      const sign = rng!.next() < 0.5 ? -1 : 1;
      const mag = Math.exp((rng!.next() * 2 - 1) * Math.LN10);
      const scale = initial === 0 ? 1 : Math.abs(initial);
      out[pi] = sign * mag * scale;
      if (!fixed[pi] && options.bounds !== undefined) {
        out[pi] = nudgeInterior(out[pi], boundsLo[pi], boundsHi[pi]);
      }
    }
    return out;
  }

  function finalizeAttempt(
    xOut: Float64Array,
    converged: boolean
  ): { x: Float64Array; loss: number; batch: EvalBatch; converged: boolean } {
    if (maxEvaluations !== undefined) {
      if (sameParams(xOut, bestX)) {
        return { x: xOut, loss: bestLoss, batch: bestBatch, converged };
      }
      if (evaluations >= maxEvaluations) {
        return { x: xOut, loss: Number.POSITIVE_INFINITY, batch: bestBatch, converged: false };
      }
    }
    const batch = evaluateAt(xOut);
    const loss = computeLoss(batch, frozenRows, weights, false);
    noteEvaluated(xOut, batch, loss);
    return { x: xOut, loss, batch, converged };
  }

  function runAttempt(startX: Float64Array): {
    x: Float64Array;
    loss: number;
    batch: EvalBatch;
    converged: boolean;
  } {
    const maxIter = options.maxIterations;

    if (maxIter === 0) {
      const batch = evaluateAt(startX);
      const loss = computeLoss(batch, frozenRows, weights, false);
      noteEvaluated(startX, batch, loss);
      return { x: startX, loss, batch, converged: false };
    }

    if (algorithm === 'bfgs') {
      const bfgsBounds: [number, number][] = [];
      for (let i = 0; i < p; i++) {
        const lo = boundsLo[i];
        const hi = boundsHi[i];
        bfgsBounds.push([
          isFiniteBound(lo) ? lo : Number.NEGATIVE_INFINITY,
          isFiniteBound(hi) ? hi : Number.POSITIVE_INFINITY,
        ]);
      }
      const x0 = Array.from(startX);
      const huberBfgsScale = isHuber && lossReduction === 'sum' ? 2 : 1;
      const objective = (xv: number[]) => {
        const batch = evaluateAt(xv);
        const l = computeLoss(batch, frozenRows, weights, false);
        noteEvaluated(xv, batch, l);
        // BFGS sees the previous 2x Huber scale (objective and gradient), so its
        // absolute ||g||inf < 1e-8 test and Armijo search follow the same path as
        // before #1600 for the default delta; the reported loss stays standard.
        return huberBfgsScale === 2 ? 2 * l : l;
      };
      const gradFn = isL2
        ? (xv: number[]) => scatterFreeGrad(gradL2(xv, evaluateAt(xv)))
        : isL1
          ? (xv: number[]) => scatterFreeGrad(gradRobust(xv, evaluateAt(xv), 'l1', 0))
          : isHuber && resolvedLoss !== null
            ? (xv: number[]) => {
                const g = scatterFreeGrad(
                  gradRobust(xv, evaluateAt(xv), 'huber', resolvedLoss.param)
                );
                return huberBfgsScale === 2 ? g.map((v) => 2 * v) : g;
              }
            : resolvedLoss !== null && resolvedLoss.differentiable
              ? (xv: number[]) => scatterFreeGrad(gradResolvedLoss(evaluateAt(xv), resolvedLoss))
              : undefined;

      const opts: {
        maxIter?: number;
        bounds?: [number, number][];
        grad?: (x: number[]) => number[];
      } = { bounds: bfgsBounds };
      if (maxIter !== undefined) {
        opts.maxIter = maxIter;
      }
      if (gradFn) {
        opts.grad = gradFn;
      }
      const res = bfgs(objective, x0, opts);
      return finalizeAttempt(Float64Array.from(res.x), res.converged);
    }

    if (algorithm === 'lm') {
      const z0 = freeIdx.map((pi) => xToZ(startX[pi], boundsLo[pi], boundsHi[pi]));
      const residual = (z: number[]) => {
        const xFull = xFromFreeZ(z);
        const batch = evaluateAt(xFull);
        if (maxEvaluations !== undefined) {
          const l = computeLoss(batch, frozenRows, weights, false);
          noteEvaluated(xFull, batch, l);
        }
        return buildLmResiduals(batch);
      };
      const jac = (z: number[]) => {
        const xFull = xFromFreeZ(z);
        const batch = evaluateAt(xFull);
        const cols = buildJacobianColumns(Array.from(xFull), batch, true, z);
        return jacobianMatrix(cols);
      };
      const lmOpts: LMOptions = {
        jacobian: jac,
        tol: 1e-12,
      };
      if (maxIter !== undefined) {
        lmOpts.maxIter = maxIter;
      }
      const lmRes = levenbergMarquardt(residual, z0, lmOpts);
      return finalizeAttempt(xFromFreeZ(lmRes.x), lmRes.converged);
    }

    // nelder-mead
    const z0 = freeIdx.map((pi) => xToZ(startX[pi], boundsLo[pi], boundsHi[pi]));
    const objective = (z: number[]) => {
      const xFull = xFromFreeZ(z);
      const batch = evaluateAt(xFull);
      const l = computeLoss(batch, frozenRows, weights, false);
      noteEvaluated(xFull, batch, l);
      return l;
    };
    const nmOpts: { maxIter?: number; step?: number } = { step: 0.5 };
    if (maxIter !== undefined) {
      nmOpts.maxIter = maxIter;
    }
    const res = nelderMead(objective, z0, nmOpts);
    return finalizeAttempt(xFromFreeZ(res.x), res.converged);
  }

  const attempts = restarts + 1;
  let budgetExhausted = false;

  try {
    for (let attempt = 0; attempt < attempts; attempt++) {
      if (maxEvaluations !== undefined && attempt > 0 && evaluations >= maxEvaluations) {
        budgetExhausted = true;
        break;
      }
      const start = perturbStart(xBase, attempt);
      const { x, loss, batch, converged } = runAttempt(start);
      if (Number.isFinite(loss) && loss < bestLoss) {
        bestLoss = loss;
        bestX = Float64Array.from(x);
        bestBatch = batch;
        bestConverged = converged;
      } else if (converged && loss === bestLoss && sameParams(x, bestX)) {
        bestConverged = true;
      }
    }
  } catch (err) {
    if (err instanceof EvalBudgetExceeded) {
      budgetExhausted = true;
    } else {
      throw err;
    }
  }

  if (!Number.isFinite(bestLoss)) {
    const batch = maxEvaluations !== undefined ? bestBatch : evaluateAt(bestX);
    bestLoss = computeLoss(batch, frozenRows, weights, false);
  }

  // Closed-form GLS update (same (JᵀJ)⁻¹ Jᵀr as standard errors), not a
  // second iterative optimizer. LM's damped float cost test stalls ~1e-11
  // from the real-arithmetic OLS on short weighted linear problems, and can
  // underflow residuals so a step from the LM point does not land on the
  // exact linear fit; one step from the start covers that case. Skip when
  // the caller asked for zero iterations or the evaluation budget was reached.
  if (!budgetExhausted && algorithm === 'lm' && isL2 && pFree > 0 && options.maxIterations !== 0) {
    try {
      const fromBest = glsStep(bestX, maxEvaluations !== undefined ? bestBatch : undefined);
      // The affine, unconstrained QR solve gives the least-squares
      // minimizer even when evaluation rounds its objective slightly above LM's.
      const affine =
        freeIdx.every((pi) => !isFiniteBound(boundsLo[pi]) && !isFiniteBound(boundsHi[pi])) &&
        parameterDegree(node, new Set(freeIdx.map((pi) => paramNames[pi]))) <= 1;
      if (
        fromBest &&
        (fromBest.loss < bestLoss ||
          (affine && fromBest.loss - bestLoss <= Number.EPSILON * bestLoss))
      ) {
        bestX = fromBest.x;
        bestLoss = fromBest.loss;
        bestBatch = fromBest.batch;
      }
      if (maxEvaluations === undefined || evaluations < maxEvaluations) {
        const fromInit = glsStep(xBase, maxEvaluations !== undefined ? freezeBatch : undefined);
        if (fromInit && fromInit.loss < bestLoss) {
          bestX = fromInit.x;
          bestLoss = fromInit.loss;
          bestBatch = fromInit.batch;
        }
      }
    } catch (err) {
      if (!(err instanceof EvalBudgetExceeded)) {
        throw err;
      }
    }
  }

  let standardErrors: Float64Array | null = null;
  if (isL2) {
    if (pFree === 0 && m >= 1) {
      standardErrors = new Float64Array(p);
    } else if (pFree > 0 && m > pFree) {
      const batch = maxEvaluations !== undefined ? bestBatch : evaluateAt(bestX);
      const rVec = new Array<number>(m);
      let ok = true;
      for (let j = 0; j < m; j++) {
        const row = frozenRows[j];
        if (!rowActive(row, batch)) {
          ok = false;
          break;
        }
        const pred = batch.values[row];
        rVec[j] = sqrtW(row) * (pred - observed[row]);
      }
      if (ok) {
        const cols = buildJacobianColumns(Array.from(bestX), batch, false, null);
        const { J, scales } = scaledJacobian(cols);
        if (J.every((row) => row.every(Number.isFinite))) {
          const R = qr(J, { mode: 'reduced' }).R.toArray();
          const cutoff = Number.EPSILON * Math.max(m, pFree) * Math.sqrt(m);
          if (R.every((row, i) => Math.abs(row[i]) > cutoff)) {
            const residualScale = powerOfTwoScaleOf(rVec);
            const standardDeviation =
              residualScale * (norm2(divideByScale(rVec, residualScale)) / Math.sqrt(m - pFree));
            const errors = new Float64Array(p);
            for (let i = 0; i < pFree; i++) {
              // Row i of R^-1, from forward substitution with the transpose of R.
              const inverseRow = new Array<number>(pFree).fill(0);
              for (let j = i; j < pFree; j++) {
                let value = j === i ? 1 : 0;
                for (let k = i; k < j; k++) value -= R[k][j] * inverseRow[k];
                inverseRow[j] = value / R[j][j];
              }
              errors[freeIdx[i]] = standardDeviation * (norm2(inverseRow) / scales[i]);
            }
            if (errors.every(Number.isFinite)) standardErrors = errors;
          }
        }
      }
    }
  }

  return {
    parameters: bestX,
    loss: bestLoss,
    converged: bestConverged,
    evaluations,
    validRows: m,
    standardErrors,
  };
}

/** A value-only evaluator in the shape of a gradient evaluator: every partial is `NaN`. */
function withoutGradient(compiled: CompiledScalar): CompiledScalarGradient {
  return {
    variables: compiled.variables,
    parameters: compiled.parameters,
    evaluate(columns, params, out) {
      const batch = compiled.evaluate(columns, params, out?.values);
      const grad = out?.grad ?? new Float64Array(batch.values.length * params.length);
      return { ...batch, grad: grad.fill(Number.NaN) };
    },
  };
}

/**
 * Fits a parameter vector against a full-objective scalar callback (used by
 * {@link searchScalars} for `lossFunction` and `lossFunctionExpression` refits).
 *
 * @internal Used by `scalar-search.ts`; not on the package barrel.
 */
export function fitScalarObjective(
  objective: (params: Float64Array) => number,
  options: {
    readonly initial: Float64Array;
    readonly bounds?: readonly (readonly [number, number])[];
    readonly algorithm?: 'bfgs' | 'nelder-mead';
    readonly restarts: number;
    readonly maxIterations: number;
    readonly maxEvaluations?: number;
    readonly rng: SeededRng;
  }
): { readonly parameters: Float64Array; readonly loss: number; readonly evaluations: number } {
  const p = options.initial.length;
  const maxEvaluations = options.maxEvaluations;
  let evaluations = 0;

  const evalSafe = (x: Float64Array): number => {
    if (maxEvaluations !== undefined && evaluations >= maxEvaluations) {
      throw new EvalBudgetExceeded();
    }
    evaluations += 1;
    const v = objective(x);
    return Number.isFinite(v) ? v : Number.POSITIVE_INFINITY;
  };

  if (p === 0) {
    const empty = new Float64Array(0);
    return { parameters: empty, loss: evalSafe(empty), evaluations };
  }

  const boundsLo: number[] = new Array(p);
  const boundsHi: number[] = new Array(p);
  const fixed: boolean[] = new Array(p);
  const freeIdx: number[] = [];
  const xBase = Float64Array.from(options.initial);
  for (let i = 0; i < p; i += 1) {
    if (options.bounds === undefined) {
      boundsLo[i] = Number.NEGATIVE_INFINITY;
      boundsHi[i] = Number.POSITIVE_INFINITY;
      fixed[i] = false;
    } else {
      const [lo, hi] = options.bounds[i]!;
      boundsLo[i] = lo;
      boundsHi[i] = hi;
      fixed[i] = isFixedBound(lo, hi);
    }
    if (fixed[i]) {
      xBase[i] = boundsLo[i]!;
    } else {
      freeIdx.push(i);
      if (options.bounds !== undefined) {
        xBase[i] = nudgeInterior(xBase[i]!, boundsLo[i]!, boundsHi[i]!);
      }
    }
  }

  let bestX = Float64Array.from(xBase);
  let bestLoss = evalSafe(xBase);

  if (freeIdx.length === 0 || options.maxIterations === 0) {
    return { parameters: bestX, loss: bestLoss, evaluations };
  }

  const notePoint = (x: Float64Array, loss: number): void => {
    if (Number.isFinite(loss) && loss < bestLoss) {
      bestLoss = loss;
      bestX = Float64Array.from(x);
    }
  };

  const xFromFreeZ = (z: number[]): Float64Array => {
    const x = Float64Array.from(xBase);
    for (let fi = 0; fi < freeIdx.length; fi += 1) {
      const pi = freeIdx[fi]!;
      x[pi] = zToX(z[fi]!, boundsLo[pi]!, boundsHi[pi]!);
    }
    return x;
  };

  const algo = options.algorithm ?? 'bfgs';
  const attempts = options.restarts + 1;
  try {
    for (let attempt = 0; attempt < attempts; attempt += 1) {
      if (maxEvaluations !== undefined && attempt > 0 && evaluations >= maxEvaluations) {
        break;
      }
      const start = Float64Array.from(xBase);
      if (attempt > 0) {
        for (const pi of freeIdx) {
          const baseVal = xBase[pi]!;
          const sign = options.rng.next() < 0.5 ? -1 : 1;
          const mag = Math.exp((options.rng.next() * 2 - 1) * Math.LN10);
          const scale = baseVal === 0 ? 1 : Math.abs(baseVal);
          start[pi] = sign * mag * scale;
          if (options.bounds !== undefined) {
            start[pi] = nudgeInterior(start[pi]!, boundsLo[pi]!, boundsHi[pi]!);
          }
        }
      }
      if (algo === 'bfgs') {
        const bfgsBounds: [number, number][] = [];
        for (let i = 0; i < p; i += 1) {
          bfgsBounds.push([
            isFiniteBound(boundsLo[i]!) ? boundsLo[i]! : Number.NEGATIVE_INFINITY,
            isFiniteBound(boundsHi[i]!) ? boundsHi[i]! : Number.POSITIVE_INFINITY,
          ]);
        }
        const res = bfgs(
          (xv: number[]) => {
            const arr = Float64Array.from(xv);
            const l = evalSafe(arr);
            notePoint(arr, l);
            return l;
          },
          Array.from(start),
          { maxIter: options.maxIterations, bounds: bfgsBounds }
        );
        const xEnd = Float64Array.from(res.x);
        if (
          !sameParams(xEnd, bestX) &&
          (maxEvaluations === undefined || evaluations < maxEvaluations)
        ) {
          notePoint(xEnd, evalSafe(xEnd));
        }
      } else {
        const z0 = freeIdx.map((pi) => xToZ(start[pi]!, boundsLo[pi]!, boundsHi[pi]!));
        const res = nelderMead(
          (z: number[]) => {
            const xFull = xFromFreeZ(z);
            const l = evalSafe(xFull);
            notePoint(xFull, l);
            return l;
          },
          z0,
          { maxIter: options.maxIterations, step: 0.5 }
        );
        const xEnd = xFromFreeZ(res.x);
        if (
          !sameParams(xEnd, bestX) &&
          (maxEvaluations === undefined || evaluations < maxEvaluations)
        ) {
          notePoint(xEnd, evalSafe(xEnd));
        }
      }
    }
  } catch (err) {
    if (!(err instanceof EvalBudgetExceeded)) {
      throw err;
    }
  }

  return { parameters: bestX, loss: bestLoss, evaluations };
}
