/**
 * Unit-aware and SciPy/MATLAB-parity `quad` / `quadValue` (#1603, #1633).
 *
 * The numeric Gauss-Kronrod kernel stays in `@danielsimonjr/mathts-geometry` (exported there as
 * `quadNumeric` / `quadValueNumeric`); these wrappers strip Units on the way in and re-attach
 * integrand-unit times variable-unit on the way out, map infinite ranges, validate options
 * strictly (rejecting unknown keys), and support interior breakpoints (`points` / `waypoints`),
 * SciPy QUADPACK weights (`cos`, `sin`, `alg`, `alg-loga`, `alg-logb`, `alg-log`, `cauchy`),
 * `limit`, `fullOutput`, and array-valued integrands.
 *
 * @packageDocumentation
 */

import type { UnitInstance } from '@danielsimonjr/mathts-core';
import {
  type QuadOptions as BaseQuadOptions,
  type QuadResult as BaseQuadResult,
  checkFiniteLimits,
  quadNumeric,
  quadValueNumeric,
} from '@danielsimonjr/mathts-geometry/internal';
import {
  attachIntegralUnit,
  createUnitCallbackAdapter,
  normalizeLimits,
  type NumericOrUnit,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  assertAllowedKeys,
  isNDArrayLike,
  type NDNumericArray,
} from '../differentiation/nd-array-utils.js';
import { makeIntervalTransform, normalizeBreakpoints } from './kronrod-rules.js';
import { quadVec, type QuadVecOutput, type QuadVecResult } from './quad-vec.js';
import {
  adaptiveScalarGK15,
  VALID_QUAD_WEIGHTS,
  weightedQuad,
  type QuadWeight,
  type QuadWeightParam,
} from './weighted-quad.js';

export { checkFiniteLimits };
export type { QuadWeight, QuadWeightParam };

/** Options for {@link quad} and {@link quadValue}. Unknown keys throw a `TypeError`. */
export interface AdaptiveQuadOptions extends BaseQuadOptions {
  /** SciPy alias for `tol` (relative error tolerance). */
  epsrel?: number;
  /** SciPy alias for `atol` (absolute error tolerance). */
  epsabs?: number;
  /** SciPy upper bound on adaptive subintervals (maps to `maxPanels` when `maxPanels` is omitted). */
  limit?: number;
  /** Interior breakpoints (discontinuities or peaks) where the interval is split before adaptation. */
  points?: readonly number[];
  /** MATLAB alias for `points`. */
  waypoints?: readonly number[];
  /** Optional SciPy QUADPACK weight function (`'cos'`, `'sin'`, `'alg'`, `'alg-loga'`, `'alg-logb'`, `'alg-log'`, `'cauchy'`). */
  weight?: QuadWeight;
  /** Parameter for `weight`: frequency `omega` (`cos`/`sin`), `[alpha, beta]` (`alg*`), or pole `c` (`cauchy`). */
  wvar?: QuadWeightParam;
  /** When `true`, include `neval` and `subdivisions` counts in the returned object. */
  fullOutput?: boolean;
  /** When `true`, integrate an array-valued integrand elementwise via {@link quadVec}. */
  arrayValued?: boolean;
}

/** Result of {@link quad} for scalar numeric integrands. */
export interface AdaptiveQuadResult extends BaseQuadResult {
  /** Total integrand evaluations (present only when `fullOutput: true`). */
  neval?: number;
  /** Number of adaptive subintervals / cycles (present only when `fullOutput: true`). */
  subdivisions?: number;
}

/** Result of {@link quad} when limits or integrand carry physical Units. */
export interface UnitQuadResult {
  /** Estimated integral with attached physical units. */
  value: NumericOrUnit;
  /** Estimated error with attached physical units. */
  error: NumericOrUnit;
  /** True when the integral converged within tolerance. */
  converged: boolean;
  /** Total integrand evaluations (present only when `fullOutput: true`). */
  neval?: number;
  /** Number of adaptive subintervals (present only when `fullOutput: true`). */
  subdivisions?: number;
}

const ALLOWED_QUAD_KEYS: ReadonlySet<string> = new Set([
  'tol',
  'atol',
  'epsrel',
  'epsabs',
  'maxDepth',
  'maxPanels',
  'limit',
  'points',
  'waypoints',
  'weight',
  'wvar',
  'fullOutput',
  'arrayValued',
]);

/** Internal sentinel thrown on the first evaluation when an array-valued integrand is auto-detected. */
class ArrayIntegrandDetected {
  readonly marker = true;
}

/** Validate `AdaptiveQuadOptions` and extract normalized base/extended parameters. */
function parseAdaptiveQuadOptions(
  fnName: string,
  opts: AdaptiveQuadOptions | undefined
): {
  baseOpts: BaseQuadOptions | undefined;
  epsrel: number;
  epsabs: number;
  limit: number;
  points: readonly number[] | undefined;
  weight: QuadWeight | undefined;
  wvar: QuadWeightParam | undefined;
  fullOutput: boolean;
  arrayValued: boolean;
} {
  assertAllowedKeys(fnName, opts, ALLOWED_QUAD_KEYS);
  if (opts === undefined) {
    return {
      baseOpts: undefined,
      epsrel: 1e-10,
      epsabs: 1e-14,
      limit: 100000,
      points: undefined,
      weight: undefined,
      wvar: undefined,
      fullOutput: false,
      arrayValued: false,
    };
  }
  if (opts.points !== undefined && opts.waypoints !== undefined) {
    throw new TypeError(`${fnName}: specify either "points" or "waypoints", not both`);
  }
  const points = opts.points ?? opts.waypoints;
  if (opts.weight !== undefined) {
    if (typeof opts.weight !== 'string' || !VALID_QUAD_WEIGHTS.has(opts.weight)) {
      throw new TypeError(
        `${fnName}: unknown weight "${String(opts.weight)}" (allowed: ${[...VALID_QUAD_WEIGHTS].join(', ')})`
      );
    }
  } else if (opts.wvar !== undefined) {
    throw new TypeError(`${fnName}: "wvar" requires "weight" to be specified`);
  }
  const tol = opts.tol ?? opts.epsrel;
  const atol = opts.atol ?? opts.epsabs;
  const maxPanels = opts.maxPanels ?? opts.limit;
  if (opts.limit !== undefined && (!Number.isInteger(opts.limit) || opts.limit < 1)) {
    throw new RangeError(`${fnName}: limit must be a positive integer`);
  }
  if (tol !== undefined && (typeof tol !== 'number' || !Number.isFinite(tol) || tol < 0)) {
    throw new RangeError(`${fnName}: tol/epsrel must be a finite non-negative number`);
  }
  if (atol !== undefined && (typeof atol !== 'number' || !Number.isFinite(atol) || atol < 0)) {
    throw new RangeError(`${fnName}: atol/epsabs must be a finite non-negative number`);
  }

  const baseOpts: BaseQuadOptions = {};
  if (tol !== undefined) baseOpts.tol = tol;
  if (atol !== undefined) baseOpts.atol = atol;
  if (opts.maxDepth !== undefined) baseOpts.maxDepth = opts.maxDepth;
  if (maxPanels !== undefined) baseOpts.maxPanels = maxPanels;

  return {
    baseOpts,
    epsrel: tol ?? 1e-10,
    epsabs: atol ?? 1e-14,
    limit: maxPanels ?? 100000,
    points,
    weight: opts.weight,
    wvar: opts.wvar,
    fullOutput: opts.fullOutput ?? false,
    arrayValued: opts.arrayValued ?? false,
  };
}

/** Map infinite intervals to open endpoints. G7-K15 only visits interior nodes. */
function finiteInterval(
  f: (x: number) => number,
  a: number,
  b: number
): [(x: number) => number, number, number] {
  if (typeof a !== 'number' || typeof b !== 'number') return [f, a, b];
  if (a > b && (a === Infinity || b === -Infinity)) return finiteInterval((x) => -f(x), b, a);
  if (a < b && b === Infinity) {
    if (a === -Infinity)
      return [(t) => (f(t / (1 - t * t)) * (1 + t * t)) / (1 - t * t) ** 2, -1, 1];
    return [(t) => f(a + t / (1 - t)) / (1 - t) ** 2, 0, 1];
  }
  if (a < b && a === -Infinity) return finiteInterval((x) => f(-x), -b, Infinity);
  // The numeric kernel validates NaN and equal infinite bounds.
  return [f, a, b];
}

/** Evaluate unweighted scalar quadrature with optional interior breakpoints and `fullOutput`. */
function runScalarWithOptions(
  fnName: string,
  f: (x: number) => number,
  aNum: number,
  bNum: number,
  parsed: ReturnType<typeof parseAdaptiveQuadOptions>
): AdaptiveQuadResult {
  const { points, weight, wvar, epsabs, epsrel, limit, fullOutput, baseOpts } = parsed;

  // Weighted path (cos, sin, alg*, cauchy).
  if (weight !== undefined) {
    if (Number.isNaN(aNum) || Number.isNaN(bNum)) {
      throw new RangeError(`${fnName}: a limit is NaN`);
    }
    const bps =
      points !== undefined
        ? normalizeBreakpoints(fnName, points, Math.min(aNum, bNum), Math.max(aNum, bNum))
        : undefined;
    const wr = weightedQuad(f, aNum, bNum, weight, wvar, epsabs, epsrel, limit, bps);
    if ((!Number.isFinite(aNum) || !Number.isFinite(bNum)) && !Number.isFinite(wr.value)) {
      throw new RangeError(`${fnName}: the improper integral estimate is not finite`);
    }
    return fullOutput
      ? {
          value: wr.value,
          error: wr.error,
          converged: wr.converged,
          neval: wr.neval,
          subdivisions: wr.subdivisions,
        }
      : { value: wr.value, error: wr.error, converged: wr.converged };
  }

  // Unweighted with breakpoints or fullOutput: use global adaptive G7-K15 with exact counts.
  if (points !== undefined || fullOutput) {
    const transform = makeIntervalTransform(fnName, aNum, bNum);
    const bps =
      points !== undefined
        ? normalizeBreakpoints(fnName, points, Math.min(aNum, bNum), Math.max(aNum, bNum))
        : [];
    const mappedBps: number[] = [];
    for (const p of bps) {
      const u = transform.toU(p);
      if (u > transform.uMin && u < transform.uMax) mappedBps.push(u);
    }
    mappedBps.sort((x, y) => x - y);
    const wr = adaptiveScalarGK15(
      (u) => f(transform.toX(u)) * transform.jacobian(u),
      transform.uMin,
      transform.uMax,
      epsabs,
      epsrel,
      limit,
      mappedBps
    );
    if (transform.isInfinite && !Number.isFinite(wr.value)) {
      throw new RangeError(`${fnName}: the improper integral estimate is not finite`);
    }
    return fullOutput
      ? {
          value: wr.value,
          error: wr.error,
          converged: wr.converged,
          neval: wr.neval,
          subdivisions: wr.subdivisions,
        }
      : { value: wr.value, error: wr.error, converged: wr.converged };
  }

  // Default unweighted fast path: delegates directly to geometry's quadNumeric (preserves exact behavior).
  const r = quadNumeric(...finiteInterval(f, aNum, bNum), baseOpts);
  if ((!Number.isFinite(aNum) || !Number.isFinite(bNum)) && !Number.isFinite(r.value)) {
    throw new RangeError(`${fnName}: the improper integral estimate is not finite`);
  }
  return r;
}

export function quad(
  f: (x: number) => number,
  a: number,
  b: number,
  opts?: AdaptiveQuadOptions
): AdaptiveQuadResult;
export function quad(
  f: (x: number) => readonly number[] | Float64Array,
  a: number,
  b: number,
  opts?: AdaptiveQuadOptions
): QuadVecResult<number[]>;
export function quad(
  f: (x: UnitInstance) => UnitInstance,
  a: UnitInstance,
  b: UnitInstance,
  opts?: AdaptiveQuadOptions
): UnitQuadResult;
export function quad(
  f: (x: UnitInstance) => number,
  a: UnitInstance,
  b: UnitInstance,
  opts?: AdaptiveQuadOptions
): UnitQuadResult;
export function quad(
  f: (x: number) => UnitInstance,
  a: number,
  b: number,
  opts?: AdaptiveQuadOptions
): UnitQuadResult;
export function quad(
  f: (x: NumericOrUnit) => NumericOrUnit | QuadVecOutput,
  a: NumericOrUnit,
  b: NumericOrUnit,
  opts?: AdaptiveQuadOptions
): AdaptiveQuadResult | UnitQuadResult | QuadVecResult<NDNumericArray>;
/**
 * Adaptive quadrature with Unit support (#1603), infinite bounds, interior breakpoints
 * (`points` / `waypoints`), SciPy QUADPACK weights (`cos`, `sin`, `alg`, `alg-loga`,
 * `alg-logb`, `alg-log`, `cauchy`), `limit`, `fullOutput`, and array-valued integrands (#1633).
 *
 * Unknown keys in `opts` throw a `TypeError`. For infinite bounds, a non-finite estimate
 * raises `RangeError`. A finite estimate can still have `converged: false` when the
 * quadrature budget runs out.
 *
 * @param f - Scalar, Unit-valued, or array-valued integrand
 * @param a - Lower integration limit (finite, `±Infinity`, or `Unit`)
 * @param b - Upper integration limit (finite, `±Infinity`, or `Unit`)
 * @param opts - Optional tolerance, breakpoint, weight, and output configuration
 * @returns `{ value, error, converged }` (plus `neval` and `subdivisions` when `fullOutput: true`)
 * @throws TypeError on non-function `f`, invalid option types, or unknown option keys
 * @throws RangeError on NaN limits, equal infinite limits, or non-finite improper estimates
 *
 * @example
 * quad((x) => Math.exp(-x * x), -Infinity, Infinity).value // => ~sqrt(pi)
 * quad((x) => [x, x * x], 0, 1).value                      // => [0.5, 0.3333333333333333]
 * quad((x) => 1, 0, 1, { weight: 'cos', wvar: 1 }).value   // => ~sin(1)
 */
export function quad(
  f: (x: never) => unknown,
  a: NumericOrUnit,
  b: NumericOrUnit,
  opts?: AdaptiveQuadOptions
): AdaptiveQuadResult | UnitQuadResult | QuadVecResult<NDNumericArray> {
  if (typeof f !== 'function') {
    throw new TypeError('quad: integrand f must be a function');
  }
  const parsed = parseAdaptiveQuadOptions('quad', opts);
  const { aNum, bNum, xUnit } = normalizeLimits('quad', a, b);

  // Explicit array-valued path
  if (parsed.arrayValued) {
    if (xUnit !== null) {
      throw new TypeError('quad: arrayValued integrands do not support Unit limits');
    }
    if (parsed.weight !== undefined) {
      throw new TypeError('quad: weight is not supported with arrayValued integrands');
    }
    const vecFn = (x: number): QuadVecOutput => {
      const raw = (f as (arg: number) => unknown)(x);
      if (typeof raw === 'number' || isNDArrayLike(raw)) return raw;
      throw new TypeError('quad: integrand must return a number or numeric array');
    };
    return quadVec(vecFn, aNum, bNum, {
      epsabs: parsed.epsabs,
      epsrel: parsed.epsrel,
      limit: parsed.limit,
      points: parsed.points,
      fullOutput: parsed.fullOutput,
    });
  }

  // Unit-aware scalar path with automatic array-valued integrand detection when xUnit is null
  const adapter = createUnitCallbackAdapter('quad', f, xUnit, 'integrand');
  let checkedFirst = xUnit !== null || parsed.weight !== undefined;
  const wrappedCall = (xNum: number): number => {
    if (!checkedFirst) {
      checkedFirst = true;
      const raw = (f as (arg: number) => unknown)(xNum);
      if (isNDArrayLike(raw)) {
        throw new ArrayIntegrandDetected();
      }
      if (typeof raw === 'number') {
        // Still notify adapter? No: if raw is a plain number and xUnit is null, use adapter directly on subsequent calls.
        return raw;
      }
      // Re-run through adapter so Unit detection and TypeError messages remain identical.
      return adapter.call(xNum);
    }
    return adapter.call(xNum);
  };

  let r: AdaptiveQuadResult;
  try {
    r = runScalarWithOptions('quad', wrappedCall, aNum, bNum, parsed);
  } catch (err) {
    if (err instanceof ArrayIntegrandDetected) {
      const vecFn = (x: number): QuadVecOutput => {
        const raw = (f as (arg: number) => unknown)(x);
        if (typeof raw === 'number' || isNDArrayLike(raw)) return raw;
        throw new TypeError('quad: integrand must return a number or numeric array');
      };
      return quadVec(vecFn, aNum, bNum, {
        epsabs: parsed.epsabs,
        epsrel: parsed.epsrel,
        limit: parsed.limit,
        points: parsed.points,
        fullOutput: parsed.fullOutput,
      });
    }
    throw err;
  }

  const yUnit = adapter.getYUnit() ?? null;
  if (xUnit === null && yUnit === null) return r;
  const unitResult: UnitQuadResult = {
    value: attachIntegralUnit(r.value, yUnit, xUnit),
    error: attachIntegralUnit(r.error, yUnit, xUnit),
    converged: r.converged,
  };
  if (r.neval !== undefined) unitResult.neval = r.neval;
  if (r.subdivisions !== undefined) unitResult.subdivisions = r.subdivisions;
  return unitResult;
}

/**
 * Integrate with {@link quad} and return the value, or throw a RangeError when
 * the result is not finite or the integral did not converge. With Unit limits or a
 * Unit-returning integrand the value carries integrand-unit times variable-unit (#1603).
 *
 * @internal
 */
export function quadValue(
  name: string,
  f: (x: number) => number,
  a: number,
  b: number,
  opts?: AdaptiveQuadOptions
): number;
export function quadValue(
  name: string,
  f: (x: NumericOrUnit) => NumericOrUnit,
  a: NumericOrUnit,
  b: NumericOrUnit,
  opts?: AdaptiveQuadOptions
): NumericOrUnit;
export function quadValue(
  name: string,
  f: (x: never) => unknown,
  a: NumericOrUnit,
  b: NumericOrUnit,
  opts?: AdaptiveQuadOptions
): NumericOrUnit {
  if (typeof f !== 'function') {
    throw new TypeError(`${name}: integrand f must be a function`);
  }
  const parsed = parseAdaptiveQuadOptions(name, opts);
  const { aNum, bNum, xUnit } = normalizeLimits(name, a, b);
  const adapter = createUnitCallbackAdapter(name, f, xUnit, 'integrand');

  if (parsed.weight !== undefined || parsed.points !== undefined) {
    const r = runScalarWithOptions(name, adapter.call, aNum, bNum, parsed);
    if (!Number.isFinite(r.value) || !Number.isFinite(r.error)) {
      throw new RangeError(
        `${name}: the result is not finite (value ${r.value}, error estimate ${r.error})`
      );
    }
    if (!r.converged) {
      throw new RangeError(
        `${name}: the integral did not converge (value ${r.value}, error estimate ${r.error})`
      );
    }
    return attachIntegralUnit(r.value, adapter.getYUnit() ?? null, xUnit);
  }

  const val = quadValueNumeric(name, ...finiteInterval(adapter.call, aNum, bNum), parsed.baseOpts);
  return attachIntegralUnit(val, adapter.getYUnit() ?? null, xUnit);
}
