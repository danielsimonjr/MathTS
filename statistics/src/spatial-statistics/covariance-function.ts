import { _lgamma, besselKReal } from '@danielsimonjr/mathts-core/special';
import { type f64 } from '../families/types.js';

/** Supported covariance kernel families for {@link covarianceFunction} (Wolfram `CovarianceFunction`). */
export type CovarianceKernelName =
  | 'squaredExponential'
  | 'rbf'
  | 'exponential'
  | 'ornsteinUhlenbeck'
  | 'matern'
  | 'rationalQuadratic'
  | 'periodic'
  | 'whiteNoise'
  | 'linear'
  | 'brownian'
  | 'fractionalBrownian';

/** Parameters for {@link covarianceFunction}. */
export interface CovarianceFunctionParams {
  /** Marginal variance / amplitude `sigma^2` (default `1`). */
  variance?: f64;
  /** Characteristic length scale `l > 0` (default `1`). */
  lengthScale?: f64;
  /** Smoothness parameter `nu > 0` for Matérn kernel (default `1.5`). */
  nu?: f64;
  /** Scale-mixture shape parameter `alpha > 0` for rational quadratic kernel (default `1`). */
  alpha?: f64;
  /** Period `p > 0` for periodic kernel (default `1`). */
  period?: f64;
  /** Hurst exponent `H in (0, 1)` for fractional Brownian motion (default `0.5`). */
  hurst?: f64;
  /** Offset `c` for linear kernel `variance * (x - c) . (y - c)` (default `0`). */
  offset?: f64;
}

/** A covariance kernel object returned by {@link covarianceFunction}. */
export interface CovarianceKernel {
  /** Kernel family name. */
  readonly name: CovarianceKernelName;
  /** Resolved kernel parameters. */
  readonly params: Required<CovarianceFunctionParams>;
  /** Evaluate covariance `k(x, y)` for scalar or vector locations `x` and `y`. */
  evaluate: (x: f64 | readonly f64[], y: f64 | readonly f64[]) => f64;
  /** Build the Gram covariance matrix `K[i][j] = k(xs[i], ys[j])` (`ys` defaults to `xs`). */
  matrix: (
    xs: readonly (f64 | readonly f64[])[],
    ys?: readonly (f64 | readonly f64[])[]
  ) => f64[][];
}

function asVector(v: f64 | readonly f64[]): readonly f64[] {
  if (typeof v === 'number') return [v];
  if (Array.isArray(v)) return v;
  throw new TypeError('covarianceFunction: locations must be numbers or numeric arrays');
}

function euclideanDist(a: readonly f64[], b: readonly f64[]): f64 {
  if (a.length !== b.length) {
    throw new RangeError(`covarianceFunction: dimension mismatch (${a.length} vs ${b.length})`);
  }
  let sq = 0;
  for (let i = 0; i < a.length; i++) {
    const d = a[i] - b[i];
    sq += d * d;
  }
  return Math.sqrt(sq);
}

const VALID_KERNELS: ReadonlySet<string> = new Set<CovarianceKernelName>([
  'squaredExponential',
  'rbf',
  'exponential',
  'ornsteinUhlenbeck',
  'matern',
  'rationalQuadratic',
  'periodic',
  'whiteNoise',
  'linear',
  'brownian',
  'fractionalBrownian',
]);

/**
 * Create a stationary or process covariance kernel function (Wolfram `CovarianceFunction`).
 *
 * Supported families:
 * - `'squaredExponential'` / `'rbf'`: `sigma^2 * exp(-r^2 / (2 * l^2))`
 * - `'exponential'` / `'ornsteinUhlenbeck'`: `sigma^2 * exp(-r / l)`
 * - `'matern'`: exact closed forms for `nu = 0.5, 1.5, 2.5` and general `nu > 0` via `K_nu`
 * - `'rationalQuadratic'`: `sigma^2 * (1 + r^2 / (2 * alpha * l^2))^(-alpha)`
 * - `'periodic'`: `sigma^2 * exp(-2 * sin^2(pi * r / period) / l^2)`
 * - `'whiteNoise'`: `sigma^2` when `r === 0`, else `0`
 * - `'linear'`: `sigma^2 * sum_i (x_i - offset)(y_i - offset)`
 * - `'brownian'`: `sigma^2 * min(x, y)` (for `x, y >= 0`)
 * - `'fractionalBrownian'`: `0.5 * sigma^2 * (|x|^{2H} + |y|^{2H} - |x - y|^{2H})`
 *
 * @param name - Kernel family name
 * @param params - Optional kernel hyperparameters
 * @returns {@link CovarianceKernel}
 */
export function covarianceFunction(
  name: CovarianceKernelName,
  params: CovarianceFunctionParams = {}
): CovarianceKernel {
  if (typeof name !== 'string' || !VALID_KERNELS.has(name)) {
    throw new TypeError(`covarianceFunction: unknown kernel "${String(name)}"`);
  }
  const variance = params.variance ?? 1;
  const lengthScale = params.lengthScale ?? 1;
  const nu = params.nu ?? 1.5;
  const alpha = params.alpha ?? 1;
  const period = params.period ?? 1;
  const hurst = params.hurst ?? 0.5;
  const offset = params.offset ?? 0;

  if (!Number.isFinite(variance) || variance < 0) {
    throw new RangeError('covarianceFunction: variance must be finite and non-negative');
  }
  if (!Number.isFinite(lengthScale) || lengthScale <= 0) {
    throw new RangeError('covarianceFunction: lengthScale must be finite and positive');
  }
  if (!Number.isFinite(nu) || nu <= 0) {
    throw new RangeError('covarianceFunction: nu must be finite and positive');
  }
  if (!Number.isFinite(alpha) || alpha <= 0) {
    throw new RangeError('covarianceFunction: alpha must be finite and positive');
  }
  if (!Number.isFinite(period) || period <= 0) {
    throw new RangeError('covarianceFunction: period must be finite and positive');
  }
  if (!Number.isFinite(hurst) || hurst <= 0 || hurst >= 1) {
    throw new RangeError('covarianceFunction: hurst must be in (0, 1)');
  }

  const resolved: Required<CovarianceFunctionParams> = {
    variance,
    lengthScale,
    nu,
    alpha,
    period,
    hurst,
    offset,
  };

  const evaluate = (xIn: f64 | readonly f64[], yIn: f64 | readonly f64[]): f64 => {
    const x = asVector(xIn);
    const y = asVector(yIn);
    if (x.some(Number.isNaN) || y.some(Number.isNaN)) return NaN;

    switch (name) {
      case 'squaredExponential':
      case 'rbf': {
        const r = euclideanDist(x, y);
        const z = r / lengthScale;
        return variance * Math.exp(-0.5 * z * z);
      }
      case 'exponential':
      case 'ornsteinUhlenbeck': {
        const r = euclideanDist(x, y);
        return variance * Math.exp(-r / lengthScale);
      }
      case 'matern': {
        const r = euclideanDist(x, y);
        if (r === 0) return variance;
        const scaled = (Math.sqrt(2 * nu) * r) / lengthScale;
        if (nu === 0.5) return variance * Math.exp(-r / lengthScale);
        if (nu === 1.5) return variance * (1 + scaled) * Math.exp(-scaled);
        if (nu === 2.5) return variance * (1 + scaled + (scaled * scaled) / 3) * Math.exp(-scaled);
        const logCoeff = (1 - nu) * Math.LN2 - _lgamma(nu) + nu * Math.log(scaled);
        return variance * besselKReal(nu, scaled, Math.exp(logCoeff));
      }
      case 'rationalQuadratic': {
        const r = euclideanDist(x, y);
        const z = r / lengthScale;
        return variance * Math.pow(1 + (z * z) / (2 * alpha), -alpha);
      }
      case 'periodic': {
        const r = euclideanDist(x, y);
        const s = Math.sin((Math.PI * r) / period);
        return variance * Math.exp((-2 * s * s) / (lengthScale * lengthScale));
      }
      case 'whiteNoise': {
        const r = euclideanDist(x, y);
        return r === 0 ? variance : 0;
      }
      case 'linear': {
        if (x.length !== y.length) {
          throw new RangeError(
            `covarianceFunction: dimension mismatch (${x.length} vs ${y.length})`
          );
        }
        let dot = 0;
        for (let i = 0; i < x.length; i++) dot += (x[i] - offset) * (y[i] - offset);
        return variance * dot;
      }
      case 'brownian': {
        if (x.length !== 1 || y.length !== 1) {
          throw new RangeError(
            'covarianceFunction: brownian kernel requires 1-D non-negative times'
          );
        }
        if (x[0] < 0 || y[0] < 0) return 0;
        return variance * Math.min(x[0], y[0]);
      }
      case 'fractionalBrownian': {
        if (x.length !== 1 || y.length !== 1) {
          throw new RangeError('covarianceFunction: fractionalBrownian kernel requires 1-D times');
        }
        const twoH = 2 * hurst;
        return (
          0.5 *
          variance *
          (Math.pow(Math.abs(x[0]), twoH) +
            Math.pow(Math.abs(y[0]), twoH) -
            Math.pow(Math.abs(x[0] - y[0]), twoH))
        );
      }
      default: {
        const exhaustive: never = name;
        throw new TypeError(`covarianceFunction: unknown kernel "${String(exhaustive)}"`);
      }
    }
  };

  const matrix = (
    xs: readonly (f64 | readonly f64[])[],
    ys?: readonly (f64 | readonly f64[])[]
  ): f64[][] => {
    const right = ys ?? xs;
    const out: f64[][] = new Array<f64[]>(xs.length);
    for (let i = 0; i < xs.length; i++) {
      const row = new Array<f64>(right.length);
      for (let j = 0; j < right.length; j++) {
        row[j] = evaluate(xs[i], right[j]);
      }
      out[i] = row;
    }
    return out;
  };

  return { name, params: resolved, evaluate, matrix };
}
