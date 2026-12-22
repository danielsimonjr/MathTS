/**
 * Generalized linear models via IRLS / Fisher scoring (`glm` and `glmfit`).
 *
 * Fits `g(μ) = Xβ + offset` via iteratively reweighted least squares:
 *
 *   w_i = priorWeight_i · (dμ/dη)² / V(μ)
 *   z_i = η_i − offset_i + (y_i − μ_i) · (dη/dμ)
 *   β  ← solve(Xᵀ W X, Xᵀ W z)
 *
 * Supports `'normal'` / `'gaussian'`, `'binomial'`, `'poisson'`, `'gamma'`, and
 * `'inversegaussian'` exponential families, and `'identity'`, `'log'`, `'logit'`,
 * `'probit'`, `'cloglog'`, `'inverse'` / `'reciprocal'`, and `'sqrt'` links.
 * Unknown families or links always throw a `TypeError`.
 *
 * @packageDocumentation
 */
import { erfcScalar } from '@danielsimonjr/mathts-core/special';
import { type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import { type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import { normalQuantile, studentTTwoSidedP } from '../distribution-functions/cdf-quantile.js';
import { lgamma as lgammaTyped } from '../probability-laws/error-beta-gamma.js';
import {
  smInvertMatrix,
  smNormalCdf,
  smNormalPdf,
  smRequireMatrix,
  smRequireVector,
  smSolveLinear,
} from './model-linalg.js';

/** Supported exponential-family distributions for {@link glm} and {@link glmfit}. */
export type GlmFamily =
  'poisson' | 'gamma' | 'binomial' | 'normal' | 'gaussian' | 'inversegaussian';

/** Canonical normalized exponential-family name. */
export type CanonicalGlmFamily = 'poisson' | 'gamma' | 'binomial' | 'normal' | 'inversegaussian';

/** Supported link functions for {@link glm}, {@link glmfit}, and {@link glmval}. */
export type GlmLink =
  'log' | 'inverse' | 'reciprocal' | 'logit' | 'probit' | 'cloglog' | 'identity' | 'sqrt';

/** Resolved link function callbacks. */
export interface GlmLinkFns {
  /** Normalized link name. */
  name: GlmLink;
  /** Forward link `η = g(μ)`. */
  linkFn: (mu: number) => number;
  /** Inverse link `μ = g⁻¹(η)`. */
  linkInv: (eta: number) => number;
  /** Derivative `dμ/dη` evaluated at `(η, μ)`. */
  dMuDEta: (eta: number, mu: number) => number;
  /** Clamp `μ` into the open domain of the link. */
  clampMu: (mu: number) => number;
}

/** Options for {@link glm}. */
export interface GlmOptions {
  /** Exponential family (`'poisson'`, `'gamma'`, `'binomial'`, `'normal'`, `'gaussian'`, or `'inversegaussian'`). */
  family: GlmFamily;
  /** Link function (defaults to the family's standard link). */
  link?: GlmLink;
  /** Prepend a column of ones (default `true`), matching `ols`. */
  intercept?: boolean;
  /** Optional positive observation weights (length `n`). */
  weights?: readonly number[];
  /** Optional known linear-predictor offset (length `n`). */
  offset?: readonly number[];
  /** Optional binomial trial counts `N_i >= 1` when `y` holds success counts. */
  trials?: readonly number[];
  /** Whether to estimate dispersion from Pearson residuals (default `false` for binomial/poisson, `true` otherwise). */
  estimateDispersion?: boolean;
  /** Convergence tolerance on the max-norm change in `η` (default `1e-10`). */
  tol?: number;
  /** Maximum IRLS iterations (default `100`). */
  maxIter?: number;
}

/** Result of {@link glm}. */
export interface GlmResult {
  /** Fitted coefficients (intercept first if `intercept !== false`). */
  coefficients: number[];
  /** Standard errors of the fitted coefficients. */
  stderr: number[];
  /** Wald t- or z-statistics (`coefficients[j] / stderr[j]`). */
  tValues: number[];
  /** Two-sided p-values for each coefficient. */
  pValues: number[];
  /** Covariance matrix of coefficient estimates. */
  covb: number[][];
  /** Fitted mean response `μ = g⁻¹(Xβ + offset)` for training rows. */
  fittedValues: number[];
  /** Raw response residuals `y - μ`. */
  residuals: number[];
  /** Pearson residuals `(y - μ) / sqrt(V(μ))`. */
  pearsonResiduals: number[];
  /** Signed deviance residuals `sign(y - μ) * sqrt(d(y, μ))`. */
  devianceResiduals: number[];
  /** Working residuals `(y - μ) / (dμ/dη)`. */
  workingResiduals: number[];
  /** Residual deviance `Σ w_i d(y_i, μ_i)`. */
  deviance: number;
  /** Null (intercept-only) deviance. */
  nullDeviance: number;
  /** Scale / dispersion parameter `φ` (`1` when fixed, Pearson χ² / dfe when estimated). */
  dispersion: number;
  /** Whether dispersion was estimated from the data. */
  dispersionEstimated: boolean;
  /** Residual degrees of freedom `n - p`. */
  dfResidual: number;
  /** Log-likelihood at the fitted parameters. */
  logLikelihood: number;
  /** Akaike Information Criterion `-2 * logLikelihood + 2 * k`. */
  aic: number;
  /** Bayesian Information Criterion `-2 * logLikelihood + k * log(n)`. */
  bic: number;
  /** Normalized family name. */
  family: CanonicalGlmFamily;
  /** Resolved link name. */
  link: GlmLink;
  /** Whether an intercept column was prepended. */
  intercept: boolean;
  /** Number of IRLS iterations performed. */
  iterations: number;
  /** Predict the mean response for new rows. */
  predict: (x: NativeMatrixInput<number[][]>, offset?: readonly number[]) => number[];
}

/** Options for MATLAB-compatible {@link glmfit}. */
export interface GlmFitOptions {
  /** Link function (defaults to the distribution's canonical/standard link). */
  link?: GlmLink;
  /** Include constant/intercept term (`'on'` default, or `'off'`). */
  constant?: 'on' | 'off';
  /** Optional positive observation weights. */
  weights?: readonly number[];
  /** Optional linear predictor offset. */
  offset?: readonly number[];
  /** Estimate dispersion (`'on'` or `'off'`). */
  estdisp?: 'on' | 'off';
  /** Convergence tolerance (default `1e-10`). */
  tol?: number;
  /** Maximum iterations (default `100`). */
  maxIter?: number;
}

/** Statistics struct returned by {@link glmfit} (matching MATLAB `glmfit` `stats`). */
export interface GlmFitStats {
  /** Fitted coefficient vector. */
  beta: number[];
  /** Residual degrees of freedom. */
  dfe: number;
  /** Estimated scale parameter `sqrt(dispersion)`. */
  sfit: number;
  /** Scale parameter used for standard errors (`1` when fixed, `sfit` when estimated). */
  s: number;
  /** Whether dispersion was estimated. */
  estdisp: boolean;
  /** Covariance matrix of `beta`. */
  covb: number[][];
  /** Standard errors of `beta`. */
  se: number[];
  /** Correlation matrix of `beta`. */
  coeffcorr: number[][];
  /** Wald t/z statistics. */
  t: number[];
  /** Two-sided p-values. */
  p: number[];
  /** Raw residuals. */
  resid: number[];
  /** Pearson residuals. */
  residp: number[];
  /** Deviance residuals. */
  residd: number[];
  /** Final IRLS weights. */
  wts: number[];
  /** Link function used. */
  link: GlmLink;
  /** Normalized distribution family. */
  family: CanonicalGlmFamily;
}

/** Result of {@link glmfit}. */
export interface GlmFitResult {
  /** Fitted coefficient vector. */
  b: number[];
  /** Residual deviance. */
  dev: number;
  /** Detailed inference and residual diagnostics. */
  stats: GlmFitStats;
}

function lgammaScalar(x: number): number {
  return Number(lgammaTyped(x));
}

/**
 * Resolve a named GLM link function into forward, inverse, and derivative callbacks.
 *
 * @param link - Link name
 * @param fn - Caller name for error messages
 * @returns The {@link GlmLinkFns}
 */
export function resolveGlmLink(link: GlmLink, fn = 'glm'): GlmLinkFns {
  if (typeof link !== 'string') {
    throw new TypeError(`${fn}: link must be a string`);
  }
  if (link === 'log') {
    return {
      name: 'log',
      linkFn: (mu) => Math.log(Math.max(mu, 1e-15)),
      linkInv: (eta) => Math.exp(Math.max(-500, Math.min(500, eta))),
      dMuDEta: (_eta, mu) => Math.max(mu, 1e-15),
      clampMu: (mu) => Math.max(mu, 1e-12),
    };
  }
  if (link === 'logit') {
    return {
      name: 'logit',
      linkFn: (mu) => {
        const m = Math.min(1 - 1e-15, Math.max(1e-15, mu));
        return Math.log(m / (1 - m));
      },
      linkInv: (eta) => {
        const e = Math.max(-500, Math.min(500, eta));
        return e >= 0 ? 1 / (1 + Math.exp(-e)) : Math.exp(e) / (1 + Math.exp(e));
      },
      dMuDEta: (_eta, mu) => Math.max(mu * (1 - mu), 1e-15),
      clampMu: (mu) => Math.min(1 - 1e-12, Math.max(1e-12, mu)),
    };
  }
  if (link === 'probit') {
    return {
      name: 'probit',
      linkFn: (mu) => normalQuantile(Math.min(1 - 1e-15, Math.max(1e-15, mu))),
      linkInv: (eta) => smNormalCdf(Math.max(-35, Math.min(35, eta))),
      dMuDEta: (eta) => Math.max(smNormalPdf(Math.max(-35, Math.min(35, eta))), 1e-15),
      clampMu: (mu) => Math.min(1 - 1e-12, Math.max(1e-12, mu)),
    };
  }
  if (link === 'cloglog') {
    return {
      name: 'cloglog',
      linkFn: (mu) => {
        const m = Math.min(1 - 1e-15, Math.max(1e-15, mu));
        return Math.log(-Math.log(1 - m));
      },
      linkInv: (eta) => {
        const e = Math.max(-40, Math.min(3.6, eta));
        return -Math.expm1(-Math.exp(e));
      },
      dMuDEta: (eta) => {
        const e = Math.max(-40, Math.min(3.6, eta));
        const expEta = Math.exp(e);
        return Math.max(Math.exp(e - expEta), 1e-15);
      },
      clampMu: (mu) => Math.min(1 - 1e-12, Math.max(1e-12, mu)),
    };
  }
  if (link === 'identity') {
    return {
      name: 'identity',
      linkFn: (mu) => mu,
      linkInv: (eta) => eta,
      dMuDEta: () => 1,
      clampMu: (mu) => mu,
    };
  }
  if (link === 'inverse' || link === 'reciprocal') {
    return {
      name: 'inverse',
      linkFn: (mu) => 1 / mu,
      linkInv: (eta) => 1 / (Math.abs(eta) < 1e-15 ? (eta >= 0 ? 1e-15 : -1e-15) : eta),
      dMuDEta: (_eta, mu) => -mu * mu,
      clampMu: (mu) => (Math.abs(mu) < 1e-12 ? (mu >= 0 ? 1e-12 : -1e-12) : mu),
    };
  }
  if (link === 'sqrt') {
    return {
      name: 'sqrt',
      linkFn: (mu) => Math.sqrt(Math.max(mu, 1e-15)),
      linkInv: (eta) => {
        const e = Math.max(eta, 1e-12);
        return e * e;
      },
      dMuDEta: (_eta, mu) => 2 * Math.sqrt(Math.max(mu, 1e-15)),
      clampMu: (mu) => Math.max(mu, 1e-12),
    };
  }
  throw new TypeError(
    `${fn}: unknown link ${JSON.stringify(link)}; expected 'log', 'inverse', 'reciprocal', 'logit', 'probit', 'cloglog', 'identity', or 'sqrt'`
  );
}

interface FamilySpec {
  canonical: CanonicalGlmFamily;
  variance: (mu: number) => number;
  deviance: (y: number, mu: number) => number;
  defaultLink: GlmLink;
  validLinks: readonly GlmLink[];
  defaultEstDisp: boolean;
  mustart: (y: readonly number[]) => number[];
  validateY: (y: readonly number[], fn: string) => void;
  logLik: (
    y: readonly number[],
    mu: readonly number[],
    weights: readonly number[],
    dispersion: number
  ) => number;
}

function getFamilySpec(family: GlmFamily, fn: string): FamilySpec {
  if (typeof family !== 'string') {
    throw new TypeError(`${fn}: family must be a string`);
  }
  if (family === 'poisson') {
    return {
      canonical: 'poisson',
      variance: (mu) => Math.max(mu, 1e-15),
      deviance: (y, mu) => {
        const m = Math.max(mu, 1e-15);
        const term = y > 0 ? y * Math.log(y / m) : 0;
        return 2 * (term - (y - m));
      },
      defaultLink: 'log',
      validLinks: ['log', 'identity', 'sqrt'],
      defaultEstDisp: false,
      mustart: (y) => y.map((yi) => yi + 0.1),
      validateY: (y, caller) => {
        if (y.some((yi) => yi < 0 || !Number.isFinite(yi))) {
          throw new RangeError(`${caller}: poisson family requires non-negative, finite y`);
        }
      },
      logLik: (y, mu, w) => {
        let ll = 0;
        for (let i = 0; i < y.length; i++) {
          const m = Math.max(mu[i], 1e-15);
          ll += w[i] * (y[i] * Math.log(m) - m - lgammaScalar(y[i] + 1));
        }
        return ll;
      },
    };
  }
  if (family === 'binomial') {
    return {
      canonical: 'binomial',
      variance: (mu) => {
        const m = Math.min(1 - 1e-15, Math.max(1e-15, mu));
        return m * (1 - m);
      },
      deviance: (y, mu) => {
        const m = Math.min(1 - 1e-15, Math.max(1e-15, mu));
        const a = y > 0 ? y * Math.log(y / m) : 0;
        const b = y < 1 ? (1 - y) * Math.log((1 - y) / (1 - m)) : 0;
        return 2 * (a + b);
      },
      defaultLink: 'logit',
      validLinks: ['logit', 'probit', 'cloglog', 'log', 'identity'],
      defaultEstDisp: false,
      mustart: (y) => y.map((yi) => (yi + 0.5) / 2),
      validateY: (y, caller) => {
        if (y.some((yi) => !Number.isFinite(yi) || yi < 0 || yi > 1)) {
          throw new RangeError(`${caller}: binomial family requires y values in [0, 1]`);
        }
      },
      logLik: (y, mu, w) => {
        let ll = 0;
        for (let i = 0; i < y.length; i++) {
          const m = Math.min(1 - 1e-15, Math.max(1e-15, mu[i]));
          const n = w[i];
          const k = n * y[i];
          const comb =
            n > 1 ? lgammaScalar(n + 1) - lgammaScalar(k + 1) - lgammaScalar(n - k + 1) : 0;
          ll += comb + k * Math.log(m) + (n - k) * Math.log(1 - m);
        }
        return ll;
      },
    };
  }
  if (family === 'normal' || family === 'gaussian') {
    return {
      canonical: 'normal',
      variance: () => 1,
      deviance: (y, mu) => (y - mu) * (y - mu),
      defaultLink: 'identity',
      validLinks: ['identity', 'log', 'inverse', 'reciprocal'],
      defaultEstDisp: true,
      mustart: (y) => y.slice(),
      validateY: (y, caller) => {
        if (y.some((yi) => !Number.isFinite(yi))) {
          throw new RangeError(`${caller}: normal family requires finite y`);
        }
      },
      logLik: (y, mu, w) => {
        const n = y.length;
        let rss = 0;
        let sumLogW = 0;
        for (let i = 0; i < n; i++) {
          const r = y[i] - mu[i];
          rss += w[i] * r * r;
          sumLogW += Math.log(w[i]);
        }
        const s2 = Math.max(rss / n, 1e-300);
        return -0.5 * (n * Math.log(2 * Math.PI * s2) + n - sumLogW);
      },
    };
  }
  if (family === 'gamma') {
    return {
      canonical: 'gamma',
      variance: (mu) => Math.max(mu * mu, 1e-30),
      deviance: (y, mu) => {
        const m = Math.max(mu, 1e-15);
        return 2 * (-Math.log(y / m) + (y - m) / m);
      },
      defaultLink: 'log',
      validLinks: ['log', 'inverse', 'reciprocal', 'identity'],
      defaultEstDisp: true,
      mustart: (y) => y.slice(),
      validateY: (y, caller) => {
        if (y.some((yi) => yi <= 0 || !Number.isFinite(yi))) {
          throw new RangeError(`${caller}: gamma family requires strictly positive, finite y`);
        }
      },
      logLik: (y, mu, w, dispersion) => {
        const shape = 1 / Math.max(dispersion, 1e-12);
        let ll = 0;
        for (let i = 0; i < y.length; i++) {
          const m = Math.max(mu[i], 1e-15);
          const v = w[i] * shape;
          ll += v * Math.log((v * y[i]) / m) - (v * y[i]) / m - Math.log(y[i]) - lgammaScalar(v);
        }
        return ll;
      },
    };
  }
  if (family === 'inversegaussian') {
    return {
      canonical: 'inversegaussian',
      variance: (mu) => Math.max(mu * mu * mu, 1e-30),
      deviance: (y, mu) => {
        const m = Math.max(mu, 1e-15);
        const d = y - m;
        return (d * d) / (y * m * m);
      },
      defaultLink: 'inverse',
      validLinks: ['inverse', 'reciprocal', 'log', 'identity'],
      defaultEstDisp: true,
      mustart: (y) => y.slice(),
      validateY: (y, caller) => {
        if (y.some((yi) => yi <= 0 || !Number.isFinite(yi))) {
          throw new RangeError(
            `${caller}: inversegaussian family requires strictly positive, finite y`
          );
        }
      },
      logLik: (y, mu, w, dispersion) => {
        const phi = Math.max(dispersion, 1e-12);
        let ll = 0;
        for (let i = 0; i < y.length; i++) {
          const m = Math.max(mu[i], 1e-15);
          const d = y[i] - m;
          ll +=
            -0.5 *
            (Math.log((2 * Math.PI * phi * y[i] * y[i] * y[i]) / w[i]) +
              (w[i] * d * d) / (phi * y[i] * m * m));
        }
        return ll;
      },
    };
  }
  throw new TypeError(
    `${fn}: unknown family ${JSON.stringify(family)}; expected 'poisson', 'gamma', 'binomial', 'normal', 'gaussian', or 'inversegaussian'`
  );
}

/**
 * Fit a generalized linear model `g(μ) = Xβ + offset` by IRLS (Fisher scoring).
 *
 * Supports `'poisson'`, `'gamma'`, `'binomial'`, `'normal'`/`'gaussian'`, and
 * `'inversegaussian'` families with `'log'`, `'logit'`, `'probit'`, `'cloglog'`,
 * `'identity'`, `'inverse'`/`'reciprocal'`, and `'sqrt'` links. Unknown family
 * or link names throw a `TypeError`.
 *
 * @param XInput - Design matrix (`n x p`, rows = observations, cols = predictors)
 * @param response - Response vector (length `n`)
 * @param opts - GLM options (`family` required; `link`, `intercept`, `weights`, `offset`, `trials`, `estimateDispersion`, `tol`, `maxIter`)
 * @returns The {@link GlmResult} with fitted coefficients, standard errors, deviance, residuals, and `.predict()`
 *
 * @example
 * glm([[1], [2], [3], [4], [5]], [1, 2, 3, 5, 8], { family: 'poisson' })
 * // => coefficients ~= [-0.374104, 0.492678]
 */
export function glm(
  XInput: NativeMatrixInput<number[][]>,
  response: ScientificVector,
  opts: GlmOptions
): GlmResult {
  if (typeof opts !== 'object' || opts === null) {
    throw new TypeError('glm: options object with family is required');
  }
  const X = smRequireMatrix('glm', XInput);
  const rawY = smRequireVector('glm', response);
  const n = X.length;
  if (rawY.length !== n) {
    throw new RangeError(`glm: length mismatch (X has ${n} rows, y has ${rawY.length})`);
  }

  const family = getFamilySpec(opts.family, 'glm');

  // Prior weights & binomial trials handling
  let priorWeights = new Array<number>(n).fill(1);
  if (opts.weights !== undefined) {
    const wIn = smRequireVector('glm', opts.weights);
    if (wIn.length !== n) {
      throw new RangeError(`glm: weights length (${wIn.length}) must match rows (${n})`);
    }
    for (let i = 0; i < n; i++) {
      if (!(wIn[i] > 0)) throw new RangeError('glm: weights must be strictly positive');
    }
    priorWeights = wIn;
  }

  let y = rawY;
  if (opts.trials !== undefined) {
    if (family.canonical !== 'binomial') {
      throw new RangeError('glm: trials option is only valid for the binomial family');
    }
    const trials = smRequireVector('glm', opts.trials);
    if (trials.length !== n) {
      throw new RangeError(`glm: trials length (${trials.length}) must match rows (${n})`);
    }
    y = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      if (!(trials[i] >= 1)) throw new RangeError('glm: trials must be >= 1');
      if (rawY[i] < 0 || rawY[i] > trials[i]) {
        throw new RangeError('glm: binomial counts must lie in [0, trials]');
      }
      y[i] = rawY[i] / trials[i];
      priorWeights[i] *= trials[i];
    }
  }

  family.validateY(y, 'glm');

  const linkName = opts.link ?? family.defaultLink;
  const linkFns = resolveGlmLink(linkName, 'glm');
  if (!family.validLinks.includes(linkName)) {
    throw new RangeError(`glm: ${opts.family} family does not support the ${linkName} link`);
  }

  let offset = new Array<number>(n).fill(0);
  if (opts.offset !== undefined) {
    const offIn = smRequireVector('glm', opts.offset);
    if (offIn.length !== n) {
      throw new RangeError(`glm: offset length (${offIn.length}) must match rows (${n})`);
    }
    offset = offIn;
  }

  const useIntercept = opts.intercept !== false;
  const design: number[][] = useIntercept ? X.map((row) => [1, ...row]) : X.map((row) => [...row]);
  const p = design[0].length;
  if (n <= p) {
    throw new RangeError(`glm: need more observations (${n}) than parameters (${p})`);
  }

  const tol = opts.tol ?? 1e-10;
  const maxIter = opts.maxIter ?? 100;

  let eta = family.mustart(y).map((mu) => linkFns.linkFn(linkFns.clampMu(mu)));
  let beta = new Array<number>(p).fill(0);
  let iterations = 0;
  let lastXtWX: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));

  for (let iter = 0; iter < maxIter; iter++) {
    iterations = iter + 1;
    const mu = eta.map((e) => linkFns.clampMu(linkFns.linkInv(e)));

    const w = new Array<number>(n);
    const z = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      const dMuDEta = linkFns.dMuDEta(eta[i], mu[i]);
      const v = family.variance(mu[i]);
      w[i] = Math.max((priorWeights[i] * dMuDEta * dMuDEta) / v, 1e-12);
      z[i] = eta[i] - offset[i] + (y[i] - mu[i]) / dMuDEta;
    }

    const XtWX: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
    const XtWz = new Array<number>(p).fill(0);
    for (let i = 0; i < n; i++) {
      const wi = w[i];
      const row = design[i];
      for (let a = 0; a < p; a++) {
        const wa = wi * row[a];
        for (let b = 0; b < p; b++) {
          XtWX[a][b] += wa * row[b];
        }
        XtWz[a] += wa * z[i];
      }
    }
    lastXtWX = XtWX;

    const ridgeEps = 1e-10;
    const regularized = XtWX.map((row, a) => row.map((v, b) => (a === b ? v + ridgeEps : v)));

    let newBeta: number[];
    try {
      newBeta = smSolveLinear(regularized, XtWz, 'glm');
    } catch {
      break;
    }

    const newEta = design.map(
      (row, i) => offset[i] + row.reduce((s, v, j) => s + v * newBeta[j], 0)
    );
    let maxDiff = 0;
    for (let i = 0; i < n; i++) maxDiff = Math.max(maxDiff, Math.abs(newEta[i] - eta[i]));

    beta = newBeta;
    eta = newEta;
    if (maxDiff < tol) break;
  }

  const mu = eta.map((e) => linkFns.clampMu(linkFns.linkInv(e)));
  let deviance = 0;
  let pearsonChi2 = 0;
  const residuals = new Array<number>(n);
  const pearsonResiduals = new Array<number>(n);
  const devianceResiduals = new Array<number>(n);
  const workingResiduals = new Array<number>(n);

  for (let i = 0; i < n; i++) {
    const r = y[i] - mu[i];
    const v = family.variance(mu[i]);
    const d = Math.max(0, family.deviance(y[i], mu[i]));
    const dm = linkFns.dMuDEta(eta[i], mu[i]);
    residuals[i] = r;
    pearsonResiduals[i] = (r * Math.sqrt(priorWeights[i])) / Math.sqrt(v);
    devianceResiduals[i] = (r >= 0 ? 1 : -1) * Math.sqrt(priorWeights[i] * d);
    workingResiduals[i] = r / dm;
    deviance += priorWeights[i] * d;
    pearsonChi2 += (priorWeights[i] * r * r) / v;
  }

  // Null deviance (weighted mean mu0)
  let wSum = 0;
  let wySum = 0;
  for (let i = 0; i < n; i++) {
    wSum += priorWeights[i];
    wySum += priorWeights[i] * y[i];
  }
  const yBar = linkFns.clampMu(wySum / wSum);
  let nullDeviance = 0;
  for (let i = 0; i < n; i++) {
    nullDeviance += priorWeights[i] * Math.max(0, family.deviance(y[i], yBar));
  }

  const dfResidual = n - p;
  const estDisp = opts.estimateDispersion ?? family.defaultEstDisp;
  const pearsonDisp = dfResidual > 0 ? pearsonChi2 / dfResidual : 1;
  const dispersion = estDisp ? pearsonDisp : 1;

  // Recompute Fisher information at final mu for exact covb
  const info: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
  for (let i = 0; i < n; i++) {
    const dm = linkFns.dMuDEta(eta[i], mu[i]);
    const v = family.variance(mu[i]);
    const wi = Math.max((priorWeights[i] * dm * dm) / v, 1e-12);
    const row = design[i];
    for (let a = 0; a < p; a++) {
      const wa = wi * row[a];
      for (let b = 0; b < p; b++) info[a][b] += wa * row[b];
    }
  }
  let invInfo: number[][];
  try {
    invInfo = smInvertMatrix(info, 'glm');
  } catch {
    const regInfo = lastXtWX.map((row, a) => row.map((v, b) => (a === b ? v + 1e-10 : v)));
    invInfo = smInvertMatrix(regInfo, 'glm');
  }

  const covb = invInfo.map((row) => row.map((v) => v * dispersion));
  const stderr = covb.map((row, j) => Math.sqrt(Math.max(0, row[j])));
  const tValues = beta.map((b, j) => (stderr[j] > 0 ? b / stderr[j] : NaN));
  const pValues = tValues.map((t) => {
    if (!Number.isFinite(t)) return NaN;
    if (estDisp) return studentTTwoSidedP(t, dfResidual);
    return erfcScalar(Math.abs(t) / Math.SQRT2);
  });

  const logLikelihood = family.logLik(y, mu, priorWeights, Math.max(pearsonDisp, 1e-12));
  const kParams = estDisp ? p + 1 : p;
  const aic = -2 * logLikelihood + 2 * kParams;
  const bic = -2 * logLikelihood + kParams * Math.log(n);

  const predict = (
    xInput: NativeMatrixInput<number[][]>,
    predOffset?: readonly number[]
  ): number[] => {
    const xRows = smRequireMatrix('glm.predict', xInput);
    const Dx = useIntercept ? xRows.map((row) => [1, ...row]) : xRows.map((row) => [...row]);
    if (Dx[0].length !== p) {
      throw new RangeError(
        `glm.predict: expected ${useIntercept ? p - 1 : p} predictors, got ${xRows[0].length}`
      );
    }
    return Dx.map((row, i) => {
      const off = predOffset ? predOffset[i] : 0;
      const lin = off + row.reduce((s, v, j) => s + v * beta[j], 0);
      return linkFns.linkInv(lin);
    });
  };

  return {
    coefficients: beta,
    stderr,
    tValues,
    pValues,
    covb,
    fittedValues: mu,
    residuals,
    pearsonResiduals,
    devianceResiduals,
    workingResiduals,
    deviance,
    nullDeviance,
    dispersion,
    dispersionEstimated: estDisp,
    dfResidual,
    logLikelihood,
    aic,
    bic,
    family: family.canonical,
    link: linkFns.name,
    intercept: useIntercept,
    iterations,
    predict,
  };
}

/**
 * MATLAB-compatible generalized linear model fit (`[b, dev, stats] = glmfit(X, y, distr, ...)`).
 *
 * For `distr = 'binomial'`, `y` may be a binary/proportion vector of length `n` OR an
 * `n x 2` matrix of `[successes, trials]` rows.
 *
 * @param XInput - Predictor matrix (`n x p`)
 * @param yInput - Response vector (`n`) or binomial `[successes, trials]` matrix (`n x 2`)
 * @param distr - Distribution family (default `'normal'`)
 * @param options - Optional {@link GlmFitOptions}
 * @returns `{ b, dev, stats }`
 *
 * @example
 * const res = glmfit([[1], [2], [3], [4], [5]], [1, 2, 3, 5, 8], 'poisson');
 * res.b // [-0.374104, 0.492678]
 */
export function glmfit(
  XInput: NativeMatrixInput<number[][]>,
  yInput: ScientificVector | readonly (readonly number[])[],
  distr: GlmFamily = 'normal',
  options: GlmFitOptions = {}
): GlmFitResult {
  let yVec: number[];
  let trials: number[] | undefined;

  if (Array.isArray(yInput) && yInput.length > 0 && Array.isArray(yInput[0])) {
    const yMat = smRequireMatrix('glmfit', yInput);
    if (yMat[0].length !== 2) {
      throw new RangeError('glmfit: 2D response must have 2 columns [successes, trials]');
    }
    yVec = yMat.map((r) => r[0]);
    trials = yMat.map((r) => r[1]);
  } else {
    yVec = smRequireVector('glmfit', yInput);
  }

  const intercept = options.constant !== 'off';
  const estimateDispersion = options.estdisp === undefined ? undefined : options.estdisp === 'on';

  const fit = glm(XInput, yVec, {
    family: distr,
    link: options.link,
    intercept,
    weights: options.weights,
    offset: options.offset,
    trials,
    estimateDispersion,
    tol: options.tol,
    maxIter: options.maxIter,
  });

  const p = fit.coefficients.length;
  const coeffcorr: number[][] = Array.from({ length: p }, (_, i) =>
    Array.from({ length: p }, (_, j) => {
      const denom = fit.stderr[i] * fit.stderr[j];
      return denom > 0 ? fit.covb[i][j] / denom : i === j ? 1 : 0;
    })
  );

  const pearsonChi2 = fit.pearsonResiduals.reduce((acc, r) => acc + r * r, 0);
  const sfit = fit.dfResidual > 0 ? Math.sqrt(pearsonChi2 / fit.dfResidual) : 1;
  const s = Math.sqrt(fit.dispersion);

  // Recompute final IRLS weights for stats.wts
  const linkFns = resolveGlmLink(fit.link, 'glmfit');
  const famSpec = getFamilySpec(fit.family, 'glmfit');
  const wts = fit.fittedValues.map((mu, i) => {
    const eta = linkFns.linkFn(mu);
    const dm = linkFns.dMuDEta(eta, mu);
    const prior = (options.weights?.[i] ?? 1) * (trials?.[i] ?? 1);
    return (prior * dm * dm) / famSpec.variance(mu);
  });

  return {
    b: fit.coefficients,
    dev: fit.deviance,
    stats: {
      beta: fit.coefficients,
      dfe: fit.dfResidual,
      sfit,
      s,
      estdisp: fit.dispersionEstimated,
      covb: fit.covb,
      se: fit.stderr,
      coeffcorr,
      t: fit.tValues,
      p: fit.pValues,
      resid: fit.residuals,
      residp: fit.pearsonResiduals,
      residd: fit.devianceResiduals,
      wts,
      link: fit.link,
      family: fit.family,
    },
  };
}
