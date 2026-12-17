import { mathTyped } from '@danielsimonjr/mathts-core';
import {
  type ScientificVector,
  type VectorMatrix,
  vectorCoordinates,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  binaryVectorTransform,
  matrixVector,
  vectorResult,
  type OutputMatrix,
} from '../../shared/vector-transform.js';
import { levenbergMarquardt } from '../../numeric/optimizers/local-optimizers.js';
import type { f64 } from './types.js';

// =============================================================================
// Curve Fitting
// =============================================================================

/**
 * Nonlinear curve fitting via {@link levenbergMarquardt} on `ys[i] − f(xᵢ, p)`.
 *
 * @param f - Model function f(x, params) => y
 * @param xs - x data
 * @param ys - y data
 * @param p0 - Initial parameter guess
 * @returns Fitted parameters
 */
export const curvefit = /* @__PURE__ */ mathTyped('curvefit', {
  'function, any, any, any': curvefitValue,
}) as typeof curvefitValue;

type CurveModel = (x: f64, params: number[]) => f64;

function curvefitValue(
  f: CurveModel,
  xs: ScientificVector,
  ys: ScientificVector,
  p0: number[]
): number[];
function curvefitValue(
  f: CurveModel,
  xs: ScientificVector,
  ys: ScientificVector,
  p0: VectorMatrix
): OutputMatrix;
function curvefitValue(
  f: CurveModel,
  xs: ScientificVector,
  ys: ScientificVector,
  p0: ScientificVector
): number[] | OutputMatrix;
function curvefitValue(
  f: CurveModel,
  xData: ScientificVector,
  yData: ScientificVector,
  p0: ScientificVector
): number[] | OutputMatrix {
  const xs = vectorCoordinates('curvefit', xData);
  const ys = vectorCoordinates('curvefit', yData);
  const initial = vectorCoordinates('curvefit', p0);
  const { x } = levenbergMarquardt((p) => xs.map((xi, i) => ys[i] - f(xi, p)), initial, {
    maxIter: 200,
    tol: 1e-12,
  });
  return matrixVector(p0) ? vectorResult(p0, x) : x;
}

/** OLS slope + intercept on transformed coordinates (internal; not barrel-exported). */
function linearFit(
  xs: number[],
  ys: number[],
  mapX: (x: number) => number,
  mapY: (y: number) => number,
  finalize: (slope: number, intercept: number) => [number, number]
): [number, number] {
  const n = xs.length;
  let sx = 0;
  let sy = 0;
  let sxx = 0;
  let sxy = 0;
  for (let i = 0; i < n; i++) {
    const tx = mapX(xs[i]);
    const ty = mapY(ys[i]);
    sx += tx;
    sy += ty;
    sxx += tx * tx;
    sxy += tx * ty;
  }
  const slope = (n * sxy - sx * sy) / (n * sxx - sx * sx);
  const intercept = (sy - slope * sx) / n;
  return finalize(slope, intercept);
}

/**
 * Exponential fit: y = a * exp(b * x).
 *
 * @param xs - x data
 * @param ys - y data (must be positive)
 * @returns [a, b] coefficients
 */
export const expfit = /* @__PURE__ */ binaryVectorTransform(
  'expfit',
  (xs: number[], ys: number[]): [f64, f64] =>
    linearFit(
      xs,
      ys,
      (x) => x,
      (y) => Math.log(Math.abs(y) || 1e-15),
      (b, lna) => [Math.exp(lna), b]
    )
);

/**
 * Logarithmic fit: y = a * ln(x) + b.
 *
 * @param xs - x data (must be positive)
 * @param ys - y data
 * @returns [a, b] coefficients
 */
export const logfit = /* @__PURE__ */ binaryVectorTransform(
  'logfit',
  (xs: number[], ys: number[]): [f64, f64] =>
    linearFit(
      xs,
      ys,
      (x) => Math.log(x),
      (y) => y,
      (a, b) => [a, b]
    )
);

/**
 * Power fit: y = a * x^b.
 *
 * @param xs - x data (must be positive)
 * @param ys - y data (must be positive)
 * @returns [a, b] coefficients
 */
export const powerfit = /* @__PURE__ */ binaryVectorTransform(
  'powerfit',
  (xs: number[], ys: number[]): [f64, f64] =>
    linearFit(
      xs,
      ys,
      (x) => Math.log(x),
      (y) => Math.log(y),
      (b, lna) => [Math.exp(lna), b]
    )
);
