/**
 * Generic bounded MLE distribution fitting, folded (`|X|`) distribution transform,
 * hypothesis/confidence descriptors, and Barlow-Proschan reliability importance (#1683).
 *
 * Covers:
 * - `fit` (Row 42 — generic MLE over 19 named distributions or custom logPdf/pdf with bounds)
 * - `statsAbs` / `rvAbs` (Row 67 — SciPy `scipy.stats.abs(X)` folded distribution transform)
 * - `AlternativeHypothesis` (Row 69), `ConfidenceLevel` (Row 89), `ConfidenceTransform` (Row 90)
 * - `BarlowProschanImportance` (Row 73)
 *
 * @packageDocumentation
 */
import { numberVector, type VectorMatrix } from '@danielsimonjr/mathts-matrix/internal';
import { lgamma as _lgamma } from '../probability-laws/error-beta-gamma.js';
import { normalQuantile, studentTQuantile } from './cdf-quantile.js';
import { exponentialDist } from '../api-bindings/distribution-objects.js';
import type { Distribution, SampleNOptions } from '../families/types.js';
import { buildDistribution } from '../families/family-core/distribution-builder.js';

type NumericSequence = readonly number[] | Float64Array | VectorMatrix;

/** Built-in distribution family names supported by {@link fit}. */
export type FitFamilyName =
  | 'normal'
  | 'exponential'
  | 'lognormal'
  | 'poisson'
  | 'gamma'
  | 'beta'
  | 'weibull'
  | 'uniform'
  | 'cauchy'
  | 'laplace'
  | 'logistic'
  | 'pareto'
  | 'rayleigh'
  | 'gumbel'
  | 'invgauss'
  | 'chi2'
  | 't'
  | 'binomial'
  | 'geometric';

/** Custom distribution specification for {@link fit}. */
export interface CustomFitSpec {
  /** Ordered names of parameters to estimate. */
  paramNames: readonly string[];
  /** Log-density / log-PMF evaluated at datum `x` and parameter vector `params`. */
  logPdf?: (x: number, params: readonly number[]) => number;
  /** Density / PMF evaluated at datum `x` and parameter vector `params` (used if `logPdf` omitted). */
  pdf?: (x: number, params: readonly number[]) => number;
  /** Optional initial guess vector matching `paramNames`. */
  initialGuess?: readonly number[];
  /** Optional default box bounds matching `paramNames`. */
  bounds?: readonly [number, number][];
}

/** Bounds specification for {@link fit}: named map or positional `[lo, hi][]`. */
export type FitBounds =
  Record<string, readonly [number, number]> | readonly (readonly [number, number])[];

/** Options for {@link fit}. */
export interface FitOptions {
  /** Box bounds on parameters (named map or positional array). */
  bounds?: FitBounds;
  /** Optional starting point (named map or positional array). */
  guess?: Record<string, number> | readonly number[];
  /** Convergence tolerance for Nelder-Mead NLLF (default `1e-10`). */
  tol?: number;
  /** Maximum simplex iterations (default `2000`). */
  maxIter?: number;
}

/** Result of generic bounded MLE {@link fit}. */
export interface FitResult {
  /** Fitted parameter values keyed by parameter name. */
  params: Record<string, number>;
  /** Fitted parameter values in canonical positional order. */
  paramVector: number[];
  /** Maximized log-likelihood. */
  logLikelihood: number;
  /** Minimized negative log-likelihood (`-logLikelihood`). */
  nllf: number;
  /** Akaike Information Criterion `2k - 2 * logLikelihood`. */
  aic: number;
  /** Bayesian Information Criterion `k * ln(n) - 2 * logLikelihood`. */
  bic: number;
  /** True when the optimizer converged cleanly. */
  success: boolean;
  /** Optimizer iterations used (`0` for exact closed-form solutions). */
  iterations: number;
}

/** Alternative hypothesis specification for {@link AlternativeHypothesis}. */
export type AlternativeHypothesisInput =
  | 'TwoSided'
  | 'Greater'
  | 'Less'
  | 'Unequal'
  | 'two-sided'
  | 'greater'
  | 'less'
  | 'both'
  | 'right'
  | 'left'
  | '!='
  | '>'
  | '<';

/** Normalized descriptor returned by {@link AlternativeHypothesis}. */
export interface AlternativeHypothesisSpec {
  /** Wolfram canonical name (`'TwoSided' | 'Greater' | 'Less'`). */
  wolfram: 'TwoSided' | 'Greater' | 'Less';
  /** SciPy canonical name (`'two-sided' | 'greater' | 'less'`). */
  scipy: 'two-sided' | 'greater' | 'less';
  /** MATLAB canonical tail (`'both' | 'right' | 'left'`). */
  tail: 'both' | 'right' | 'left';
  /** Convert a two-sided p-value and test-statistic sign into the p-value for this alternative. */
  pValueFromTwoSided: (twoSidedP: number, statisticSign: number) => number;
}

/** Descriptor returned by {@link ConfidenceLevel}. */
export interface ConfidenceLevelSpec {
  /** Confidence level `1 - alpha` in `(0, 1)`. */
  level: number;
  /** Significance level `alpha = 1 - level`. */
  alpha: number;
  /** Two-sided standard normal critical value `z_{1 - alpha/2}`. */
  zCritical: number;
  /** Two-sided Student-t critical value `t_{1 - alpha/2, df}`. */
  tCritical: (df: number) => number;
}

/** Built-in transform names for {@link ConfidenceTransform}. */
export type ConfidenceTransformName =
  'identity' | 'log' | 'logit' | 'probit' | 'fisher-z' | 'arcsine';

/** Custom monotonic transform pair for {@link ConfidenceTransform}. */
export interface CustomConfidenceTransform {
  /** Strictly monotonic forward transform `g(theta)`. */
  forward: (theta: number) => number;
  /** Exact inverse transform `g^{-1}(eta)`. */
  inverse: (eta: number) => number;
}

/** Result of {@link ConfidenceTransform}. */
export interface ConfidenceTransformSpec {
  /** Transform name. */
  name: string;
  /** Forward map `theta -> eta`. */
  forward: (theta: number) => number;
  /** Inverse map `eta -> theta`. */
  inverse: (eta: number) => number;
  /** Transform a confidence interval `[lo, hi]` from transformed space back to parameter space. */
  invertInterval: (interval: readonly [number, number]) => [number, number];
  /** Build an interval in transformed space from `(thetaHat, seTransformed, zCritical)` and invert it. */
  interval: (thetaHat: number, seTransformed: number, zCritical?: number) => [number, number];
}

/** System structure specification for {@link BarlowProschanImportance}. */
export type ReliabilitySystemSpec =
  | 'series'
  | 'parallel'
  | { type: 'series' }
  | { type: 'parallel' }
  | { type: 'k-out-of-n'; k: number }
  | { structure: (working: readonly boolean[]) => boolean };

const FIT_OPT_KEYS = new Set(['bounds', 'guess', 'tol', 'maxIter']);
const LOG_2PI = Math.log(2 * Math.PI);
const EPS_POS = 1e-9;

function assertKeys(fn: string, obj: object, allowed: ReadonlySet<string>): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) throw new TypeError(`${fn}: unknown option "${key}"`);
  }
}

interface InternalFamily {
  paramNames: readonly string[];
  defaultBounds: readonly [number, number][];
  logPdf: (x: number, p: readonly number[]) => number;
  guess: (xs: readonly number[]) => number[];
  closedForm?: (xs: readonly number[]) => number[] | null;
}

function meanAndPopVar(xs: readonly number[]): {
  mean: number;
  variance: number;
  min: number;
  max: number;
} {
  const n = xs.length;
  let sum = 0;
  let lo = Number.POSITIVE_INFINITY;
  let hi = Number.NEGATIVE_INFINITY;
  for (let i = 0; i < n; i++) {
    const v = xs[i];
    sum += v;
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  const mean = sum / n;
  let ss = 0;
  for (let i = 0; i < n; i++) {
    const d = xs[i] - mean;
    ss += d * d;
  }
  return { mean, variance: ss / n, min: lo, max: hi };
}

function getBuiltinFamily(name: FitFamilyName): InternalFamily {
  switch (name) {
    case 'normal':
      return {
        paramNames: ['loc', 'scale'],
        defaultBounds: [
          [-1e12, 1e12],
          [EPS_POS, 1e12],
        ],
        logPdf: (x, [mu, s]) => {
          if (!(s > 0)) return Number.NEGATIVE_INFINITY;
          const z = (x - mu) / s;
          return -0.5 * z * z - Math.log(s) - 0.5 * LOG_2PI;
        },
        guess: (xs) => {
          const { mean, variance } = meanAndPopVar(xs);
          return [mean, Math.max(EPS_POS, Math.sqrt(variance))];
        },
        closedForm: (xs) => {
          const { mean, variance } = meanAndPopVar(xs);
          return variance > 0 ? [mean, Math.sqrt(variance)] : null;
        },
      };
    case 'exponential':
      return {
        paramNames: ['scale'],
        defaultBounds: [[EPS_POS, 1e12]],
        logPdf: (x, [scale]) =>
          x < 0 || !(scale > 0) ? Number.NEGATIVE_INFINITY : -Math.log(scale) - x / scale,
        guess: (xs) => [Math.max(EPS_POS, meanAndPopVar(xs).mean)],
        closedForm: (xs) => {
          const { mean, min } = meanAndPopVar(xs);
          return min >= 0 && mean > 0 ? [mean] : null;
        },
      };
    case 'lognormal':
      return {
        paramNames: ['mu', 'sigma'],
        defaultBounds: [
          [-1e6, 1e6],
          [EPS_POS, 1e6],
        ],
        logPdf: (x, [mu, s]) => {
          if (!(x > 0) || !(s > 0)) return Number.NEGATIVE_INFINITY;
          const lx = Math.log(x);
          const z = (lx - mu) / s;
          return -0.5 * z * z - Math.log(s) - lx - 0.5 * LOG_2PI;
        },
        guess: (xs) => {
          const logs = xs.map((v) => Math.log(Math.max(EPS_POS, v)));
          const { mean, variance } = meanAndPopVar(logs);
          return [mean, Math.max(EPS_POS, Math.sqrt(variance))];
        },
        closedForm: (xs) => {
          if (xs.some((v) => !(v > 0))) return null;
          const logs = xs.map((v) => Math.log(v));
          const { mean, variance } = meanAndPopVar(logs);
          return variance > 0 ? [mean, Math.sqrt(variance)] : null;
        },
      };
    case 'poisson':
      return {
        paramNames: ['lambda'],
        defaultBounds: [[EPS_POS, 1e12]],
        logPdf: (k, [lam]) => {
          if (k < 0 || !Number.isInteger(k) || !(lam > 0)) return Number.NEGATIVE_INFINITY;
          return -lam + k * Math.log(lam) - (_lgamma(k + 1) as number);
        },
        guess: (xs) => [Math.max(EPS_POS, meanAndPopVar(xs).mean)],
        closedForm: (xs) => {
          const { mean, min } = meanAndPopVar(xs);
          return min >= 0 && mean > 0 && xs.every((v) => Number.isInteger(v)) ? [mean] : null;
        },
      };
    case 'gamma':
      return {
        paramNames: ['shape', 'scale'],
        defaultBounds: [
          [EPS_POS, 1e6],
          [EPS_POS, 1e12],
        ],
        logPdf: (x, [a, s]) => {
          if (!(x > 0) || !(a > 0) || !(s > 0)) return Number.NEGATIVE_INFINITY;
          return (a - 1) * Math.log(x) - x / s - (_lgamma(a) as number) - a * Math.log(s);
        },
        guess: (xs) => {
          const { mean, variance } = meanAndPopVar(xs);
          const v = Math.max(EPS_POS, variance);
          const shape = Math.max(EPS_POS, (mean * mean) / v);
          const scale = Math.max(EPS_POS, v / Math.max(EPS_POS, mean));
          return [shape, scale];
        },
      };
    case 'beta':
      return {
        paramNames: ['a', 'b'],
        defaultBounds: [
          [EPS_POS, 1e6],
          [EPS_POS, 1e6],
        ],
        logPdf: (x, [a, b]) => {
          if (!(x > 0 && x < 1) || !(a > 0) || !(b > 0)) return Number.NEGATIVE_INFINITY;
          const logB = (_lgamma(a) as number) + (_lgamma(b) as number) - (_lgamma(a + b) as number);
          return (a - 1) * Math.log(x) + (b - 1) * Math.log(1 - x) - logB;
        },
        guess: (xs) => {
          const { mean, variance } = meanAndPopVar(xs);
          const m = Math.max(1e-3, Math.min(1 - 1e-3, mean));
          const v = Math.max(1e-6, Math.min(m * (1 - m) * 0.99, variance));
          const common = (m * (1 - m)) / v - 1;
          return [Math.max(0.1, m * common), Math.max(0.1, (1 - m) * common)];
        },
      };
    case 'weibull':
      return {
        paramNames: ['shape', 'scale'],
        defaultBounds: [
          [EPS_POS, 1e4],
          [EPS_POS, 1e12],
        ],
        logPdf: (x, [k, lam]) => {
          if (!(x > 0) || !(k > 0) || !(lam > 0)) return Number.NEGATIVE_INFINITY;
          const r = x / lam;
          return Math.log(k) - Math.log(lam) + (k - 1) * Math.log(r) - Math.pow(r, k);
        },
        guess: (xs) => {
          const { mean } = meanAndPopVar(xs);
          return [1.5, Math.max(EPS_POS, mean)];
        },
      };
    case 'uniform':
      return {
        paramNames: ['loc', 'scale'],
        defaultBounds: [
          [-1e12, 1e12],
          [EPS_POS, 1e12],
        ],
        logPdf: (x, [loc, scale]) =>
          !(scale > 0) || x < loc || x > loc + scale ? Number.NEGATIVE_INFINITY : -Math.log(scale),
        guess: (xs) => {
          const { min, max } = meanAndPopVar(xs);
          return [min, Math.max(EPS_POS, max - min)];
        },
        closedForm: (xs) => {
          const { min, max } = meanAndPopVar(xs);
          return max > min ? [min, max - min] : null;
        },
      };
    case 'cauchy':
      return {
        paramNames: ['loc', 'scale'],
        defaultBounds: [
          [-1e12, 1e12],
          [EPS_POS, 1e12],
        ],
        logPdf: (x, [x0, g]) => {
          if (!(g > 0)) return Number.NEGATIVE_INFINITY;
          const z = (x - x0) / g;
          return -Math.log(Math.PI * g) - Math.log1p(z * z);
        },
        guess: (xs) => {
          const s = [...xs].sort((a, b) => a - b);
          const med = s[Math.floor(s.length / 2)];
          const iqrApprox = Math.max(
            EPS_POS,
            0.5 * (s[Math.floor(0.75 * s.length)] - s[Math.floor(0.25 * s.length)])
          );
          return [med, iqrApprox];
        },
      };
    case 'laplace':
      return {
        paramNames: ['loc', 'scale'],
        defaultBounds: [
          [-1e12, 1e12],
          [EPS_POS, 1e12],
        ],
        logPdf: (x, [mu, b]) =>
          !(b > 0) ? Number.NEGATIVE_INFINITY : -Math.log(2 * b) - Math.abs(x - mu) / b,
        guess: (xs) => {
          const s = [...xs].sort((a, b) => a - b);
          const m =
            s.length % 2 === 1
              ? s[Math.floor(s.length / 2)]
              : 0.5 * (s[s.length / 2 - 1] + s[s.length / 2]);
          const b = xs.reduce((acc, v) => acc + Math.abs(v - m), 0) / xs.length;
          return [m, Math.max(EPS_POS, b)];
        },
        closedForm: (xs) => {
          const s = [...xs].sort((a, b) => a - b);
          const m =
            s.length % 2 === 1
              ? s[Math.floor(s.length / 2)]
              : 0.5 * (s[s.length / 2 - 1] + s[s.length / 2]);
          const b = xs.reduce((acc, v) => acc + Math.abs(v - m), 0) / xs.length;
          return b > 0 ? [m, b] : null;
        },
      };
    case 'logistic':
      return {
        paramNames: ['loc', 'scale'],
        defaultBounds: [
          [-1e12, 1e12],
          [EPS_POS, 1e12],
        ],
        logPdf: (x, [mu, s]) => {
          if (!(s > 0)) return Number.NEGATIVE_INFINITY;
          const z = Math.abs((x - mu) / s);
          return -z - Math.log(s) - 2 * Math.log1p(Math.exp(-z));
        },
        guess: (xs) => {
          const { mean, variance } = meanAndPopVar(xs);
          return [mean, Math.max(EPS_POS, Math.sqrt(3 * variance) / Math.PI)];
        },
      };
    case 'pareto':
      return {
        paramNames: ['shape', 'scale'],
        defaultBounds: [
          [EPS_POS, 1e6],
          [EPS_POS, 1e12],
        ],
        logPdf: (x, [a, xm]) => {
          if (!(a > 0) || !(xm > 0) || x < xm) return Number.NEGATIVE_INFINITY;
          return Math.log(a) + a * Math.log(xm) - (a + 1) * Math.log(x);
        },
        guess: (xs) => {
          const { min } = meanAndPopVar(xs);
          const xm = Math.max(EPS_POS, min);
          const denom = xs.reduce((acc, v) => acc + Math.log(Math.max(xm, v) / xm), 0);
          return [denom > 0 ? xs.length / denom : 1, xm];
        },
        closedForm: (xs) => {
          const { min } = meanAndPopVar(xs);
          if (!(min > 0)) return null;
          const denom = xs.reduce((acc, v) => acc + Math.log(v / min), 0);
          return denom > 0 ? [xs.length / denom, min] : null;
        },
      };
    case 'rayleigh':
      return {
        paramNames: ['scale'],
        defaultBounds: [[EPS_POS, 1e12]],
        logPdf: (x, [s]) =>
          x < 0 || !(s > 0)
            ? Number.NEGATIVE_INFINITY
            : Math.log(x) - 2 * Math.log(s) - (x * x) / (2 * s * s),
        guess: (xs) => [
          Math.max(EPS_POS, Math.sqrt(xs.reduce((acc, v) => acc + v * v, 0) / (2 * xs.length))),
        ],
        closedForm: (xs) => {
          if (xs.some((v) => v < 0)) return null;
          const s = Math.sqrt(xs.reduce((acc, v) => acc + v * v, 0) / (2 * xs.length));
          return s > 0 ? [s] : null;
        },
      };
    case 'gumbel':
      return {
        paramNames: ['loc', 'scale'],
        defaultBounds: [
          [-1e12, 1e12],
          [EPS_POS, 1e12],
        ],
        logPdf: (x, [mu, beta]) => {
          if (!(beta > 0)) return Number.NEGATIVE_INFINITY;
          const z = (x - mu) / beta;
          return -Math.log(beta) - z - Math.exp(-z);
        },
        guess: (xs) => {
          const { mean, variance } = meanAndPopVar(xs);
          const beta = Math.max(EPS_POS, Math.sqrt(6 * variance) / Math.PI);
          return [mean - 0.5772156649 * beta, beta];
        },
      };
    case 'invgauss':
      return {
        paramNames: ['mu', 'lambda'],
        defaultBounds: [
          [EPS_POS, 1e12],
          [EPS_POS, 1e12],
        ],
        logPdf: (x, [mu, lam]) => {
          if (!(x > 0) || !(mu > 0) || !(lam > 0)) return Number.NEGATIVE_INFINITY;
          const diff = x - mu;
          return (
            0.5 * (Math.log(lam) - LOG_2PI - 3 * Math.log(x)) -
            (lam * diff * diff) / (2 * mu * mu * x)
          );
        },
        guess: (xs) => {
          const { mean } = meanAndPopVar(xs);
          const denom = xs.reduce(
            (acc, v) => acc + (1 / Math.max(EPS_POS, v) - 1 / Math.max(EPS_POS, mean)),
            0
          );
          return [Math.max(EPS_POS, mean), denom > 0 ? xs.length / denom : 1];
        },
        closedForm: (xs) => {
          if (xs.some((v) => !(v > 0))) return null;
          const { mean } = meanAndPopVar(xs);
          const denom = xs.reduce((acc, v) => acc + (1 / v - 1 / mean), 0);
          return denom > 0 ? [mean, xs.length / denom] : null;
        },
      };
    case 'chi2':
      return {
        paramNames: ['df'],
        defaultBounds: [[EPS_POS, 1e6]],
        logPdf: (x, [k]) => {
          if (!(x > 0) || !(k > 0)) return Number.NEGATIVE_INFINITY;
          const h = 0.5 * k;
          return (h - 1) * Math.log(x) - 0.5 * x - h * Math.LN2 - (_lgamma(h) as number);
        },
        guess: (xs) => [Math.max(EPS_POS, meanAndPopVar(xs).mean)],
      };
    case 't':
      return {
        paramNames: ['df', 'loc', 'scale'],
        defaultBounds: [
          [0.5, 1e4],
          [-1e12, 1e12],
          [EPS_POS, 1e12],
        ],
        logPdf: (x, [df, loc, scale]) => {
          if (!(df > 0) || !(scale > 0)) return Number.NEGATIVE_INFINITY;
          const z = (x - loc) / scale;
          return (
            (_lgamma(0.5 * (df + 1)) as number) -
            (_lgamma(0.5 * df) as number) -
            0.5 * Math.log(df * Math.PI) -
            Math.log(scale) -
            0.5 * (df + 1) * Math.log1p((z * z) / df)
          );
        },
        guess: (xs) => {
          const { mean, variance } = meanAndPopVar(xs);
          return [5, mean, Math.max(EPS_POS, Math.sqrt(variance))];
        },
      };
    case 'binomial':
      return {
        paramNames: ['n', 'p'],
        defaultBounds: [
          [1, 1e6],
          [EPS_POS, 1 - EPS_POS],
        ],
        logPdf: (k, [nVal, p]) => {
          const n = Math.round(nVal);
          if (!Number.isInteger(k) || k < 0 || k > n || !(p > 0 && p < 1)) {
            return Number.NEGATIVE_INFINITY;
          }
          return (
            (_lgamma(n + 1) as number) -
            (_lgamma(k + 1) as number) -
            (_lgamma(n - k + 1) as number) +
            k * Math.log(p) +
            (n - k) * Math.log(1 - p)
          );
        },
        guess: (xs) => {
          const { mean, max } = meanAndPopVar(xs);
          const n = Math.max(1, Math.ceil(max));
          return [n, Math.max(EPS_POS, Math.min(1 - EPS_POS, mean / n))];
        },
      };
    case 'geometric':
      return {
        paramNames: ['p'],
        defaultBounds: [[EPS_POS, 1 - EPS_POS]],
        logPdf: (k, [p]) => {
          if (!Number.isInteger(k) || k < 1 || !(p > 0 && p <= 1)) return Number.NEGATIVE_INFINITY;
          return Math.log(p) + (k - 1) * Math.log(1 - p);
        },
        guess: (xs) => [
          Math.max(EPS_POS, Math.min(1 - EPS_POS, 1 / Math.max(1, meanAndPopVar(xs).mean))),
        ],
        closedForm: (xs) => {
          if (xs.some((v) => !Number.isInteger(v) || v < 1)) return null;
          const { mean } = meanAndPopVar(xs);
          const p = 1 / mean;
          return p > 0 && p < 1 ? [p] : null;
        },
      };
    default: {
      const _exhaustive: never = name;
      throw new TypeError(`fit: unknown distribution '${_exhaustive as string}'`);
    }
  }
}

function clampToBounds(v: readonly number[], bounds: readonly [number, number][]): number[] {
  return v.map((x, i) => Math.max(bounds[i][0], Math.min(bounds[i][1], x)));
}

function withinBounds(v: readonly number[], bounds: readonly [number, number][]): boolean {
  for (let i = 0; i < v.length; i++) {
    if (v[i] < bounds[i][0] || v[i] > bounds[i][1]) return false;
  }
  return true;
}

/** Bounded Nelder-Mead simplex minimizer. */
function boundedNelderMead(
  objective: (p: readonly number[]) => number,
  x0: readonly number[],
  bounds: readonly [number, number][],
  tol: number,
  maxIter: number
): { x: number[]; fx: number; iterations: number; converged: boolean } {
  const d = x0.length;
  const start = clampToBounds(x0, bounds);
  const evalClamped = (p: readonly number[]): { pt: number[]; val: number } => {
    const pt = clampToBounds(p, bounds);
    const val = objective(pt);
    return { pt, val: Number.isFinite(val) ? val : 1e300 };
  };

  if (d === 1) {
    // 1D global bracket probe (linear + log-spaced when positive) + golden-section refinement
    const [lo, hi] = bounds[0];
    if (lo === hi) {
      const r = evalClamped([lo]);
      return { x: r.pt, fx: r.val, iterations: 0, converged: true };
    }
    const probes: number[] = [lo, hi, start[0]];
    const nLin = 40;
    for (let i = 1; i < nLin; i++) probes.push(lo + ((hi - lo) * i) / nLin);
    if (lo > 0 && hi / lo > 10) {
      const logLo = Math.log(lo);
      const logHi = Math.log(hi);
      for (let i = 1; i < 60; i++) probes.push(Math.exp(logLo + ((logHi - logLo) * i) / 60));
    }
    probes.sort((a, b) => a - b);
    let bestIdx = 0;
    let bestVal = Number.POSITIVE_INFINITY;
    for (let i = 0; i < probes.length; i++) {
      const v = evalClamped([probes[i]]).val;
      if (v < bestVal) {
        bestVal = v;
        bestIdx = i;
      }
    }
    let a = bestIdx > 0 ? probes[bestIdx - 1] : lo;
    let b = bestIdx < probes.length - 1 ? probes[bestIdx + 1] : hi;
    const invPhi = (Math.sqrt(5) - 1) / 2;
    let c = b - invPhi * (b - a);
    let e = a + invPhi * (b - a);
    let fc = evalClamped([c]).val;
    let fe = evalClamped([e]).val;
    let iter = 0;
    for (; iter < maxIter; iter++) {
      if (b - a <= tol * Math.max(1, Math.abs(0.5 * (a + b)))) break;
      if (fc < fe) {
        b = e;
        e = c;
        fe = fc;
        c = b - invPhi * (b - a);
        fc = evalClamped([c]).val;
      } else {
        a = c;
        c = e;
        fc = fe;
        e = a + invPhi * (b - a);
        fe = evalClamped([e]).val;
      }
    }
    const mid = 0.5 * (a + b);
    const res = evalClamped([mid]);
    return { x: res.pt, fx: res.val, iterations: iter, converged: true };
  }

  const simplex: Array<{ pt: number[]; val: number }> = [evalClamped(start)];
  for (let i = 0; i < d; i++) {
    const pt = [...start];
    const span = bounds[i][1] - bounds[i][0];
    let delta = Math.max(0.05 * Math.abs(pt[i]), 0.05);
    if (Number.isFinite(span)) delta = Math.min(delta, 0.25 * span);
    pt[i] = pt[i] + delta <= bounds[i][1] ? pt[i] + delta : pt[i] - delta;
    simplex.push(evalClamped(pt));
  }

  let iter = 0;
  let converged = false;
  for (; iter < maxIter; iter++) {
    simplex.sort((a, b) => a.val - b.val);
    const fSpread = simplex[d].val - simplex[0].val;
    let xSpread = 0;
    for (let i = 1; i <= d; i++) {
      for (let j = 0; j < d; j++) {
        const diff = Math.abs(simplex[i].pt[j] - simplex[0].pt[j]);
        if (diff > xSpread) xSpread = diff;
      }
    }
    if (fSpread <= tol && xSpread <= tol) {
      converged = true;
      break;
    }

    const centroid = new Array<number>(d).fill(0);
    for (let i = 0; i < d; i++) {
      for (let j = 0; j < d; j++) centroid[j] += simplex[i].pt[j];
    }
    for (let j = 0; j < d; j++) centroid[j] /= d;

    const worst = simplex[d];
    const reflected = evalClamped(centroid.map((c, j) => c + (c - worst.pt[j])));
    if (reflected.val < simplex[0].val) {
      const expanded = evalClamped(centroid.map((c, j) => c + 2 * (reflected.pt[j] - c)));
      simplex[d] = expanded.val < reflected.val ? expanded : reflected;
    } else if (reflected.val < simplex[d - 1].val) {
      simplex[d] = reflected;
    } else {
      const target = reflected.val < worst.val ? reflected : worst;
      const contracted = evalClamped(centroid.map((c, j) => c + 0.5 * (target.pt[j] - c)));
      if (contracted.val < target.val) {
        simplex[d] = contracted;
      } else {
        for (let i = 1; i <= d; i++) {
          simplex[i] = evalClamped(simplex[0].pt.map((b, j) => b + 0.5 * (simplex[i].pt[j] - b)));
        }
      }
    }
  }
  simplex.sort((a, b) => a.val - b.val);
  return { x: simplex[0].pt, fx: simplex[0].val, iterations: iter, converged };
}

/**
 * Generic bounded maximum-likelihood distribution fitting, matching `scipy.stats.fit`.
 *
 * Accepts either a built-in distribution name (19 families) or a custom `{ paramNames, logPdf | pdf }`
 * specification, optional box `bounds`, and optional initial `guess`.
 *
 * @param dist - Built-in family name or custom {@link CustomFitSpec}
 * @param data - Non-empty finite numeric sample
 * @param boundsOrOpts - Optional parameter bounds or {@link FitOptions}
 * @param opts - Optional {@link FitOptions} when `bounds` is passed as 3rd argument
 * @returns A {@link FitResult} with `params`, `paramVector`, `logLikelihood`, `nllf`, `aic`, `bic`
 */
export function fit(
  dist: FitFamilyName | CustomFitSpec,
  data: NumericSequence,
  boundsOrOpts?: FitBounds | FitOptions,
  opts?: FitOptions
): FitResult {
  const xs = numberVector('fit', data);
  if (xs.length === 0) throw new RangeError('fit: data must be non-empty');
  for (let i = 0; i < xs.length; i++) {
    if (!Number.isFinite(xs[i])) throw new RangeError('fit: data must contain only finite numbers');
  }

  let family: InternalFamily;
  if (typeof dist === 'string') {
    family = getBuiltinFamily(dist);
  } else if (dist !== null && typeof dist === 'object' && Array.isArray(dist.paramNames)) {
    if (dist.paramNames.length === 0) {
      throw new RangeError('fit: custom distribution must specify at least one parameter');
    }
    const logPdfFn =
      dist.logPdf ??
      (dist.pdf
        ? (x: number, p: readonly number[]): number => {
            const v = dist.pdf!(x, p);
            return v > 0 ? Math.log(v) : Number.NEGATIVE_INFINITY;
          }
        : null);
    if (!logPdfFn) {
      throw new TypeError('fit: custom distribution must provide logPdf or pdf');
    }
    const defaultBounds: [number, number][] =
      dist.bounds?.map(([lo, hi]) => [lo, hi]) ?? dist.paramNames.map(() => [-1e12, 1e12]);
    family = {
      paramNames: dist.paramNames,
      defaultBounds,
      logPdf: logPdfFn,
      guess: () =>
        dist.initialGuess
          ? Array.from(dist.initialGuess)
          : defaultBounds.map(([lo, hi]) =>
              Number.isFinite(lo) && Number.isFinite(hi) ? 0.5 * (lo + hi) : 1
            ),
    };
  } else {
    throw new TypeError('fit: dist must be a distribution family name or CustomFitSpec');
  }

  // Parse bounds and options
  let fitBounds: FitBounds | undefined;
  let fitOpts: FitOptions | undefined = opts;
  if (boundsOrOpts !== undefined) {
    if (Array.isArray(boundsOrOpts)) {
      fitBounds = boundsOrOpts;
    } else if (typeof boundsOrOpts === 'object' && boundsOrOpts !== null) {
      const keys = Object.keys(boundsOrOpts);
      const looksLikeOptions = keys.some((k) => FIT_OPT_KEYS.has(k));
      const looksLikeBoundsMap =
        keys.length > 0 && keys.every((k) => family.paramNames.includes(k));
      if (looksLikeOptions && !looksLikeBoundsMap) {
        assertKeys('fit', boundsOrOpts, FIT_OPT_KEYS);
        fitOpts = boundsOrOpts as FitOptions;
        fitBounds = fitOpts.bounds;
      } else if (looksLikeBoundsMap) {
        fitBounds = boundsOrOpts as Record<string, readonly [number, number]>;
      } else if (keys.length === 0) {
        fitOpts = {};
      } else {
        assertKeys('fit', boundsOrOpts, FIT_OPT_KEYS);
      }
    } else {
      throw new TypeError('fit: invalid bounds/options argument');
    }
  }
  if (opts !== undefined) {
    if (opts === null || typeof opts !== 'object' || Array.isArray(opts)) {
      throw new TypeError('fit: options must be a plain object');
    }
    assertKeys('fit', opts, FIT_OPT_KEYS);
    if (opts.bounds !== undefined) fitBounds = opts.bounds;
  }

  const k = family.paramNames.length;
  const resolvedBounds: [number, number][] = family.defaultBounds.map(([lo, hi]) => [lo, hi]);
  if (fitBounds !== undefined) {
    if (Array.isArray(fitBounds)) {
      if (fitBounds.length !== k) {
        throw new RangeError(
          `fit: bounds length (${fitBounds.length}) must match parameter count (${k})`
        );
      }
      for (let i = 0; i < k; i++) {
        const [lo, hi] = fitBounds[i];
        if (typeof lo !== 'number' || typeof hi !== 'number' || lo > hi) {
          throw new RangeError('fit: each bound must be [lo, hi] with lo <= hi');
        }
        resolvedBounds[i] = [lo, hi];
      }
    } else {
      for (const [key, pair] of Object.entries(fitBounds)) {
        const idx = family.paramNames.indexOf(key);
        if (idx === -1) throw new TypeError(`fit: unknown parameter name '${key}' in bounds`);
        const [lo, hi] = pair;
        if (typeof lo !== 'number' || typeof hi !== 'number' || lo > hi) {
          throw new RangeError(`fit: invalid bound for '${key}'`);
        }
        resolvedBounds[idx] = [lo, hi];
      }
    }
  }

  const nllf = (p: readonly number[]): number => {
    let ll = 0;
    for (let i = 0; i < xs.length; i++) {
      const lp = family.logPdf(xs[i], p);
      if (!Number.isFinite(lp)) return Number.POSITIVE_INFINITY;
      ll += lp;
    }
    return -ll;
  };

  // Use exact closed-form solution when available and inside bounds
  if (family.closedForm) {
    const cf = family.closedForm(xs);
    if (cf !== null && withinBounds(cf, resolvedBounds)) {
      const nll = nllf(cf);
      if (Number.isFinite(nll)) {
        const logLikelihood = -nll;
        const params: Record<string, number> = {};
        for (let i = 0; i < k; i++) params[family.paramNames[i]] = cf[i];
        return {
          params,
          paramVector: cf,
          logLikelihood,
          nllf: nll,
          aic: 2 * k - 2 * logLikelihood,
          bic: k * Math.log(xs.length) - 2 * logLikelihood,
          success: true,
          iterations: 0,
        };
      }
    }
  }

  let initial = family.guess(xs);
  if (fitOpts?.guess !== undefined) {
    if (Array.isArray(fitOpts.guess)) {
      if (fitOpts.guess.length !== k) {
        throw new RangeError('fit: guess length must match parameter count');
      }
      initial = Array.from(fitOpts.guess);
    } else {
      for (const [key, val] of Object.entries(fitOpts.guess)) {
        const idx = family.paramNames.indexOf(key);
        if (idx === -1) throw new TypeError(`fit: unknown parameter '${key}' in guess`);
        initial[idx] = val;
      }
    }
  }

  const tol = fitOpts?.tol ?? 1e-10;
  const maxIter = fitOpts?.maxIter ?? 2000;
  const opt = boundedNelderMead(nllf, initial, resolvedBounds, tol, maxIter);
  const logLikelihood = -opt.fx;
  const params: Record<string, number> = {};
  for (let i = 0; i < k; i++) params[family.paramNames[i]] = opt.x[i];
  return {
    params,
    paramVector: opt.x,
    logLikelihood,
    nllf: opt.fx,
    aic: 2 * k - 2 * logLikelihood,
    bic: k * Math.log(xs.length) - 2 * logLikelihood,
    success: opt.converged && Number.isFinite(logLikelihood),
    iterations: opt.iterations,
  };
}

/** 16-point Gauss-Legendre nodes and weights on `[-1, 1]`. */
const GL16_X = [
  -0.9894009349916499, -0.9445750230732326, -0.8656312023878318, -0.755404408355003,
  -0.6178762444026438, -0.45801677765722737, -0.2816035507792589, -0.09501250983763744,
  0.09501250983763744, 0.2816035507792589, 0.45801677765722737, 0.6178762444026438,
  0.755404408355003, 0.8656312023878318, 0.9445750230732326, 0.9894009349916499,
];
const GL16_W = [
  0.027152459411754096, 0.062253523938647894, 0.09515851168249279, 0.12462897125553388,
  0.14959598881657674, 0.16915651939500254, 0.18260341504492358, 0.1894506104550685,
  0.1894506104550685, 0.18260341504492358, 0.16915651939500254, 0.14959598881657674,
  0.12462897125553388, 0.09515851168249279, 0.062253523938647894, 0.027152459411754096,
];

function compositeGaussLegendre01(fn: (u: number) => number, panels = 16): number {
  const h = 1 / panels;
  let total = 0;
  for (let p = 0; p < panels; p++) {
    const a = p * h;
    const mid = a + 0.5 * h;
    const half = 0.5 * h;
    let panelSum = 0;
    for (let i = 0; i < 16; i++) {
      panelSum += GL16_W[i] * fn(mid + half * GL16_X[i]);
    }
    total += half * panelSum;
  }
  return total;
}

/**
 * Transform a random variable `X` into its folded distribution `Y = |X|`,
 * matching `scipy.stats.abs(X)` (named `statsAbs` / `rvAbs` to avoid colliding with arithmetic `abs`).
 *
 * @param dist - Source {@link Distribution}
 * @returns New {@link Distribution} for `|X|`
 */
export function statsAbs(dist: Distribution): Distribution {
  if (
    dist === null ||
    typeof dist !== 'object' ||
    typeof dist.pdf !== 'function' ||
    typeof dist.cdf !== 'function' ||
    typeof dist.quantile !== 'function'
  ) {
    throw new TypeError('statsAbs: input must be a Distribution object');
  }

  const pdf = (y: number): number => {
    if (Number.isNaN(y)) return NaN;
    if (y < 0) return 0;
    if (y === 0) return 2 * dist.pdf(0);
    return dist.pdf(y) + dist.pdf(-y);
  };

  const cdf = (y: number): number => {
    if (Number.isNaN(y)) return NaN;
    if (y < 0) return 0;
    if (y === Number.POSITIVE_INFINITY) return 1;
    return Math.max(0, Math.min(1, dist.cdf(y) - dist.cdf(-y)));
  };

  const quantile = (p: number): number => {
    if (Number.isNaN(p) || p < 0 || p > 1) return NaN;
    if (p === 0) return 0;
    if (p === 1) return Number.POSITIVE_INFINITY;
    let lo = 0;
    let hi = Math.max(1, Math.abs(dist.mean || 0) + 4 * Math.sqrt(Math.max(1, dist.variance || 1)));
    let guard = 0;
    while (cdf(hi) < p && guard < 100) {
      lo = hi;
      hi *= 2;
      guard++;
    }
    for (let i = 0; i < 100; i++) {
      const mid = 0.5 * (lo + hi);
      if (cdf(mid) < p) lo = mid;
      else hi = mid;
      if (hi - lo <= 1e-14 * Math.max(1, hi)) break;
    }
    return 0.5 * (lo + hi);
  };

  // E[|X|] = integral_0^inf (1 - F_{|X|}(y)) dy, substituted y = scale * t / (1 - t) on t in (0, 1).
  // Smooth everywhere (no kink at x = 0 and no quantile endpoint singularity).
  const scaleEst =
    Number.isFinite(dist.variance) && dist.variance > 0
      ? Math.max(1, Math.abs(dist.mean || 0) + Math.sqrt(dist.variance))
      : 1;
  const absMean = Number.isFinite(dist.mean)
    ? compositeGaussLegendre01((t) => {
        const oneMinusT = 1 - t;
        const y = (scaleEst * t) / oneMinusT;
        const sf = 1 - cdf(y);
        return (sf * scaleEst) / (oneMinusT * oneMinusT);
      }, 32)
    : Number.isFinite(dist.variance)
      ? NaN
      : Number.POSITIVE_INFINITY;
  const secondMoment =
    Number.isFinite(dist.variance) && Number.isFinite(dist.mean)
      ? dist.variance + dist.mean * dist.mean
      : NaN;
  const absVariance = Number.isFinite(secondMoment)
    ? Math.max(0, secondMoment - absMean * absMean)
    : NaN;

  const sampleN = async (n: number, opts?: SampleNOptions): Promise<Float64Array> => {
    const raw = await dist.sampleN(n, opts);
    const out = new Float64Array(raw.length);
    for (let i = 0; i < raw.length; i++) out[i] = Math.abs(raw[i]);
    return out;
  };

  return buildDistribution({
    kind: 'continuous',
    support: [0, Number.POSITIVE_INFINITY],
    pdf,
    logpdf: (y: number) => {
      const p = pdf(y);
      return p > 0 ? Math.log(p) : Number.NEGATIVE_INFINITY;
    },
    cdf,
    sf: (y: number) => (Number.isNaN(y) ? NaN : 1 - cdf(y)),
    quantile,
    mean: absMean,
    variance: absVariance,
    skewness: NaN,
    kurtosis: NaN,
    mode: NaN,
    sample: () => Math.abs(dist.sample()),
    drawBatch: (count: number, rng: () => number) => {
      const raw = dist.sampleWith
        ? dist.sampleWith(rng, count)
        : Float64Array.from({ length: count }, () => dist.quantile(rng()));
      const out = new Float64Array(raw.length);
      for (let i = 0; i < raw.length; i++) out[i] = Math.abs(raw[i]);
      return out;
    },
    sampleN,
  });
}

/** Alias for {@link statsAbs} (`scipy.stats.abs` folded random-variable transform). */
export const rvAbs = statsAbs;

/**
 * Wolfram Language `AlternativeHypothesis` descriptor normalizing two-sided, greater,
 * and less alternative specifications across Wolfram, SciPy, and MATLAB conventions.
 *
 * @param spec - Alternative hypothesis string (default `'TwoSided'`)
 * @returns Normalized {@link AlternativeHypothesisSpec}
 */
export function AlternativeHypothesis(
  spec: AlternativeHypothesisInput = 'TwoSided'
): AlternativeHypothesisSpec {
  const s = String(spec).toLowerCase();
  if (s === 'twosided' || s === 'two-sided' || s === 'both' || s === 'unequal' || s === '!=') {
    return {
      wolfram: 'TwoSided',
      scipy: 'two-sided',
      tail: 'both',
      pValueFromTwoSided: (twoSidedP: number) => twoSidedP,
    };
  }
  if (s === 'greater' || s === 'right' || s === '>') {
    return {
      wolfram: 'Greater',
      scipy: 'greater',
      tail: 'right',
      pValueFromTwoSided: (twoSidedP: number, sign: number) =>
        sign >= 0 ? 0.5 * twoSidedP : 1 - 0.5 * twoSidedP,
    };
  }
  if (s === 'less' || s === 'left' || s === '<') {
    return {
      wolfram: 'Less',
      scipy: 'less',
      tail: 'left',
      pValueFromTwoSided: (twoSidedP: number, sign: number) =>
        sign <= 0 ? 0.5 * twoSidedP : 1 - 0.5 * twoSidedP,
    };
  }
  throw new TypeError(`AlternativeHypothesis: unrecognized specification '${String(spec)}'`);
}

/**
 * Wolfram Language `ConfidenceLevel` descriptor validating `level in (0, 1)` and exposing
 * `alpha`, `zCritical`, and `tCritical(df)`.
 *
 * @param level - Confidence level in `(0, 1)` (default `0.95`)
 * @returns A {@link ConfidenceLevelSpec}
 */
export function ConfidenceLevel(level = 0.95): ConfidenceLevelSpec {
  if (typeof level !== 'number' || !Number.isFinite(level) || level <= 0 || level >= 1) {
    throw new RangeError('ConfidenceLevel: level must be strictly between 0 and 1');
  }
  const alpha = 1 - level;
  const p = 1 - 0.5 * alpha;
  const zCritical = normalQuantile(p);
  return {
    level,
    alpha,
    zCritical,
    tCritical: (df: number) => {
      if (typeof df !== 'number' || !Number.isFinite(df) || df <= 0) {
        throw new RangeError('ConfidenceLevel.tCritical: df must be positive and finite');
      }
      return studentTQuantile(p, df);
    },
  };
}

/**
 * Wolfram Language `ConfidenceTransform`: constructs a monotonic parameter transformation
 * for variance-stabilizing / range-preserving confidence intervals.
 *
 * Supports `'identity'`, `'log'`, `'logit'`, `'probit'`, `'fisher-z'`, `'arcsine'`,
 * or a custom `{ forward, inverse }` pair.
 *
 * @param spec - Transform name or custom `{ forward, inverse }`
 * @returns A {@link ConfidenceTransformSpec}
 */
export function ConfidenceTransform(
  spec: ConfidenceTransformName | CustomConfidenceTransform = 'identity'
): ConfidenceTransformSpec {
  let name: string;
  let forward: (theta: number) => number;
  let inverse: (eta: number) => number;

  if (typeof spec === 'string') {
    name = spec;
    switch (spec) {
      case 'identity':
        forward = (x) => x;
        inverse = (y) => y;
        break;
      case 'log':
        forward = (x) => Math.log(x);
        inverse = (y) => Math.exp(y);
        break;
      case 'logit':
        forward = (x) => Math.log(x / (1 - x));
        inverse = (y) => 1 / (1 + Math.exp(-y));
        break;
      case 'probit':
        forward = (x) => normalQuantile(x);
        inverse = (y) => 0.5 * (1 + Math.tanh((Math.SQRT2 * y) / Math.sqrt(Math.PI)));
        break;
      case 'fisher-z':
        forward = (x) => Math.atanh(x);
        inverse = (y) => Math.tanh(y);
        break;
      case 'arcsine':
        forward = (x) => Math.asin(Math.sqrt(x));
        inverse = (y) => {
          const clamped = Math.max(0, Math.min(0.5 * Math.PI, y));
          const s = Math.sin(clamped);
          return s * s;
        };
        break;
      default: {
        const _exhaustive: never = spec;
        throw new TypeError(`ConfidenceTransform: unknown transform '${_exhaustive as string}'`);
      }
    }
  } else if (
    spec !== null &&
    typeof spec === 'object' &&
    typeof spec.forward === 'function' &&
    typeof spec.inverse === 'function'
  ) {
    name = 'custom';
    forward = spec.forward;
    inverse = spec.inverse;
  } else {
    throw new TypeError('ConfidenceTransform: expected transform name or { forward, inverse }');
  }

  // Exact probit inverse via erfc/normalCDF
  if (name === 'probit') {
    inverse = (y: number): number => {
      // Rational Chebyshev-free exact normal CDF via error function series:
      // Actually use bisection against normalQuantile for 1e-14 accuracy without circular dep
      if (y === Number.NEGATIVE_INFINITY) return 0;
      if (y === Number.POSITIVE_INFINITY) return 1;
      let lo = 0;
      let hi = 1;
      for (let i = 0; i < 60; i++) {
        const mid = 0.5 * (lo + hi);
        if (normalQuantile(mid) < y) lo = mid;
        else hi = mid;
      }
      return 0.5 * (lo + hi);
    };
  }

  const invertInterval = (interval: readonly [number, number]): [number, number] => {
    const a = inverse(interval[0]);
    const b = inverse(interval[1]);
    return a <= b ? [a, b] : [b, a];
  };

  const interval = (
    thetaHat: number,
    seTransformed: number,
    zCritical = normalQuantile(0.975)
  ): [number, number] => {
    const eta = forward(thetaHat);
    const half = zCritical * seTransformed;
    return invertInterval([eta - half, eta + half]);
  };

  return { name, forward, inverse, invertInterval, interval };
}

/** Probability that at least `k` independent Bernoulli variables with probs `probs` are 1. */
function probAtLeastK(probs: readonly number[], k: number): number {
  const m = probs.length;
  if (k <= 0) return 1;
  if (k > m) return 0;
  // dp[j] = P(exactly j successes)
  let dp = new Float64Array(m + 1);
  dp[0] = 1;
  for (let idx = 0; idx < m; idx++) {
    const p = probs[idx];
    const q = 1 - p;
    const next = new Float64Array(m + 1);
    for (let j = 0; j <= idx; j++) {
      next[j] += dp[j] * q;
      next[j + 1] += dp[j] * p;
    }
    dp = next;
  }
  let sum = 0;
  for (let j = k; j <= m; j++) sum += dp[j];
  return sum;
}

/**
 * Compute Birnbaum structural criticality `h(1_i, r) - h(0_i, r)` at component reliabilities `r`.
 */
function birnbaumDifference(
  system: ReliabilitySystemSpec,
  r: readonly number[],
  i: number
): number {
  const n = r.length;
  if (
    system === 'series' ||
    (typeof system === 'object' && 'type' in system && system.type === 'series')
  ) {
    let prod = 1;
    for (let j = 0; j < n; j++) {
      if (j !== i) prod *= r[j];
    }
    return prod;
  }
  if (
    system === 'parallel' ||
    (typeof system === 'object' && 'type' in system && system.type === 'parallel')
  ) {
    let prod = 1;
    for (let j = 0; j < n; j++) {
      if (j !== i) prod *= 1 - r[j];
    }
    return prod;
  }
  if (typeof system === 'object' && 'type' in system && system.type === 'k-out-of-n') {
    const others = r.filter((_, idx) => idx !== i);
    // Component i is critical iff exactly k - 1 of the other components are working
    const k = system.k;
    return probAtLeastK(others, k - 1) - probAtLeastK(others, k);
  }
  // General monotone Boolean structure function: enumerate 2^(n-1) states
  if (n > 16) {
    throw new RangeError(
      'BarlowProschanImportance: general structure functions support at most 16 components'
    );
  }
  const fn = system.structure;
  const state = new Array<boolean>(n).fill(false);
  const totalStates = 1 << (n - 1);
  let diff = 0;
  for (let mask = 0; mask < totalStates; mask++) {
    let prob = 1;
    let bit = 0;
    for (let j = 0; j < n; j++) {
      if (j === i) continue;
      const on = ((mask >> bit) & 1) === 1;
      state[j] = on;
      prob *= on ? r[j] : 1 - r[j];
      bit++;
    }
    state[i] = true;
    const h1 = fn(state) ? 1 : 0;
    state[i] = false;
    const h0 = fn(state) ? 1 : 0;
    if (h1 !== h0) diff += (h1 - h0) * prob;
  }
  return diff;
}

/**
 * Wolfram Language `BarlowProschanImportance`: computes the Barlow-Proschan reliability
 * importance `I_i = integral_0^inf [h(1_i, R(t)) - h(0_i, R(t))] f_i(t) dt` for each component
 * in a coherent reliability system. Always sums to `1` across components.
 *
 * @param system - `'series'`, `'parallel'`, `{ type: 'k-out-of-n', k }`, or `{ structure: fn }`
 * @param components - Array of lifetime {@link Distribution} objects or positive exponential rates
 * @returns Array of Barlow-Proschan importances (length `components.length`, summing to `1`)
 */
export function BarlowProschanImportance(
  system: ReliabilitySystemSpec,
  components: readonly Distribution[] | readonly number[]
): number[] {
  if (!Array.isArray(components) || components.length === 0) {
    throw new RangeError('BarlowProschanImportance: components must be a non-empty array');
  }
  const n = components.length;

  // Validate k-out-of-n
  if (typeof system === 'object' && 'type' in system && system.type === 'k-out-of-n') {
    if (!Number.isInteger(system.k) || system.k < 1 || system.k > n) {
      throw new RangeError(`BarlowProschanImportance: k must be an integer in [1, ${n}]`);
    }
  }

  // Exact closed form for exponential series systems
  const allNumbers = typeof components[0] === 'number';
  if (allNumbers) {
    const rates = components as readonly number[];
    let sumRates = 0;
    for (const lam of rates) {
      if (typeof lam !== 'number' || !Number.isFinite(lam) || lam <= 0) {
        throw new RangeError(
          'BarlowProschanImportance: exponential rates must be positive finite numbers'
        );
      }
      sumRates += lam;
    }
    if (
      system === 'series' ||
      (typeof system === 'object' && 'type' in system && system.type === 'series')
    ) {
      return rates.map((lam) => lam / sumRates);
    }
  }

  const dists: readonly Distribution[] = allNumbers
    ? (components as readonly number[]).map((lam) => exponentialDist(lam))
    : (components as readonly Distribution[]);

  const result = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const di = dists[i];
    const scale = Number.isFinite(di.mean) && di.mean > 0 ? di.mean : 1;
    // Substitute t = scale * v / (1 - v), dt = scale / (1 - v)^2 dv on v in (0, 1).
    // Smooth at both t = 0 and t -> infinity without (1 - u)^alpha endpoint singularities.
    result[i] = compositeGaussLegendre01((v) => {
      const oneMinusV = 1 - v;
      const t = (scale * v) / oneMinusV;
      const fVal = di.pdf(t);
      if (!(fVal > 0) || !Number.isFinite(fVal)) return 0;
      const r = new Array<number>(n);
      for (let j = 0; j < n; j++) {
        r[j] = Math.max(0, Math.min(1, 1 - dists[j].cdf(t)));
      }
      return (birnbaumDifference(system, r, i) * fVal * scale) / (oneMinusV * oneMinusV);
    }, 32);
  }
  return result;
}
