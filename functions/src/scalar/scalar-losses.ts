/**
 * Distance and margin loss functions for scalar fitting and symbolic regression,
 * matching LossFunctions.jl (as used by PySR 2.7.3 / SymbolicRegression.jl 2.7.2).
 *
 * Distance losses act on the residual `r = pred - obs`. Margin losses act on the
 * binary-classification agreement `a = obs * pred` for targets `obs ∈ {-1, +1}`.
 *
 * @packageDocumentation
 */

import { isPlainObject } from '../shared/is.js';
import { _onlyKeys } from '../shared/only-keys.js';

/** Default Huber threshold `d` used by both the fitter and the search ranker. */
export const HUBER_DELTA = 1;

/** Distance (regression) loss names, acting on `r = pred - obs`. */
export type DistanceScalarLossName =
  | 'l2'
  | 'l1'
  | 'huber'
  | 'lp'
  | 'epsilon-ins'
  | 'l1-epsilon-ins'
  | 'l2-epsilon-ins'
  | 'log-cosh'
  | 'logit-dist'
  | 'periodic'
  | 'quantile';

/** Binary-classification margin loss names, acting on `a = obs * pred` with `obs ∈ {-1, +1}`. */
export type MarginScalarLossName =
  | 'hinge'
  | 'l1-hinge'
  | 'l2-hinge'
  | 'smoothed-l1-hinge'
  | 'modified-huber'
  | 'perceptron'
  | 'exp'
  | 'sigmoid'
  | 'dwd-margin'
  | 'l2-margin'
  | 'logit-margin'
  | 'zero-one';

/** All named built-in scalar loss identifiers. */
export type NamedScalarLossName = DistanceScalarLossName | MarginScalarLossName;

/** Parameterized loss specification objects matching LossFunctions.jl. */
export type ParameterizedScalarLoss =
  | { readonly name: 'l2' }
  | { readonly name: 'l1' }
  | { readonly name: 'huber'; readonly delta?: number }
  | { readonly name: 'lp'; readonly p?: number }
  | { readonly name: 'epsilon-ins'; readonly eps?: number }
  | { readonly name: 'l1-epsilon-ins'; readonly eps?: number }
  | { readonly name: 'l2-epsilon-ins'; readonly eps?: number }
  | { readonly name: 'log-cosh' }
  | { readonly name: 'logit-dist' }
  | { readonly name: 'periodic'; readonly c?: number }
  | { readonly name: 'quantile'; readonly tau?: number }
  | { readonly name: 'hinge' }
  | { readonly name: 'l1-hinge' }
  | { readonly name: 'l2-hinge' }
  | { readonly name: 'smoothed-l1-hinge'; readonly gamma?: number }
  | { readonly name: 'modified-huber' }
  | { readonly name: 'perceptron' }
  | { readonly name: 'exp' }
  | { readonly name: 'sigmoid' }
  | { readonly name: 'dwd-margin'; readonly q?: number }
  | { readonly name: 'l2-margin' }
  | { readonly name: 'logit-margin' }
  | { readonly name: 'zero-one' };

/**
 * Built-in loss descriptor returned by the LossFunctions.jl constructor helpers
 * (such as {@link huberLoss}, {@link quantileLoss}, or {@link dwdMarginLoss}).
 *
 * Pass directly as `options.loss` to {@link fitScalarParameters} or {@link searchScalars},
 * or evaluate scalar values and derivatives via {@link value} and {@link deriv}.
 */
export interface ScalarLossDescriptor {
  readonly name: NamedScalarLossName;
  readonly kind: 'distance' | 'margin';
  readonly differentiable: boolean;
  /** Evaluates `weight * L(pred, obs)` (default `weight = 1`). */
  value(pred: number, obs: number, weight?: number): number;
  /** Evaluates `weight * ∂L(pred, obs) / ∂pred` (default `weight = 1`). */
  deriv(pred: number, obs: number, weight?: number): number;
}

/**
 * Built-in scalar loss accepted by {@link fitScalarParameters} and {@link searchScalars}:
 * a string loss name, a parameterized specification object, or a {@link ScalarLossDescriptor}.
 */
export type NamedScalarLoss = NamedScalarLossName | ParameterizedScalarLoss | ScalarLossDescriptor;

/** Custom elementwise loss `(pred, obs, weight) => number`. */
export type ElementwiseScalarLossFn = (pred: number, obs: number, weight: number) => number;

/** Any elementwise loss accepted by {@link fitScalarParameters} and {@link searchScalars}. */
export type ScalarLossOption = NamedScalarLoss | ElementwiseScalarLossFn;

/** How elementwise row losses are aggregated across positively weighted valid rows. */
export type ScalarLossReduction = 'sum' | 'mean';

/**
 * Canonical internal representation of a validated built-in loss.
 *
 * @internal Used by `fit-scalar.ts` and `scalar-search.ts`; not on the package barrel.
 */
export interface ResolvedBuiltInLoss {
  readonly name: NamedScalarLossName;
  readonly kind: 'distance' | 'margin';
  readonly differentiable: boolean;
  /** Parameter value (`delta`, `p`, `eps`, `c`, `tau`, `gamma`, or `q`), or `0` when parameterless. */
  readonly param: number;
}

const DESCRIPTOR_CACHE = new WeakMap<object, ResolvedBuiltInLoss>();

function assertPositiveFiniteParam(fnName: string, paramName: string, value: unknown): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fnName}: ${paramName} must be a finite number > 0, got ${typeof value}`);
  }
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`${fnName}: ${paramName} must be a finite number > 0, got ${value}`);
  }
  return value;
}

function assertUnitIntervalParam(fnName: string, paramName: string, value: unknown): number {
  if (typeof value !== 'number') {
    throw new TypeError(
      `${fnName}: ${paramName} must be a finite number in (0, 1), got ${typeof value}`
    );
  }
  if (!Number.isFinite(value) || value <= 0 || value >= 1) {
    throw new RangeError(`${fnName}: ${paramName} must be a finite number in (0, 1), got ${value}`);
  }
  return value;
}

/**
 * Numerically stable `log(cosh(x))` across all finite and infinite real inputs.
 * Uses `log1p(2 * sinh(x / 2)^2)` for `|x| <= 1` to avoid cancellation near zero,
 * and `|x| + log1p(exp(-2 * |x|)) - ln(2)` for `|x| > 1` to avoid overflow.
 */
function logCoshStable(x: number): number {
  if (Number.isNaN(x)) {
    return Number.NaN;
  }
  const ax = Math.abs(x);
  if (ax <= 1) {
    const sh = Math.sinh(0.5 * ax);
    return Math.log1p(2 * sh * sh);
  }
  return ax + Math.log1p(Math.exp(-2 * ax)) - Math.LN2;
}

/**
 * Evaluates a single unweighted built-in loss value `L(pred, obs)` for a resolved loss.
 * Does not check binary targets; callers validate targets once upfront on margin losses.
 *
 * @internal Used by `fit-scalar.ts` and `scalar-search.ts`; not on the package barrel.
 */
export function evalResolvedLossUnweighted(
  loss: ResolvedBuiltInLoss,
  pred: number,
  obs: number
): number {
  if (loss.kind === 'distance') {
    const r = pred - obs;
    if (Number.isNaN(r)) {
      return Number.NaN;
    }
    switch (loss.name) {
      case 'l2':
        return r * r;
      case 'l1':
        return Math.abs(r);
      case 'huber': {
        const d = loss.param;
        const absR = Math.abs(r);
        return absR <= d ? 0.5 * r * r : d * (absR - 0.5 * d);
      }
      case 'lp':
        return Math.abs(r) ** loss.param;
      case 'epsilon-ins':
      case 'l1-epsilon-ins': {
        const excess = Math.abs(r) - loss.param;
        return excess > 0 ? excess : 0;
      }
      case 'l2-epsilon-ins': {
        const excess = Math.abs(r) - loss.param;
        return excess > 0 ? excess * excess : 0;
      }
      case 'log-cosh':
        return logCoshStable(r);
      case 'logit-dist':
        return 2 * logCoshStable(0.5 * r);
      case 'periodic': {
        if (!Number.isFinite(r)) {
          return Number.NaN;
        }
        const s = Math.sin((Math.PI * r) / loss.param);
        return 2 * s * s;
      }
      case 'quantile': {
        if (r === 0) {
          return 0;
        }
        return r > 0 ? (1 - loss.param) * r : -loss.param * r;
      }
      default:
        return Number.NaN;
    }
  }

  const a = obs * pred;
  if (Number.isNaN(a)) {
    return Number.NaN;
  }
  switch (loss.name) {
    case 'hinge':
    case 'l1-hinge':
      return a >= 1 ? 0 : 1 - a;
    case 'l2-hinge': {
      if (a >= 1) {
        return 0;
      }
      const t = 1 - a;
      return t * t;
    }
    case 'smoothed-l1-hinge': {
      const g = loss.param;
      if (a >= 1) {
        return 0;
      }
      if (a >= 1 - g) {
        const t = 1 - a;
        return (0.5 / g) * t * t;
      }
      return 1 - 0.5 * g - a;
    }
    case 'modified-huber': {
      if (a >= 1) {
        return 0;
      }
      if (a >= -1) {
        const t = 1 - a;
        return t * t;
      }
      return -4 * a;
    }
    case 'perceptron':
      return a >= 0 ? 0 : -a;
    case 'exp':
      return Math.exp(-a);
    case 'sigmoid':
      return 2 / (1 + Math.exp(2 * a));
    case 'dwd-margin': {
      const q = loss.param;
      const thresh = q / (q + 1);
      if (a <= thresh) {
        return 1 - a;
      }
      return (thresh / a) ** q / (q + 1);
    }
    case 'l2-margin': {
      const t = 1 - a;
      return t * t;
    }
    case 'logit-margin':
      return a >= 0 ? Math.log1p(Math.exp(-a)) : -a + Math.log1p(Math.exp(a));
    case 'zero-one':
      return a < 0 ? 1 : 0;
    default:
      return Number.NaN;
  }
}

/**
 * Evaluates `∂L(pred, obs) / ∂pred` (unweighted) for a resolved built-in loss.
 *
 * @internal Used by `fit-scalar.ts`; not on the package barrel.
 */
export function evalResolvedLossDerivUnweighted(
  loss: ResolvedBuiltInLoss,
  pred: number,
  obs: number
): number {
  if (loss.kind === 'distance') {
    const r = pred - obs;
    if (Number.isNaN(r)) {
      return Number.NaN;
    }
    switch (loss.name) {
      case 'l2':
        return 2 * r;
      case 'l1':
        return r === 0 ? 0 : Math.sign(r);
      case 'huber': {
        const d = loss.param;
        return Math.max(-d, Math.min(d, r));
      }
      case 'lp': {
        if (r === 0) {
          return 0;
        }
        return loss.param * Math.sign(r) * Math.abs(r) ** (loss.param - 1);
      }
      case 'epsilon-ins':
      case 'l1-epsilon-ins':
        return Math.abs(r) <= loss.param ? 0 : Math.sign(r);
      case 'l2-epsilon-ins': {
        const absR = Math.abs(r);
        return absR <= loss.param ? 0 : 2 * Math.sign(r) * (absR - loss.param);
      }
      case 'log-cosh':
        return Math.tanh(r);
      case 'logit-dist':
        return Math.tanh(0.5 * r);
      case 'periodic': {
        const k = (2 * Math.PI) / loss.param;
        return k * Math.sin(k * r);
      }
      case 'quantile': {
        if (r === 0) {
          return 0;
        }
        return r > 0 ? 1 - loss.param : -loss.param;
      }
      default:
        return Number.NaN;
    }
  }

  const a = obs * pred;
  if (Number.isNaN(a)) {
    return Number.NaN;
  }
  let dMargin: number;
  switch (loss.name) {
    case 'hinge':
    case 'l1-hinge':
      dMargin = a >= 1 ? 0 : -1;
      break;
    case 'l2-hinge':
      dMargin = a >= 1 ? 0 : 2 * (a - 1);
      break;
    case 'smoothed-l1-hinge': {
      const g = loss.param;
      if (a >= 1) {
        dMargin = 0;
      } else if (a >= 1 - g) {
        dMargin = (a - 1) / g;
      } else {
        dMargin = -1;
      }
      break;
    }
    case 'modified-huber':
      if (a >= 1) {
        dMargin = 0;
      } else if (a >= -1) {
        dMargin = 2 * (a - 1);
      } else {
        dMargin = -4;
      }
      break;
    case 'perceptron':
      dMargin = a >= 0 ? 0 : -1;
      break;
    case 'exp':
      dMargin = -Math.exp(-a);
      break;
    case 'sigmoid': {
      const e = Math.exp(-2 * Math.abs(a));
      if (e === 0) {
        dMargin = 0;
      } else {
        const denom = 1 + e;
        dMargin = (-4 * e) / (denom * denom);
      }
      break;
    }
    case 'dwd-margin': {
      const q = loss.param;
      const thresh = q / (q + 1);
      dMargin = a <= thresh ? -1 : -((thresh / a) ** (q + 1));
      break;
    }
    case 'l2-margin':
      dMargin = 2 * (a - 1);
      break;
    case 'logit-margin': {
      if (a >= 0) {
        const e = Math.exp(-a);
        dMargin = e === 0 ? 0 : -e / (1 + e);
      } else {
        dMargin = -1 / (1 + Math.exp(a));
      }
      break;
    }
    case 'zero-one':
      dMargin = 0;
      break;
    default:
      dMargin = Number.NaN;
  }
  const prod = obs * dMargin;
  return Object.is(prod, -0) ? 0 : prod;
}

/**
 * Validates that every entry of `observed` is `-1` or `+1` when using a margin loss.
 *
 * @internal Used by `fit-scalar.ts` and `scalar-search.ts`; not on the package barrel.
 */
export function assertMarginTargets(
  observed: Float64Array,
  lossName: NamedScalarLossName,
  caller: string
): void {
  for (let i = 0; i < observed.length; i += 1) {
    const y = observed[i]!;
    if (y !== -1 && y !== 1) {
      throw new RangeError(
        `${caller}: margin loss '${lossName}' requires observed targets in {-1, +1}, got observed[${i}] = ${y}`
      );
    }
  }
}

function makeDescriptor(
  resolved: ResolvedBuiltInLoss,
  extraFields: Readonly<Record<string, number>> = {}
): ScalarLossDescriptor {
  const checkScalarArgs = (pred: number, obs: number, weight: number): boolean => {
    if (typeof pred !== 'number' || typeof obs !== 'number' || typeof weight !== 'number') {
      throw new TypeError(`${resolved.name}: pred, obs, and weight must be numbers`);
    }
    if (Number.isNaN(pred) || Number.isNaN(obs) || Number.isNaN(weight)) {
      return false;
    }
    if (resolved.kind === 'margin' && obs !== -1 && obs !== 1) {
      throw new RangeError(`${resolved.name}: margin loss target obs must be -1 or +1, got ${obs}`);
    }
    return true;
  };

  const descriptor: ScalarLossDescriptor = {
    name: resolved.name,
    kind: resolved.kind,
    differentiable: resolved.differentiable,
    ...extraFields,
    value(pred: number, obs: number, weight = 1): number {
      if (!checkScalarArgs(pred, obs, weight)) {
        return Number.NaN;
      }
      const out = weight * evalResolvedLossUnweighted(resolved, pred, obs);
      return Object.is(out, -0) ? 0 : out;
    },
    deriv(pred: number, obs: number, weight = 1): number {
      if (!checkScalarArgs(pred, obs, weight)) {
        return Number.NaN;
      }
      const out = weight * evalResolvedLossDerivUnweighted(resolved, pred, obs);
      return Object.is(out, -0) ? 0 : out;
    },
  };
  Object.freeze(descriptor);
  DESCRIPTOR_CACHE.set(descriptor, resolved);
  return descriptor;
}

const KNOWN_LOSS_NAMES = new Set<string>([
  'l2',
  'l1',
  'huber',
  'lp',
  'epsilon-ins',
  'l1-epsilon-ins',
  'l2-epsilon-ins',
  'log-cosh',
  'logit-dist',
  'periodic',
  'quantile',
  'hinge',
  'l1-hinge',
  'l2-hinge',
  'smoothed-l1-hinge',
  'modified-huber',
  'perceptron',
  'exp',
  'sigmoid',
  'dwd-margin',
  'l2-margin',
  'logit-margin',
  'zero-one',
]);

function resolveByNameAndRecord(
  name: string,
  spec: Record<string, unknown> | null,
  huberDelta: number,
  caller: string
): ResolvedBuiltInLoss {
  if (!KNOWN_LOSS_NAMES.has(name)) {
    throw new RangeError(`${caller}: unknown loss '${name}'`);
  }
  const checkKeys = (allowed: readonly string[]): void => {
    if (spec !== null) {
      _onlyKeys(`${caller}: loss`, spec, allowed, RangeError);
    }
  };
  switch (name) {
    case 'l2':
      checkKeys(['name']);
      return { name: 'l2', kind: 'distance', differentiable: true, param: 0 };
    case 'l1':
      checkKeys(['name']);
      return { name: 'l1', kind: 'distance', differentiable: true, param: 0 };
    case 'huber': {
      checkKeys(['name', 'delta']);
      const deltaRaw = spec !== null && spec.delta !== undefined ? spec.delta : huberDelta;
      const delta = assertPositiveFiniteParam(`${caller}: loss 'huber'`, 'delta', deltaRaw);
      return { name: 'huber', kind: 'distance', differentiable: true, param: delta };
    }
    case 'lp': {
      checkKeys(['name', 'p']);
      const pRaw = spec !== null && spec.p !== undefined ? spec.p : 2;
      const p = assertPositiveFiniteParam(`${caller}: loss 'lp'`, 'p', pRaw);
      return { name: 'lp', kind: 'distance', differentiable: true, param: p };
    }
    case 'epsilon-ins':
    case 'l1-epsilon-ins': {
      checkKeys(['name', 'eps']);
      const epsRaw = spec !== null && spec.eps !== undefined ? spec.eps : 1;
      const eps = assertPositiveFiniteParam(`${caller}: loss '${name}'`, 'eps', epsRaw);
      return { name, kind: 'distance', differentiable: true, param: eps };
    }
    case 'l2-epsilon-ins': {
      checkKeys(['name', 'eps']);
      const epsRaw = spec !== null && spec.eps !== undefined ? spec.eps : 1;
      const eps = assertPositiveFiniteParam(`${caller}: loss 'l2-epsilon-ins'`, 'eps', epsRaw);
      return { name: 'l2-epsilon-ins', kind: 'distance', differentiable: true, param: eps };
    }
    case 'log-cosh':
      checkKeys(['name']);
      return { name: 'log-cosh', kind: 'distance', differentiable: true, param: 0 };
    case 'logit-dist':
      checkKeys(['name']);
      return { name: 'logit-dist', kind: 'distance', differentiable: true, param: 0 };
    case 'periodic': {
      checkKeys(['name', 'c']);
      const cRaw = spec !== null && spec.c !== undefined ? spec.c : 1;
      const c = assertPositiveFiniteParam(`${caller}: loss 'periodic'`, 'c', cRaw);
      return { name: 'periodic', kind: 'distance', differentiable: true, param: c };
    }
    case 'quantile': {
      checkKeys(['name', 'tau']);
      const tauRaw = spec !== null && spec.tau !== undefined ? spec.tau : 0.5;
      const tau = assertUnitIntervalParam(`${caller}: loss 'quantile'`, 'tau', tauRaw);
      return { name: 'quantile', kind: 'distance', differentiable: true, param: tau };
    }
    case 'hinge':
    case 'l1-hinge':
      checkKeys(['name']);
      return { name, kind: 'margin', differentiable: true, param: 0 };
    case 'l2-hinge':
      checkKeys(['name']);
      return { name: 'l2-hinge', kind: 'margin', differentiable: true, param: 0 };
    case 'smoothed-l1-hinge': {
      checkKeys(['name', 'gamma']);
      const gammaRaw = spec !== null && spec.gamma !== undefined ? spec.gamma : 1;
      const gamma = assertPositiveFiniteParam(
        `${caller}: loss 'smoothed-l1-hinge'`,
        'gamma',
        gammaRaw
      );
      return { name: 'smoothed-l1-hinge', kind: 'margin', differentiable: true, param: gamma };
    }
    case 'modified-huber':
      checkKeys(['name']);
      return { name: 'modified-huber', kind: 'margin', differentiable: true, param: 0 };
    case 'perceptron':
      checkKeys(['name']);
      return { name: 'perceptron', kind: 'margin', differentiable: true, param: 0 };
    case 'exp':
      checkKeys(['name']);
      return { name: 'exp', kind: 'margin', differentiable: true, param: 0 };
    case 'sigmoid':
      checkKeys(['name']);
      return { name: 'sigmoid', kind: 'margin', differentiable: true, param: 0 };
    case 'dwd-margin': {
      checkKeys(['name', 'q']);
      const qRaw = spec !== null && spec.q !== undefined ? spec.q : 1;
      const q = assertPositiveFiniteParam(`${caller}: loss 'dwd-margin'`, 'q', qRaw);
      return { name: 'dwd-margin', kind: 'margin', differentiable: true, param: q };
    }
    case 'l2-margin':
      checkKeys(['name']);
      return { name: 'l2-margin', kind: 'margin', differentiable: true, param: 0 };
    case 'logit-margin':
      checkKeys(['name']);
      return { name: 'logit-margin', kind: 'margin', differentiable: true, param: 0 };
    case 'zero-one':
      checkKeys(['name']);
      return { name: 'zero-one', kind: 'margin', differentiable: false, param: 0 };
    default:
      throw new RangeError(`${caller}: unknown loss '${name}'`);
  }
}

/**
 * Resolves and validates a built-in loss specification (string, spec object, or descriptor).
 *
 * @internal Used by `fit-scalar.ts` and `scalar-search.ts`; not on the package barrel.
 */
export function resolveBuiltInLoss(
  loss: unknown,
  huberDelta: number,
  caller: string
): ResolvedBuiltInLoss {
  if (typeof loss === 'string') {
    return resolveByNameAndRecord(loss, null, huberDelta, caller);
  }
  if (typeof loss === 'object' && loss !== null) {
    const cached = DESCRIPTOR_CACHE.get(loss);
    if (cached !== undefined) {
      return cached;
    }
    if (!isPlainObject(loss)) {
      throw new TypeError(`${caller}: loss must be a loss name, spec object, or function`);
    }
    if (typeof loss.name !== 'string') {
      throw new TypeError(`${caller}: loss.name must be a string, got ${typeof loss.name}`);
    }
    return resolveByNameAndRecord(loss.name, loss, huberDelta, caller);
  }
  throw new TypeError(
    `${caller}: loss must be a loss name, spec object, or function, got ${typeof loss}`
  );
}

/**
 * Formats a human-readable label for a built-in loss (used in error messages).
 *
 * @internal Used by `fit-scalar.ts` and `scalar-search.ts`; not on the package barrel.
 */
export function describeResolvedLoss(loss: ResolvedBuiltInLoss): string {
  return loss.name;
}

// ---------------------------------------------------------------------------
// Public LossFunctions.jl-compatible loss constructors
// ---------------------------------------------------------------------------

/** Squared distance loss (`LossFunctions.L2DistLoss()`): `L(r) = r²` where `r = pred - obs`. */
export function l2DistLoss(): ScalarLossDescriptor {
  return makeDescriptor({ name: 'l2', kind: 'distance', differentiable: true, param: 0 });
}

/** Absolute distance loss (`LossFunctions.L1DistLoss()`): `L(r) = |r|` where `r = pred - obs`. */
export function l1DistLoss(): ScalarLossDescriptor {
  return makeDescriptor({ name: 'l1', kind: 'distance', differentiable: true, param: 0 });
}

/**
 * Standard Huber loss (`LossFunctions.HuberLoss(delta)`): `0.5 * r²` for `|r| <= delta`,
 * `delta * (|r| - 0.5 * delta)` otherwise, where `r = pred - obs`. Default `delta = 1`.
 */
export function huberLoss(delta = HUBER_DELTA): ScalarLossDescriptor {
  const d = assertPositiveFiniteParam('huberLoss', 'delta', delta);
  return makeDescriptor(
    { name: 'huber', kind: 'distance', differentiable: true, param: d },
    { delta: d }
  );
}

/**
 * `L_p` power absolute distance loss (`LossFunctions.LPDistLoss(p)`): `L(r) = |r|^p` where
 * `r = pred - obs` and `p > 0`. Default `p = 2`.
 */
export function lpDistLoss(p = 2): ScalarLossDescriptor {
  const pv = assertPositiveFiniteParam('lpDistLoss', 'p', p);
  return makeDescriptor(
    { name: 'lp', kind: 'distance', differentiable: true, param: pv },
    { p: pv }
  );
}

/**
 * Linear epsilon-insensitive loss (`LossFunctions.EpsilonInsLoss(eps)`): `max(0, |r| - eps)`
 * where `r = pred - obs` and `eps > 0`. Alias of {@link l1EpsilonInsLoss}. Default `eps = 1`.
 */
export function epsilonInsLoss(eps = 1): ScalarLossDescriptor {
  const e = assertPositiveFiniteParam('epsilonInsLoss', 'eps', eps);
  return makeDescriptor(
    { name: 'epsilon-ins', kind: 'distance', differentiable: true, param: e },
    { eps: e }
  );
}

/**
 * Linear epsilon-insensitive loss (`LossFunctions.L1EpsilonInsLoss(eps)`): `max(0, |r| - eps)`
 * where `r = pred - obs` and `eps > 0`. Default `eps = 1`.
 */
export function l1EpsilonInsLoss(eps = 1): ScalarLossDescriptor {
  const e = assertPositiveFiniteParam('l1EpsilonInsLoss', 'eps', eps);
  return makeDescriptor(
    { name: 'l1-epsilon-ins', kind: 'distance', differentiable: true, param: e },
    { eps: e }
  );
}

/**
 * Quadratic epsilon-insensitive loss (`LossFunctions.L2EpsilonInsLoss(eps)`):
 * `max(0, |r| - eps)²` where `r = pred - obs` and `eps > 0`. Default `eps = 1`.
 */
export function l2EpsilonInsLoss(eps = 1): ScalarLossDescriptor {
  const e = assertPositiveFiniteParam('l2EpsilonInsLoss', 'eps', eps);
  return makeDescriptor(
    { name: 'l2-epsilon-ins', kind: 'distance', differentiable: true, param: e },
    { eps: e }
  );
}

/** Log-cosh distance loss (`LossFunctions.LogCoshLoss()`): `ln(cosh(pred - obs))`. */
export function logCoshLoss(): ScalarLossDescriptor {
  return makeDescriptor({ name: 'log-cosh', kind: 'distance', differentiable: true, param: 0 });
}

/**
 * Distance-based logistic loss (`LossFunctions.LogitDistLoss()`):
 * `-ln(4 * exp(r) / (1 + exp(r))²) = 2 * ln(cosh(r / 2))` where `r = pred - obs`.
 */
export function logitDistLoss(): ScalarLossDescriptor {
  return makeDescriptor({ name: 'logit-dist', kind: 'distance', differentiable: true, param: 0 });
}

/**
 * Periodic circular distance loss (`LossFunctions.PeriodicLoss(c)`):
 * `1 - cos(2π * (pred - obs) / c)` for circumference `c > 0`. Default `c = 1`.
 */
export function periodicLoss(c = 1): ScalarLossDescriptor {
  const circ = assertPositiveFiniteParam('periodicLoss', 'c', c);
  return makeDescriptor(
    { name: 'periodic', kind: 'distance', differentiable: true, param: circ },
    { c: circ }
  );
}

/**
 * Quantile (pinball) loss (`LossFunctions.QuantileLoss(tau)`):
 * `(pred - obs) * ((pred > obs ? 1 : 0) - tau)` for `tau ∈ (0, 1)`. Default `tau = 0.5`.
 */
export function quantileLoss(tau = 0.5): ScalarLossDescriptor {
  const t = assertUnitIntervalParam('quantileLoss', 'tau', tau);
  return makeDescriptor(
    { name: 'quantile', kind: 'distance', differentiable: true, param: t },
    { tau: t }
  );
}

/**
 * Hinge margin loss (`LossFunctions.HingeLoss()`): `max(0, 1 - obs * pred)` for `obs ∈ {-1, +1}`.
 * Alias of {@link l1HingeLoss}.
 */
export function hingeLoss(): ScalarLossDescriptor {
  return makeDescriptor({ name: 'hinge', kind: 'margin', differentiable: true, param: 0 });
}

/** L1 hinge margin loss (`LossFunctions.L1HingeLoss()`): `max(0, 1 - obs * pred)` for `obs ∈ {-1, +1}`. */
export function l1HingeLoss(): ScalarLossDescriptor {
  return makeDescriptor({ name: 'l1-hinge', kind: 'margin', differentiable: true, param: 0 });
}

/** L2 hinge margin loss (`LossFunctions.L2HingeLoss()`): `max(0, 1 - obs * pred)²` for `obs ∈ {-1, +1}`. */
export function l2HingeLoss(): ScalarLossDescriptor {
  return makeDescriptor({ name: 'l2-hinge', kind: 'margin', differentiable: true, param: 0 });
}

/**
 * Smoothed L1 hinge margin loss (`LossFunctions.SmoothedL1HingeLoss(gamma)`):
 * `(0.5 / gamma) * max(0, 1 - a)²` for `a >= 1 - gamma`, `1 - 0.5 * gamma - a` otherwise,
 * where `a = obs * pred`, `obs ∈ {-1, +1}`, and `gamma > 0`. Default `gamma = 1`.
 */
export function smoothedL1HingeLoss(gamma = 1): ScalarLossDescriptor {
  const g = assertPositiveFiniteParam('smoothedL1HingeLoss', 'gamma', gamma);
  return makeDescriptor(
    { name: 'smoothed-l1-hinge', kind: 'margin', differentiable: true, param: g },
    { gamma: g }
  );
}

/**
 * Modified Huber margin loss (`LossFunctions.ModifiedHuberLoss()`):
 * `max(0, 1 - a)²` for `a >= -1`, `-4 * a` otherwise, where `a = obs * pred` and `obs ∈ {-1, +1}`.
 */
export function modifiedHuberLoss(): ScalarLossDescriptor {
  return makeDescriptor({ name: 'modified-huber', kind: 'margin', differentiable: true, param: 0 });
}

/** Perceptron margin loss (`LossFunctions.PerceptronLoss()`): `max(0, -obs * pred)` for `obs ∈ {-1, +1}`. */
export function perceptronLoss(): ScalarLossDescriptor {
  return makeDescriptor({ name: 'perceptron', kind: 'margin', differentiable: true, param: 0 });
}

/** Exponential margin loss (`LossFunctions.ExpLoss()`): `exp(-obs * pred)` for `obs ∈ {-1, +1}`. */
export function expLoss(): ScalarLossDescriptor {
  return makeDescriptor({ name: 'exp', kind: 'margin', differentiable: true, param: 0 });
}

/** Sigmoid margin loss (`LossFunctions.SigmoidLoss()`): `1 - tanh(obs * pred)` for `obs ∈ {-1, +1}`. */
export function sigmoidLoss(): ScalarLossDescriptor {
  return makeDescriptor({ name: 'sigmoid', kind: 'margin', differentiable: true, param: 0 });
}

/**
 * Distance-weighted discrimination margin loss (`LossFunctions.DWDMarginLoss(q)`):
 * `1 - a` for `a <= q / (q + 1)`, `(q / ((q + 1) * a))^q / (q + 1)` otherwise,
 * where `a = obs * pred`, `obs ∈ {-1, +1}`, and `q > 0`. Default `q = 1`.
 */
export function dwdMarginLoss(q = 1): ScalarLossDescriptor {
  const qv = assertPositiveFiniteParam('dwdMarginLoss', 'q', q);
  return makeDescriptor(
    { name: 'dwd-margin', kind: 'margin', differentiable: true, param: qv },
    { q: qv }
  );
}

/** L2 margin loss (`LossFunctions.L2MarginLoss()`): `(1 - obs * pred)²` for `obs ∈ {-1, +1}`. */
export function l2MarginLoss(): ScalarLossDescriptor {
  return makeDescriptor({ name: 'l2-margin', kind: 'margin', differentiable: true, param: 0 });
}

/** Logistic margin loss (`LossFunctions.LogitMarginLoss()`): `ln(1 + exp(-obs * pred))` for `obs ∈ {-1, +1}`. */
export function logitMarginLoss(): ScalarLossDescriptor {
  return makeDescriptor({ name: 'logit-margin', kind: 'margin', differentiable: true, param: 0 });
}

/**
 * Zero-one classification loss (`LossFunctions.ZeroOneLoss()`): `1` if `obs * pred < 0`,
 * `0` if `obs * pred >= 0`, for `obs ∈ {-1, +1}`. Non-differentiable; forces Nelder-Mead
 * optimization when used in {@link fitScalarParameters} or {@link searchScalars}.
 */
export function zeroOneLoss(): ScalarLossDescriptor {
  return makeDescriptor({ name: 'zero-one', kind: 'margin', differentiable: false, param: 0 });
}
