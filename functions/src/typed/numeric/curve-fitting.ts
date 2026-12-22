import { Unit, mathTyped, type UnitInstance } from '@danielsimonjr/mathts-core';
import {
  collectionSize,
  denseOfSize,
  type ScientificVector,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  extractHeterogeneousUnitVector,
  extractNumericOrUnitVector,
  isUnitValue,
  unitToNumber,
  wrapUnit,
  type NumericOrUnit,
  type NumericOrUnitVector,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  binaryVectorTransform,
  matrixVector,
  vectorResult,
  type OutputMatrix,
} from '../../shared/vector-transform.js';
import { levenbergMarquardt } from '../../numeric/optimizers/local-optimizers.js';
import {
  curveFit,
  type CurveFitOptions,
  type CurveFitResult,
} from '../../numeric/optimize/least-squares.js';
import { assertKnownOptions } from '../../numeric/optimize/validation.js';
type f64 = number;

// =============================================================================
// Curve Fitting
// =============================================================================

/** Options accepted by the optional 5th argument of {@link curvefit}. */
export interface CurvefitOptions extends CurveFitOptions {
  /** When `true`, return `{ popt, pcov, infodict, mesg, ier, success }` instead of bare parameters. */
  fullOutput?: boolean;
}

const CURVEFIT_ALLOWED = new Set([
  'sigma',
  'absoluteSigma',
  'bounds',
  'method',
  'jac',
  'loss',
  'fScale',
  'tol',
  'maxfev',
  'fullOutput',
]);

/** Public callable signature for {@link curvefit}. */
export interface CurvefitFn {
  (
    f: CurveModel,
    xs: ScientificVector,
    ys: ScientificVector,
    p0: number[],
    opts?: CurvefitOptions & { fullOutput?: false }
  ): number[];
  (
    f: CurveModel,
    xs: ScientificVector,
    ys: ScientificVector,
    p0: ScientificVector,
    opts: CurvefitOptions & { fullOutput: true }
  ): CurveFitResult;
  (
    f: CurveModel,
    xs: ScientificVector,
    ys: ScientificVector,
    p0: VectorMatrix,
    opts?: CurvefitOptions & { fullOutput?: false }
  ): OutputMatrix;
  (
    f: CurveModel,
    xs: ScientificVector,
    ys: ScientificVector,
    p0: ScientificVector,
    opts?: CurvefitOptions & { fullOutput?: false }
  ): number[] | OutputMatrix;
  (
    f: (x: UnitInstance, params: UnitInstance[]) => UnitInstance,
    xs: readonly UnitInstance[],
    ys: readonly UnitInstance[],
    p0: readonly UnitInstance[]
  ): UnitInstance[];
  (
    f: UnitCurveModel,
    xs: NumericOrUnitVector,
    ys: NumericOrUnitVector,
    p0: NumericOrUnitVector
  ): NumericOrUnit[] | OutputMatrix;
}

/**
 * Nonlinear curve fitting via {@link levenbergMarquardt} on `ys[i] − f(xᵢ, p)` (default),
 * or weighted/bounded/robust least squares ({@link curveFit}) when `opts` is provided.
 *
 * @param f - Model function `f(x, params) => y`
 * @param xs - x data
 * @param ys - y data
 * @param p0 - Initial parameter guess
 * @param opts - Optional weighting (`sigma`, `absoluteSigma`), `bounds`, `method`, `loss`, `fullOutput`
 * @returns Fitted parameters (or {@link CurveFitResult} when `opts.fullOutput` is `true`)
 */
export const curvefit = /* @__PURE__ */ mathTyped('curvefit', {
  'function, any, any, any': curvefitValue,
  'function, any, any, any, Object | undefined': curvefitValue,
}) as CurvefitFn;

type CurveModel = (x: f64, params: number[]) => f64;
type UnitCurveModel = (x: NumericOrUnit, params: NumericOrUnit[]) => NumericOrUnit;

function curvefitValue(
  f: (x: never, params: never) => unknown,
  xData: NumericOrUnitVector,
  yData: NumericOrUnitVector,
  p0: NumericOrUnitVector,
  opts?: CurvefitOptions
): number[] | NumericOrUnit[] | OutputMatrix | CurveFitResult {
  if (opts !== undefined) {
    assertKnownOptions('curvefit', opts, CURVEFIT_ALLOWED);
  }
  const { values: xs, unit: xUnit } = extractNumericOrUnitVector('curvefit', xData, 'xData');
  const { values: ys, unit: yUnit } = extractNumericOrUnitVector('curvefit', yData, 'yData');
  const {
    values: initial,
    units: pUnits,
    hasUnits: pHasUnits,
  } = extractHeterogeneousUnitVector('curvefit', p0, 'p0');

  if (xUnit === null && yUnit === null && !pHasUnits) {
    const model = f as CurveModel;
    if (opts !== undefined) {
      const { fullOutput, ...fitOpts } = opts;
      const res = curveFit(model, xs, ys, initial, fitOpts);
      if (fullOutput) return res;
      return matrixVector(p0) ? vectorResult(p0, res.popt) : res.popt;
    }
    const { x } = levenbergMarquardt(
      (p) =>
        xs.map((xi, i) => {
          const pred = model(xi, p);
          if (isUnitValue(pred)) {
            throw new TypeError(
              `curvefit: model returned a Unit (${pred.formatUnits()}) where a plain number was expected`
            );
          }
          return ys[i] - pred;
        }),
      initial,
      {
        maxIter: 200,
        tol: 1e-12,
      }
    );
    return matrixVector(p0) ? vectorResult(p0, x) : x;
  }

  const xArgs: NumericOrUnit[] = xUnit !== null ? xs.map((xi) => new Unit(xi, xUnit)) : xs;
  const model = f as UnitCurveModel;

  const residual = (pNum: number[]): number[] => {
    for (let j = 0; j < pNum.length; j++) {
      if (!Number.isFinite(pNum[j])) return xs.map(() => NaN);
    }
    const pArgs: NumericOrUnit[] = pNum.map((v, j) =>
      pUnits[j] !== null ? new Unit(v, pUnits[j]!) : v
    );
    return xs.map((_, i) => {
      const pred = model(xArgs[i], pArgs);
      if (yUnit !== null) {
        if (!isUnitValue(pred)) {
          throw new TypeError(
            `curvefit: model returned a non-Unit where a Unit (${yUnit.formatUnits()}) was expected`
          );
        }
        return ys[i] - unitToNumber('curvefit', pred, yUnit, 'model prediction');
      }
      if (isUnitValue(pred)) {
        throw new TypeError(
          `curvefit: model returned a Unit (${pred.formatUnits()}) where a plain number was expected`
        );
      }
      if (typeof pred !== 'number') {
        throw new TypeError('curvefit: model must return a number');
      }
      return ys[i] - pred;
    });
  };

  const { x } = levenbergMarquardt(residual, initial, {
    maxIter: 200,
    tol: 1e-12,
  });

  const fitted: NumericOrUnit[] = x.map((v, j) =>
    pUnits[j] !== null ? wrapUnit(v, pUnits[j]) : v
  );
  if (!matrixVector(p0)) return fitted;
  if (!pHasUnits) return vectorResult(p0, x);
  const shape = collectionSize(p0);
  if (shape.length === 1) return denseOfSize(fitted, [fitted.length]);
  const isRow = shape[0] === 1;
  return denseOfSize(
    isRow ? [fitted] : fitted.map((v) => [v]),
    isRow ? [1, fitted.length] : [fitted.length, 1]
  );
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
