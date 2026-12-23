import { Unit, mathTyped, type UnitInstance } from '@danielsimonjr/mathts-core';
import {
  collectionSize,
  denseOfSize,
  type ScientificVector,
  type VectorMatrix,
} from '@danielsimonjr/mathts-matrix/internal';
import {
  combineUnitScales,
  convertToUnitScale,
  extractHeterogeneousUnitVector,
  extractNumericOrUnitVector,
  isUnitValue,
  offsetFreeUnit,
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
  covarianceWithUnits,
  jacobianAdapter,
  optionInUnit,
  unitBoxBounds,
  withParameterUnits,
  type UnitBoxBounds,
} from '../../numeric/optimizers/unit-least-squares.js';
import {
  curveFit,
  type CurveFitOptions,
  type CurveFitResult,
} from '../../numeric/optimize/least-squares.js';
import {
  fitShiftedExponential,
  fitShiftedLogarithm,
} from '../../numeric/regression-fits/named-curve-fits.js';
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

/** {@link CurvefitOptions} for Unit data or parameters. */
export interface UnitCurvefitOptions extends Omit<
  CurvefitOptions,
  'sigma' | 'bounds' | 'jac' | 'fScale'
> {
  /** Standard deviations of `ys` in its unit, or its covariance matrix in the square of its unit. */
  sigma?: NumericOrUnitVector | readonly (readonly NumericOrUnit[])[];
  /** Box constraints in the units of the parameters. */
  bounds?: UnitBoxBounds;
  /** Analytic Jacobian; entry `(i, j)` has the unit of `ys` over the unit of parameter `j`. */
  jac?: (params: NumericOrUnit[]) => NumericOrUnit[][];
  /** Soft margin of a robust loss. */
  fScale?: NumericOrUnit;
}

/** Result of {@link curvefit} with `fullOutput` for Unit data or parameters. */
export interface UnitCurveFitResult extends Omit<CurveFitResult, 'popt' | 'pcov'> {
  /** Fitted parameters in the units of `p0`. */
  popt: NumericOrUnit[];
  /** Covariance; entry `(i, j)` has the product of the units of the two parameters. */
  pcov: NumericOrUnit[][];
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
    p0: NumericOrUnitVector,
    opts?: UnitCurvefitOptions & { fullOutput?: false }
  ): NumericOrUnit[] | OutputMatrix;
  (
    f: UnitCurveModel,
    xs: NumericOrUnitVector,
    ys: NumericOrUnitVector,
    p0: NumericOrUnitVector,
    opts: UnitCurvefitOptions & { fullOutput: true }
  ): UnitCurveFitResult;
}

/**
 * Nonlinear curve fitting via {@link levenbergMarquardt} on `ys[i] − f(xᵢ, p)` (default),
 * or weighted/bounded/robust least squares ({@link curveFit}) when `opts` is provided.
 *
 * The data and the parameters may be Units. A fitted parameter has the unit of its entry in `p0`, and
 * the model must return the dimension of `ys`; the diagnostics of `infodict` stay numbers, in the units
 * of `ys` and `p0`.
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
  opts?: CurvefitOptions | UnitCurvefitOptions
): number[] | NumericOrUnit[] | OutputMatrix | CurveFitResult | UnitCurveFitResult {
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
      const { fullOutput, ...fitOpts } = opts as CurvefitOptions;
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

  let x: number[];
  if (opts === undefined) {
    ({ x } = levenbergMarquardt(residual, initial, { maxIter: 200, tol: 1e-12 }));
  } else {
    // The same residual as an index model, so that every option of `curveFit` applies.
    const { fullOutput, sigma, bounds, jac, fScale, ...rest } = opts as UnitCurvefitOptions;
    let at: { p: number[]; r: number[] } | undefined;
    const residualAt = (p: number[]): number[] => {
      if (at === undefined || at.p.some((v, j) => v !== p[j])) at = { p: [...p], r: residual(p) };
      return at.r;
    };
    const res = curveFit(
      (i, p) => -residualAt(p)[i],
      xs.map((_, i) => i),
      xs.map(() => 0),
      initial,
      {
        ...rest,
        sigma: sigma && sigmaInUnit(sigma, yUnit),
        bounds: bounds && unitBoxBounds('curvefit', bounds, pUnits),
        jac: jac && jacobianAdapter('curvefit', jac, pUnits, () => yUnit),
        // With sigma the solver sees the residual over sigma, which has no unit.
        fScale:
          fScale === undefined
            ? undefined
            : optionInUnit('curvefit', fScale, sigma ? null : yUnit, 'fScale'),
      }
    );
    if (fullOutput) {
      return {
        ...res,
        popt: withParameterUnits(res.popt, pUnits),
        pcov: covarianceWithUnits(res.pcov, pUnits),
      };
    }
    x = res.popt;
  }

  const fitted = withParameterUnits(x, pUnits);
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

/** The `sigma` option as numbers: deviations in `yUnit`, or a covariance matrix in its square. */
function sigmaInUnit(
  sigma: NonNullable<UnitCurvefitOptions['sigma']>,
  yUnit: UnitInstance | null
): number[] | number[][] {
  if (Array.isArray(sigma) && Array.isArray(sigma[0])) {
    const one = yUnit === null ? 1 : new Unit(1, offsetFreeUnit(yUnit));
    const square = combineUnitScales(one, one, 'multiply');
    return (sigma as readonly unknown[]).map((row, i) =>
      (row as readonly NumericOrUnit[]).map((v, j) =>
        convertToUnitScale('curvefit', v, square, `sigma[${i}][${j}]`)
      )
    );
  }
  const { values, unit } = extractNumericOrUnitVector('curvefit', sigma, 'sigma');
  return values.map((v, i) => optionInUnit('curvefit', wrapUnit(v, unit), yUnit, `sigma[${i}]`));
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

/** Third argument of {@link expfit}. */
export interface ExpfitOptions {
  /** Fit the three parameters of `a * exp(b * x) + c` (default `false`). */
  offset?: boolean;
  /** Initial `[a, b, c]` for the fit with offset. */
  guess?: readonly number[];
}

/** Third argument of {@link logfit}. */
export interface LogfitOptions {
  /** Fit the three parameters of `a * ln(x + b) + c` (default `false`). */
  shift?: boolean;
  /** Initial `[a, b, c]` for the fit with shift. */
  guess?: readonly number[];
}

/** Two-parameter fit with a three-parameter form behind an option or a guess vector. */
function withThirdParameter<Options extends { guess?: readonly number[] }>(
  name: string,
  key: Exclude<keyof Options, 'guess'> & string,
  plain: (xs: number[], ys: number[]) => number[],
  shifted: (xs: number[], ys: number[], guess?: readonly number[]) => number[]
) {
  const two = binaryVectorTransform(name, plain);
  const allowed = new Set([key, 'guess']);
  const run = (
    xs: number[] | VectorMatrix,
    ys: number[] | VectorMatrix,
    third: Options | readonly number[] | undefined
  ): number[] | OutputMatrix => {
    if (third === undefined) return two(xs as number[], ys as number[]);
    let guess: readonly number[] | undefined;
    if (Array.isArray(third)) {
      guess = third;
    } else {
      const options = third as Options;
      assertKnownOptions(name, options, allowed);
      if ((options as Record<string, unknown>)[key] !== true) {
        if (options.guess !== undefined) {
          throw new RangeError(`${name}: guess needs ${key}: true`);
        }
        return two(xs as number[], ys as number[]);
      }
      guess = options.guess;
    }
    return binaryVectorTransform(name, (a: number[], b: number[]) => shifted(a, b, guess))(
      xs as number[],
      ys as number[]
    );
  };
  return mathTyped(name, { 'any, any': two, 'any, any, any': run }) as typeof two &
    ((
      xs: readonly number[],
      ys: readonly number[],
      options: Options | readonly number[]
    ) => number[]);
}

/**
 * Exponential fit: y = a * exp(b * x), by a linear fit of ln(y).
 *
 * With `{ offset: true }` or a guess `[a, b, c]` as third argument (Mathcad `expfit`):
 * least-squares fit of y = a * exp(b * x) + c.
 *
 * @param xs - x data
 * @param ys - y data (must be positive for the fit without offset)
 * @param options - `{ offset, guess }`, or the guess values
 * @returns [a, b] coefficients, or [a, b, c] with offset
 *
 * @example
 * expfit([0, 1, 2, 3], [3, 2, 1.5, 1.25], { offset: true }); // [2, -0.693, 1]
 */
export const expfit = /* @__PURE__ */ withThirdParameter<ExpfitOptions>(
  'expfit',
  'offset',
  (xs: number[], ys: number[]): [f64, f64] =>
    linearFit(
      xs,
      ys,
      (x) => x,
      (y) => Math.log(Math.abs(y) || 1e-15),
      (b, lna) => [Math.exp(lna), b]
    ),
  fitShiftedExponential
);

/**
 * Logarithmic fit: y = a * ln(x) + b.
 *
 * With `{ shift: true }` or a guess `[a, b, c]` as third argument (Mathcad `logfit`):
 * least-squares fit of y = a * ln(x + b) + c.
 *
 * @param xs - x data (must be positive for the fit without shift)
 * @param ys - y data
 * @param options - `{ shift, guess }`, or the guess values
 * @returns [a, b] coefficients, or [a, b, c] with shift
 *
 * @example
 * logfit([0, 1, 3, 7], [1, 3, 5, 7], { shift: true }); // [2.885, 1, 1]
 */
export const logfit = /* @__PURE__ */ withThirdParameter<LogfitOptions>(
  'logfit',
  'shift',
  (xs: number[], ys: number[]): [f64, f64] =>
    linearFit(
      xs,
      ys,
      (x) => Math.log(x),
      (y) => y,
      (a, b) => [a, b]
    ),
  fitShiftedLogarithm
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
