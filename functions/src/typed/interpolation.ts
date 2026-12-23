/**
 * Interpolation Functions
 *
 * Provides polynomial and spline interpolation methods:
 * - linearInterp: Linear interpolation between data points
 * - lagrangeInterp: Lagrange polynomial interpolation
 * - cubicSpline: Natural cubic spline (returns evaluation function)
 * - hermiteInterp: Hermite interpolation with derivative data
 * - pchipInterp: Piecewise Cubic Hermite Interpolating Polynomial (shape-preserving)
 * - polyFit: Least-squares polynomial fitting
 *
 * The hot-loop tridiagonal solver used by `cubicSpline` is dispatched
 * through `functions/src/wasm/interpolation/wasm-bridge.ts` when the
 * knot count reaches the WASM_TRIDIAG_THRESHOLD (1024).
 *
 * @packageDocumentation
 */

import { mathTyped, type UnitInstance } from '@danielsimonjr/mathts-core';
import { pchipEvaluate } from './numeric/pchip-end-slope.js';
import {
  convertQueryPoint,
  convertToUnitScale,
  derivedUnitScale,
  extractNumericOrUnitVector,
  wrapUnit,
  type NumericOrUnit,
  type NumericOrUnitVector,
} from '@danielsimonjr/mathts-matrix/internal';
import { tridiagSolveDispatch } from '../wasm/interpolation/wasm-bridge.js';
import {
  dividedDifferenceDispatch,
  dividedDifferenceJS,
  WASM_INTERP_THRESHOLD,
} from '../wasm/interpolation/wasm-bridge.js';
import {
  chebFitDispatch,
  legendreFitDispatch,
  WASM_POLY_FIT_THRESHOLD,
  chebBasisRow,
  legendreBasisRow,
} from '../wasm/poly/wasm-bridge.js';
import { solveAugmentedNormalEquations } from './polynomial/normal-equations-solve.js';
import { vectorCoordinates, type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import { binaryVectorTransform, type OutputMatrix } from '../shared/vector-transform.js';
import { toSamples } from '@danielsimonjr/mathts-core/factory-substrate';
import {
  buildCubicSplinePPoly,
  type CubicSplineBC,
  type CubicSplineOptions,
} from '../numeric/splines-and-interpolation/cubic-splines.js';
import { polyFit as statisticsPolyFit } from '@danielsimonjr/mathts-statistics/internal/analysis';
import {
  readUnitSamples,
  unitInterpolant,
} from '../numeric/splines-and-interpolation/unit-samples.js';
import type { PolyFitOptions, PolyFitResult } from './polynomial/polyfit.js';
import type { UnitPolyFitOptions, UnitPolyFitResult } from './polynomial/polyfit-units.js';
import type { RealVectorInput } from './polynomial/helpers.js';

// =============================================================================
// linearInterp - Linear Interpolation
// =============================================================================

/**
 * Linear interpolation between data points.
 *
 * Finds the interval containing x and linearly interpolates.
 * Extrapolates linearly outside the data range.
 *
 * @param coordinates - Sorted x-coordinates (ascending)
 * @param values - Corresponding y-values
 * @param x - Point to interpolate at
 * @returns Interpolated value
 *
 * @example
 * linearInterp([0, 1], [0, 1], 0.5) // => 0.5
 * linearInterp([0, 1, 2], [0, 1, 4], 1.5) // => 2.5
 */
export const linearInterp = /* @__PURE__ */ mathTyped('linearInterp', {
  'any, any, number | Unit': linearInterpValue,
}) as typeof linearInterpValue;

function linearInterpValue(
  coordinates: ScientificVector,
  values: ScientificVector,
  x: number
): number;
function linearInterpValue(
  coordinates: NumericOrUnitVector,
  values: readonly UnitInstance[],
  x: NumericOrUnit
): UnitInstance;
function linearInterpValue(
  coordinates: NumericOrUnitVector,
  values: NumericOrUnitVector,
  x: NumericOrUnit
): NumericOrUnit;
function linearInterpValue(
  coordinates: NumericOrUnitVector,
  values: NumericOrUnitVector,
  x: NumericOrUnit
): NumericOrUnit {
  const { values: xs, unit: xUnit } = extractNumericOrUnitVector(
    'linearInterp',
    coordinates,
    'x-coordinates'
  );
  const { values: ys, unit: yUnit } = extractNumericOrUnitVector(
    'linearInterp',
    values,
    'y-values'
  );
  if (xs.length !== ys.length || xs.length < 2) {
    throw new Error('linearInterp requires at least 2 data points with matching lengths');
  }
  const xNum = convertQueryPoint('linearInterp', x, xUnit, 'query point x');

  // Find interval
  let i: number;
  if (xNum <= xs[0]) {
    i = 0;
  } else if (xNum >= xs[xs.length - 1]) {
    i = xs.length - 2;
  } else {
    for (i = 0; i < xs.length - 1; i++) {
      if (xNum >= xs[i] && xNum <= xs[i + 1]) break;
    }
  }

  const t = (xNum - xs[i]) / (xs[i + 1] - xs[i]);
  return wrapUnit(ys[i] + t * (ys[i + 1] - ys[i]), yUnit);
}

// =============================================================================
// Internal helper — Newton-form evaluation from divided-difference coefficients
// =============================================================================

/**
 * Evaluate the Newton-form interpolating polynomial at `x`.
 *
 * Uses Horner's method in the Newton basis:
 *   P(x) = c[0] + c[1]·(x-x[0]) + c[2]·(x-x[0])(x-x[1]) + …
 *
 * @param xs     - Interpolation nodes
 * @param coeffs - Divided-difference (Newton) coefficients
 * @param x      - Evaluation point
 * @returns P(x)
 */
function evalNewton(xs: Float64Array, coeffs: Float64Array, x: number): number {
  const n = coeffs.length;
  let result = coeffs[n - 1];
  for (let k = n - 2; k >= 0; k--) {
    result = result * (x - xs[k]) + coeffs[k];
  }
  return result;
}

// =============================================================================
// lagrangeInterp - Lagrange / Newton Polynomial Interpolation
// =============================================================================

/**
 * Lagrange polynomial interpolation.
 *
 * Computes the unique polynomial of degree n-1 passing through n data points,
 * evaluated at x.
 *
 * When `xs.length >= WASM_INTERP_THRESHOLD` (256), divided differences use the
 * dispatch bridge; Newton/Lagrange kernels stay on JS per `wasmPolicyAllows`
 * (`functions/src/wasm/policy.ts`). Below the threshold the direct Lagrange formula runs.
 *
 * The samples may be Units: `x` then has the dimension of the x-coordinates, and the result has the
 * unit of the y-values.
 *
 * @param coordinates - Distinct x-coordinates
 * @param values - Corresponding y-values
 * @param x - Point to evaluate at
 * @returns Interpolated value
 *
 * @example
 * lagrangeInterp([0, 1, 2], [0, 1, 4], 1.5) // => 2.25
 */
export const lagrangeInterp = /* @__PURE__ */ mathTyped('lagrangeInterp', {
  'any, any, number | Unit': lagrangeInterpValue,
}) as typeof lagrangeInterpValue;

function lagrangeInterpValue(
  coordinates: ScientificVector,
  values: ScientificVector,
  x: number
): number;
function lagrangeInterpValue(
  coordinates: NumericOrUnitVector,
  values: NumericOrUnitVector,
  x: NumericOrUnit
): NumericOrUnit;
function lagrangeInterpValue(
  coordinates: NumericOrUnitVector,
  values: NumericOrUnitVector,
  x: NumericOrUnit
): NumericOrUnit {
  const samples = readUnitSamples('lagrangeInterp', coordinates, values);
  if (samples === null) {
    if (typeof x !== 'number') {
      throw new TypeError('lagrangeInterp: x is a Unit but the samples are plain numbers');
    }
    return lagrangeInterpNumbers(coordinates as ScientificVector, values as ScientificVector, x);
  }
  return unitInterpolant('lagrangeInterp', samples, (q) =>
    lagrangeInterpNumbers(samples.xs, samples.ys, q)
  )(x);
}

/** {@link lagrangeInterp} of plain numbers. */
function lagrangeInterpNumbers(
  coordinates: ScientificVector,
  values: ScientificVector,
  x: number
): number {
  const xs = vectorCoordinates('lagrangeInterp', coordinates);
  const ys = vectorCoordinates('lagrangeInterp', values);
  if (xs.length !== ys.length || xs.length < 1) {
    throw new Error('lagrangeInterp requires at least 1 data point with matching lengths');
  }

  const n = xs.length;

  // Above threshold: use WASM-dispatched divided-difference → Newton eval.
  if (n >= WASM_INTERP_THRESHOLD) {
    const xsF = new Float64Array(xs);
    const ysF = new Float64Array(ys);
    try {
      const coeffs = dividedDifferenceDispatch(xsF, ysF);
      return evalNewton(xsF, coeffs, x);
    } catch {
      // fall through to direct Lagrange below
    }
  }

  // Below threshold (or fallback): direct Lagrange formula.
  let result = 0;
  for (let i = 0; i < n; i++) {
    let basis = 1;
    for (let j = 0; j < n; j++) {
      if (i !== j) {
        basis *= (x - xs[j]) / (xs[i] - xs[j]);
      }
    }
    result += ys[i] * basis;
  }
  return result;
}

// =============================================================================
// newtonInterp - Newton Divided-Difference Polynomial Interpolation (Slice 5.5)
// =============================================================================

/**
 * Newton's divided-difference polynomial interpolation.
 *
 * Evaluates the unique interpolating polynomial of degree n-1 at `x` using
 * Newton's divided-difference representation.  Mathematically identical to
 * Lagrange interpolation but computed via a different (and more numerically
 * efficient) algorithm.
 *
 * When `xs.length >= WASM_INTERP_THRESHOLD` (256), divided differences use the
 * dispatch bridge; Newton/Lagrange kernels stay on JS per `wasmPolicyAllows`
 * (`functions/src/wasm/policy.ts`). Otherwise the pure-JS path runs.
 *
 * The samples may be Units: `x` then has the dimension of the x-coordinates, and the result has the
 * unit of the y-values.
 *
 * @param coordinates - Distinct x-coordinates
 * @param values - Corresponding y-values
 * @param x  - Point to evaluate at
 * @returns Interpolated value
 * @throws RangeError when any two xs are equal (degenerate / duplicate nodes)
 *
 * @example
 * newtonInterp([0, 1, 2], [0, 1, 4], 1.5) // => 2.25
 */
export const newtonInterp = /* @__PURE__ */ mathTyped('newtonInterp', {
  'any, any, number | Unit': newtonInterpValue,
}) as typeof newtonInterpValue;

function newtonInterpValue(
  coordinates: ScientificVector,
  values: ScientificVector,
  x: number
): number;
function newtonInterpValue(
  coordinates: NumericOrUnitVector,
  values: NumericOrUnitVector,
  x: NumericOrUnit
): NumericOrUnit;
function newtonInterpValue(
  coordinates: NumericOrUnitVector,
  values: NumericOrUnitVector,
  x: NumericOrUnit
): NumericOrUnit {
  const samples = readUnitSamples('newtonInterp', coordinates, values);
  if (samples === null) {
    if (typeof x !== 'number') {
      throw new TypeError('newtonInterp: x is a Unit but the samples are plain numbers');
    }
    return newtonInterpNumbers(coordinates as ScientificVector, values as ScientificVector, x);
  }
  return unitInterpolant('newtonInterp', samples, (q) =>
    newtonInterpNumbers(samples.xs, samples.ys, q)
  )(x);
}

/** {@link newtonInterp} of plain numbers. */
function newtonInterpNumbers(
  coordinates: ScientificVector,
  values: ScientificVector,
  x: number
): number {
  const xs = vectorCoordinates('newtonInterp', coordinates);
  const ys = vectorCoordinates('newtonInterp', values);
  if (xs.length !== ys.length || xs.length < 1) {
    throw new Error('newtonInterp requires at least 1 data point with matching lengths');
  }

  const xsF = toSamples('newtonInterp', xs, 'xs');
  const ysF = toSamples('newtonInterp', ys, 'ys');

  // WASM-dispatched divided-difference (falls back to JS below threshold).
  let coeffs: Float64Array;
  if (xs.length >= WASM_INTERP_THRESHOLD) {
    coeffs = dividedDifferenceDispatch(xsF, ysF);
  } else {
    coeffs = dividedDifferenceJS(xsF, ysF);
  }

  return evalNewton(xsF, coeffs, x);
}

/**
 * Re-export the WASM_INTERP_THRESHOLD constant for external consumers
 * that need to know the dispatch boundary.
 */
export { WASM_INTERP_THRESHOLD };

// =============================================================================
// cubicSpline - Natural Cubic Spline
// =============================================================================

/**
 * Natural cubic spline interpolation.
 *
 * Computes spline coefficients and returns a function that evaluates
 * the spline at any point. Uses natural boundary conditions (second
 * derivative = 0 at endpoints).
 *
 * @param coordinates - Sorted x-coordinates (ascending, at least 3 points)
 * @param values - Corresponding y-values
 * @returns Evaluation function
 *
 * @example
 * const spline = cubicSpline([0, 1, 2, 3], [0, 1, 4, 9]);
 * spline(1.5) // => ~2.25
 */
export const cubicSpline = /* @__PURE__ */ mathTyped('cubicSpline', {
  'any, any': cubicSplineValue,
  'any, any, any': cubicSplineValue,
}) as typeof cubicSplineValue;

function cubicSplineValue(
  coordinates: ScientificVector,
  values: ScientificVector,
  bcType?: CubicSplineBC | CubicSplineOptions
): (x: number) => number;
function cubicSplineValue(
  coordinates: readonly UnitInstance[],
  values: readonly UnitInstance[],
  bcType?: CubicSplineBC | CubicSplineOptions
): (x: UnitInstance) => UnitInstance;
function cubicSplineValue(
  coordinates: NumericOrUnitVector,
  values: NumericOrUnitVector,
  bcType?: CubicSplineBC | CubicSplineOptions
): (x: NumericOrUnit) => NumericOrUnit;
function cubicSplineValue(
  coordinates: NumericOrUnitVector,
  values: NumericOrUnitVector,
  bcType?: CubicSplineBC | CubicSplineOptions
): (x: never) => NumericOrUnit {
  const { values: xs, unit: xUnit } = extractNumericOrUnitVector(
    'cubicSpline',
    coordinates,
    'x-coordinates'
  );
  const { values: ys, unit: yUnit } = extractNumericOrUnitVector('cubicSpline', values, 'y-values');

  if (bcType !== undefined) {
    let resolvedBC: CubicSplineBC;
    let extrap: CubicSplineOptions['extrapolate'];
    if (typeof bcType === 'string' || Array.isArray(bcType)) {
      resolvedBC = bcType as CubicSplineBC;
    } else {
      const opts = bcType as CubicSplineOptions;
      resolvedBC = opts.bcType ?? opts.bc_type ?? 'natural';
      extrap = opts.extrapolate;
    }
    const pp = buildCubicSplinePPoly(xs, ys, resolvedBC, extrap, 'cubicSpline');
    return (x: NumericOrUnit): NumericOrUnit => {
      const xNum = convertQueryPoint('cubicSpline', x, xUnit, 'evaluation point x');
      return wrapUnit(pp.evaluate(xNum), yUnit);
    };
  }

  if (xs.length !== ys.length || xs.length < 3) {
    throw new Error('cubicSpline requires at least 3 data points with matching lengths');
  }

  const n = xs.length - 1; // number of intervals
  const h: number[] = [];
  for (let i = 0; i < n; i++) {
    h[i] = xs[i + 1] - xs[i];
  }

  // Build the tridiagonal system for the interior second-derivative unknowns
  // c[1..n-1].  Natural spline: c[0] = c[n] = 0 (boundary conditions).
  //
  // System size is (n-1) × (n-1) — the interior points only.
  const m = n - 1; // system size

  // RHS (alpha in the standard natural-spline derivation).
  const rhs = new Float64Array(m);
  for (let i = 0; i < m; i++) {
    const row = i + 1; // interior index 1..n-1
    rhs[i] = (3 / h[row]) * (ys[row + 1] - ys[row]) - (3 / h[row - 1]) * (ys[row] - ys[row - 1]);
  }

  // Main diagonal: 2*(h[i-1]+h[i]) for interior i = 1..n-1.
  const diagArr = new Float64Array(m);
  for (let i = 0; i < m; i++) {
    diagArr[i] = 2 * (h[i] + h[i + 1]);
  }

  // Sub- and super-diagonals: h[i] for off-diagonal entries.
  const lowerArr = new Float64Array(Math.max(0, m - 1));
  const upperArr = new Float64Array(Math.max(0, m - 1));
  for (let i = 0; i < m - 1; i++) {
    lowerArr[i] = h[i + 1]; // sub-diagonal
    upperArr[i] = h[i + 1]; // super-diagonal (symmetric)
  }

  // Solve via WASM-gated dispatch (falls back to pure JS below threshold).
  const cInterior = tridiagSolveDispatch(diagArr, lowerArr, upperArr, rhs);

  // Reconstruct full c[] array including the boundary zeros.
  const c: number[] = new Array(n + 1).fill(0);
  for (let i = 0; i < m; i++) {
    c[i + 1] = cInterior[i];
  }

  const b: number[] = new Array(n);
  const d: number[] = new Array(n);

  for (let j = 0; j < n; j++) {
    b[j] = (ys[j + 1] - ys[j]) / h[j] - (h[j] * (c[j + 1] + 2 * c[j])) / 3;
    d[j] = (c[j + 1] - c[j]) / (3 * h[j]);
  }

  // Store coefficients: S_j(x) = a_j + b_j(x-x_j) + c_j(x-x_j)^2 + d_j(x-x_j)^3
  const a = ys.slice(0, n);

  return (x: NumericOrUnit): NumericOrUnit => {
    const xNum = convertQueryPoint('cubicSpline', x, xUnit, 'evaluation point x');
    // Clamp to data range
    let j: number;
    if (xNum <= xs[0]) {
      j = 0;
    } else if (xNum >= xs[n]) {
      j = n - 1;
    } else {
      // Binary search for interval
      let lo = 0;
      let hi = n - 1;
      while (lo <= hi) {
        const mid = Math.floor((lo + hi) / 2);
        if (xNum < xs[mid]) {
          hi = mid - 1;
        } else if (xNum > xs[mid + 1]) {
          lo = mid + 1;
        } else {
          lo = mid;
          break;
        }
      }
      j = lo;
    }

    const dx = xNum - xs[j];
    return wrapUnit(a[j] + b[j] * dx + c[j] * dx * dx + d[j] * dx * dx * dx, yUnit);
  };
}

// =============================================================================
// hermiteInterp - Hermite Interpolation
// =============================================================================

/**
 * Hermite interpolation using function values and derivatives.
 *
 * Constructs the unique polynomial that matches both function values
 * and first derivatives at each data point.
 *
 * The samples may be Units: `x` then has the dimension of the x-coordinates, and the result has the
 * unit of the y-values (`derivatives` has the unit of `y` over the unit of `x`).
 *
 * @param coordinates - Distinct x-coordinates
 * @param values - Function values at xs
 * @param derivatives - Derivative values at xs
 * @param x - Point to evaluate at
 * @returns Interpolated value
 *
 * @example
 * hermiteInterp([0, 1], [0, 1], [1, 1], 0.5) // => 0.5 (linear)
 */
export const hermiteInterp = /* @__PURE__ */ mathTyped('hermiteInterp', {
  'any, any, any, number | Unit': hermiteInterpValue,
}) as typeof hermiteInterpValue;

function hermiteInterpValue(
  coordinates: ScientificVector,
  values: ScientificVector,
  derivatives: ScientificVector,
  x: number
): number;
function hermiteInterpValue(
  coordinates: NumericOrUnitVector,
  values: NumericOrUnitVector,
  derivatives: NumericOrUnitVector,
  x: NumericOrUnit
): NumericOrUnit;
function hermiteInterpValue(
  coordinates: NumericOrUnitVector,
  values: NumericOrUnitVector,
  derivatives: NumericOrUnitVector,
  x: NumericOrUnit
): NumericOrUnit {
  const samples = readUnitSamples('hermiteInterp', coordinates, values);
  if (samples === null) {
    if (typeof x !== 'number') {
      throw new TypeError('hermiteInterp: x is a Unit but the samples are plain numbers');
    }
    return hermiteInterpNumbers(
      coordinates as ScientificVector,
      values as ScientificVector,
      derivatives as ScientificVector,
      x
    );
  }
  const slope = derivedUnitScale(samples.yUnit, samples.xUnit);
  const read = extractNumericOrUnitVector('hermiteInterp', derivatives, 'derivatives');
  const dys = read.values.map((d, i) =>
    convertToUnitScale('hermiteInterp', wrapUnit(d, read.unit), slope, `derivatives[${i}]`)
  );
  return unitInterpolant('hermiteInterp', samples, (q) =>
    hermiteInterpNumbers(samples.xs, samples.ys, dys, q)
  )(x);
}

/** {@link hermiteInterp} of plain numbers. */
function hermiteInterpNumbers(
  coordinates: ScientificVector,
  values: ScientificVector,
  derivatives: ScientificVector,
  x: number
): number {
  const xs = vectorCoordinates('hermiteInterp', coordinates);
  const ys = vectorCoordinates('hermiteInterp', values);
  const dys = vectorCoordinates('hermiteInterp', derivatives);
  if (xs.length !== ys.length || xs.length !== dys.length || xs.length < 1) {
    throw new Error('hermiteInterp requires matching non-empty arrays');
  }

  const n = xs.length;
  let result = 0;

  for (let i = 0; i < n; i++) {
    // Compute L_i(x) and L_i'(x_i)
    let Li = 1;
    let dLi = 0;

    for (let j = 0; j < n; j++) {
      if (i !== j) {
        Li *= (x - xs[j]) / (xs[i] - xs[j]);
      }
    }

    for (let j = 0; j < n; j++) {
      if (i !== j) {
        dLi += 1 / (xs[i] - xs[j]);
      }
    }

    const Li2 = Li * Li;
    // H_i(x) = (1 - 2(x - x_i) L_i'(x_i)) L_i(x)^2
    const Hi = (1 - 2 * (x - xs[i]) * dLi) * Li2;
    // K_i(x) = (x - x_i) L_i(x)^2
    const Ki = (x - xs[i]) * Li2;

    result += ys[i] * Hi + dys[i] * Ki;
  }

  return result;
}

// =============================================================================
// pchipInterp - Piecewise Cubic Hermite Interpolating Polynomial
// =============================================================================

/**
 * Shape-preserving piecewise cubic Hermite interpolation (PCHIP).
 *
 * Unlike cubic splines, PCHIP preserves monotonicity and avoids overshoot.
 * Uses Fritsch-Carlson method to compute slopes.
 *
 * The samples may be Units: `x` then has the dimension of the x-coordinates, and the result has the
 * unit of the y-values.
 *
 * @param coordinates - Sorted x-coordinates (ascending, at least 2 points)
 * @param values - Corresponding y-values
 * @param x - Point to interpolate at
 * @returns Interpolated value
 *
 * @example
 * pchipInterp([0, 1, 2, 3], [0, 1, 4, 9], 1.5)
 */
export const pchipInterp = /* @__PURE__ */ mathTyped('pchipInterp', {
  'any, any, number | Unit': pchipInterpValue,
}) as typeof pchipInterpValue;

function pchipInterpValue(
  coordinates: ScientificVector,
  values: ScientificVector,
  x: number
): number;
function pchipInterpValue(
  coordinates: NumericOrUnitVector,
  values: NumericOrUnitVector,
  x: NumericOrUnit
): NumericOrUnit;
function pchipInterpValue(
  coordinates: NumericOrUnitVector,
  values: NumericOrUnitVector,
  x: NumericOrUnit
): NumericOrUnit {
  const samples = readUnitSamples('pchipInterp', coordinates, values);
  if (samples === null) {
    if (typeof x !== 'number') {
      throw new TypeError('pchipInterp: x is a Unit but the samples are plain numbers');
    }
    return pchipInterpNumbers(coordinates as ScientificVector, values as ScientificVector, x);
  }
  return unitInterpolant('pchipInterp', samples, (q) =>
    pchipInterpNumbers(samples.xs, samples.ys, q)
  )(x);
}

/** {@link pchipInterp} of plain numbers. */
function pchipInterpNumbers(
  coordinates: ScientificVector,
  values: ScientificVector,
  x: number
): number {
  const xs = vectorCoordinates('pchipInterp', coordinates);
  const ys = vectorCoordinates('pchipInterp', values);
  if (xs.length !== ys.length || xs.length < 2) {
    throw new Error('pchipInterp requires at least 2 data points with matching lengths');
  }
  return pchipEvaluate(xs, ys, x);
}

// =============================================================================
/**
 * Least-squares polynomial fit (ascending power order `[a0, a1, ..., a_degree]`).
 *
 * The 3-argument form delegates directly to the WASM-accelerated `polyFit` kernel.
 * Pass a 4th options object `{ w?, rcond?, full?, cov?, order?, normalize? }` for
 * weighted fitting, SVD diagnostics, covariance estimation, descending order, or
 * MATLAB-style centering/scaling (delegated to {@link polyfit}).
 */
export const polyFit = statisticsPolyFit as {
  (
    xs: RealVectorInput,
    ys: RealVectorInput,
    degree: number,
    options: PolyFitOptions & ({ full: true } | { cov: true | 'unscaled' } | { normalize: true })
  ): PolyFitResult;
  (
    xs: RealVectorInput,
    ys: RealVectorInput,
    degree: number,
    options: PolyFitOptions
  ): number[] | OutputMatrix | PolyFitResult;
  (
    xs: NumericOrUnitVector,
    ys: NumericOrUnitVector,
    degree: number,
    options: UnitPolyFitOptions &
      ({ full: true } | { cov: true | 'unscaled' } | { normalize: true })
  ): UnitPolyFitResult;
  (
    xs: NumericOrUnitVector,
    ys: NumericOrUnitVector,
    degree: number,
    options: UnitPolyFitOptions
  ): NumericOrUnit[] | UnitPolyFitResult;
} & typeof statisticsPolyFit;

type OrthogonalSeriesFitDeps = {
  name: 'chebyshevFit' | 'legendreFit';
  basisRow: (x: number, k: number) => Float64Array;
  dispatch: (xs: Float64Array, ys: Float64Array, degree: number) => Float64Array;
};

function fitOrthogonalSeries(
  xs: number[],
  ys: number[],
  degree: number,
  { name, basisRow, dispatch }: OrthogonalSeriesFitDeps
): number[] {
  if (xs.length !== ys.length || xs.length < degree + 1) {
    throw new Error(`${name} requires more data points than polynomial degree`);
  }
  const xsF = toSamples(name, xs, 'xs');
  const ysF = toSamples(name, ys, 'ys');

  if (xs.length >= WASM_POLY_FIT_THRESHOLD) {
    try {
      const result = dispatch(xsF, ysF, degree);
      return Array.from(result);
    } catch {
      // fall through to JS path
    }
  }

  const n = xs.length;
  const k = degree + 1;

  const ATA: number[][] = Array.from({ length: k }, () => new Array(k + 1).fill(0));
  for (let i = 0; i < n; i++) {
    const row = basisRow(xs[i], k);
    for (let j = 0; j < k; j++) {
      for (let l = 0; l < k; l++) ATA[j][l] += row[j] * row[l];
      ATA[j][k] += row[j] * ys[i];
    }
  }

  const solved = solveAugmentedNormalEquations(ATA);
  if (!solved) {
    throw new Error(`${name}: rank-deficient system`);
  }
  return solved;
}

// =============================================================================
// chebyshevFit — Chebyshev-basis least-squares fit (Slice 5.4)
// =============================================================================

/**
 * Fit a Chebyshev-series of given degree to data points.
 *
 * Returns coefficients [c0, c1, ..., c_degree] in the Chebyshev-T basis so
 * that f(x) ≈ c0·T_0(x) + c1·T_1(x) + ... + c_d·T_d(x).
 *
 * When xs.length >= WASM_POLY_FIT_THRESHOLD, the QR solve is dispatched
 * to WASM.  Below the threshold, a normal-equation JS path is used.
 *
 * @param xs - x-coordinates (ideally in [-1, 1] for numerical stability)
 * @param ys - y-values
 * @param degree - Chebyshev degree
 * @returns Array of Chebyshev coefficients [c0, ..., c_degree]
 *
 * @example
 * // T_2(x) = 2x² - 1: coefficients should be approx [-1, 0, 2] (wait — basis order)
 * // T_0 = 1, T_1 = x, T_2 = 2x²-1 → recovery coefficients [0, 0, 1] for T_2 alone
 * chebyshevFit(xs, ys, 2) // ys = T_2(xs): => ~[0, 0, 1]
 */
export const chebyshevFit = /* @__PURE__ */ binaryVectorTransform(
  'chebyshevFit',
  function (xs: number[], ys: number[], degree: number): number[] {
    return fitOrthogonalSeries(xs, ys, degree, {
      name: 'chebyshevFit',
      basisRow: chebBasisRow,
      dispatch: chebFitDispatch,
    });
  },
  'number'
);

// =============================================================================
// legendreFit — Legendre-basis least-squares fit (Slice 5.4)
// =============================================================================

/**
 * Fit a Legendre-series of given degree to data points.
 *
 * Returns coefficients [c0, c1, ..., c_degree] in the Legendre-P basis so
 * that f(x) ≈ c0·P_0(x) + c1·P_1(x) + ... + c_d·P_d(x).
 *
 * When xs.length >= WASM_POLY_FIT_THRESHOLD, the QR solve is dispatched
 * to WASM.  Below the threshold, a normal-equation JS path is used.
 *
 * @param xs - x-coordinates (ideally in [-1, 1] for numerical stability)
 * @param ys - y-values
 * @param degree - Legendre degree
 * @returns Array of Legendre coefficients [c0, ..., c_degree]
 *
 * @example
 * // P_2(x) = (3x² - 1)/2: recovery coefficients [0, 0, 1] for P_2 alone
 * legendreFit(xs, ys, 2) // ys = P_2(xs): => ~[0, 0, 1]
 */
export const legendreFit = /* @__PURE__ */ binaryVectorTransform(
  'legendreFit',
  function (xs: number[], ys: number[], degree: number): number[] {
    return fitOrthogonalSeries(xs, ys, degree, {
      name: 'legendreFit',
      basisRow: legendreBasisRow,
      dispatch: legendreFitDispatch,
    });
  },
  'number'
);
