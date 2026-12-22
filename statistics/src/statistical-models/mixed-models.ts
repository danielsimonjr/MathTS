/**
 * Linear and generalized linear mixed-effects models (Group X):
 * `fitlmematrix`, `fitlme`, `fitglme`, `fixedEffects`, `randomEffects`,
 * `covarianceParameters`, `LinearMixedModel`, and `GeneralizedLinearMixedModel`.
 *
 * `fitlmematrix` / `fitlme` maximize the exact profiled REML or ML log-likelihood
 * via BFGS (`smBfgs`), checking the boundary `theta = 0`, and compute exact BLUPs
 * and conditional prediction standard errors. `fitglme` uses Laplace-approximated
 * marginal likelihood with penalized IRLS for `'binomial'`, `'poisson'`, `'gamma'`,
 * and `'normal'` families.
 *
 * @packageDocumentation
 */
import { erfcScalar } from '@danielsimonjr/mathts-core/special';
import { type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import { type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import {
  normalQuantile,
  studentTQuantile,
  studentTTwoSidedP,
} from '../distribution-functions/cdf-quantile.js';
import {
  type CanonicalGlmFamily,
  type GlmFamily,
  type GlmLink,
  glm,
  resolveGlmLink,
} from './glm.js';
import {
  smBackSolveTranspose,
  smBfgs,
  smCholeskyLower,
  smDot,
  smForwardSolve,
  smInvertMatrix,
  smMatMul,
  smMatVec,
  smRequireMatrix,
  smRequireVector,
  smSolveLinear,
  smTranspose,
} from './model-linalg.js';
import { type CoefTestResult, coefCI, coefTest } from './regression-inference.js';

/** Tabular data representation accepted by formula-based {@link fitlme} and {@link fitglme}. */
export type MixedModelTabularData =
  readonly Record<string, number | string>[] | Record<string, readonly (number | string)[]>;

/** Options for {@link fitlmematrix} and {@link fitlme}. */
export interface FitLmeOptions {
  /** Estimation criterion: `'REML'` (default) or `'ML'`. */
  fitMethod?: 'REML' | 'ML';
  /** Random-effects covariance structure when `Z` has > 1 column: `'diagonal'` (default) or `'isotropic'`. */
  covariancePattern?: 'diagonal' | 'isotropic';
  /** Prepend an intercept column to `X` in matrix-only calls (default `false` for `fitlmematrix`, `true` for matrix `fitlme`). */
  intercept?: boolean;
  /** Optional fixed-effect column names. */
  fixedEffectNames?: readonly string[];
  /** Optional random-effect column names. */
  randomEffectNames?: readonly string[];
  /** Maximum BFGS iterations (default `200`). */
  maxIter?: number;
}

/** Options for {@link fitglme}. */
export interface FitGlmeOptions {
  /** Distribution family (default `'normal'`). */
  distribution?: GlmFamily;
  /** Alias for `distribution`. */
  family?: GlmFamily;
  /** Link function (defaults to the family's canonical/standard link). */
  link?: GlmLink;
  /** Prepend an intercept column to `X` in matrix calls (default `true`). */
  intercept?: boolean;
  /** Optional fixed-effect column names. */
  fixedEffectNames?: readonly string[];
  /** Optional random-effect column names. */
  randomEffectNames?: readonly string[];
  /** Maximum iterations (default `100`). */
  maxIter?: number;
}

/** Single row in the fixed-effects inference table. */
export interface FixedEffectStatRow {
  /** Term name. */
  name: string;
  /** Point estimate. */
  estimate: number;
  /** Standard error. */
  se: number;
  /** t- or z-statistic. */
  tStat: number;
  /** Residual degrees of freedom. */
  df: number;
  /** Two-sided p-value. */
  pValue: number;
  /** 95% CI lower bound. */
  lower: number;
  /** 95% CI upper bound. */
  upper: number;
}

/** Output of {@link fixedEffects}. */
export interface FixedEffectsResult {
  /** Fixed-effect estimates `beta`. */
  beta: number[];
  /** Fixed-effect term names. */
  names: string[];
  /** Per-term inference table. */
  stats: FixedEffectStatRow[];
}

/** Single row in the random-effects BLUP table. */
export interface RandomEffectStatRow {
  /** Group level identifier. */
  group: string;
  /** Random-effect term name. */
  name: string;
  /** BLUP estimate. */
  estimate: number;
  /** Conditional prediction standard error. */
  se: number;
  /** t- or z-statistic. */
  tStat: number;
  /** Residual degrees of freedom. */
  df: number;
  /** Two-sided p-value. */
  pValue: number;
  /** 95% prediction interval lower bound. */
  lower: number;
  /** 95% prediction interval upper bound. */
  upper: number;
}

/** Output of {@link randomEffects}. */
export interface RandomEffectsResult {
  /** BLUP random-effect vector `b`. */
  b: number[];
  /** Group label per random effect. */
  groups: string[];
  /** Term name per random effect. */
  names: string[];
  /** Per-effect BLUP table. */
  stats: RandomEffectStatRow[];
}

/** Output of {@link covarianceParameters}. */
export interface CovarianceParametersResult {
  /** Random-effects covariance matrix `Psi` per grouping block (`[q x q]`). */
  psi: number[][][];
  /** Residual standard deviation `sigma`. */
  residualStd: number;
  /** Residual variance `sigma^2` (or dispersion for GLME). */
  residualVariance: number;
  /** Relative variance-component ratio parameters `theta = diag(Psi) / sigma^2`. */
  theta: number[];
  /** Distinct group level labels. */
  groupNames: string[];
}

/** Fitted linear mixed-effects model object. */
export interface LinearMixedModelObject {
  /** Discriminator tag. */
  kind: 'LinearMixedModel';
  /** Fixed-effects estimates `beta`. */
  coefficients: number[];
  /** Standard errors of fixed effects. */
  stderr: number[];
  /** t-statistics for fixed effects. */
  tValues: number[];
  /** Two-sided p-values for fixed effects. */
  pValues: number[];
  /** Covariance matrix of fixed effects `cov(beta)`. */
  covb: number[][];
  /** Fixed-effect names. */
  fixedEffectNames: string[];
  /** BLUP random-effect estimates `b`. */
  randomEffectValues: number[];
  /** Conditional standard errors of random effects. */
  randomEffectStderr: number[];
  /** Group label for each random-effect entry. */
  randomEffectGroups: string[];
  /** Term name for each random-effect entry. */
  randomEffectNames: string[];
  /** Distinct group levels. */
  groupLevels: string[];
  /** Random-effect covariance matrix `Psi` (`q x q`). */
  psi: number[][];
  /** Relative variance-component parameters `theta`. */
  theta: number[];
  /** Estimated residual standard deviation `sigma`. */
  residualStd: number;
  /** Estimated residual variance `sigma^2`. */
  residualVariance: number;
  /** Maximized REML or ML log-likelihood. */
  logLikelihood: number;
  /** Akaike Information Criterion. */
  aic: number;
  /** Bayesian Information Criterion. */
  bic: number;
  /** Model deviance `-2 * logLikelihood`. */
  deviance: number;
  /** Residual degrees of freedom `n - p`. */
  dfResidual: number;
  /** Conditional fitted values `X * beta + Z * b`. */
  fittedValues: number[];
  /** Marginal (population-level) fitted values `X * beta`. */
  marginalFitted: number[];
  /** Conditional residuals `y - fittedValues`. */
  residuals: number[];
  /** Fit method used (`'REML'` or `'ML'`). */
  fitMethod: 'REML' | 'ML';
  /** Whether an intercept was included in `X`. */
  intercept: boolean;
  /** Extract fixed effects table. */
  fixedEffects: () => FixedEffectsResult;
  /** Extract random effects BLUP table. */
  randomEffects: () => RandomEffectsResult;
  /** Extract variance-covariance parameters. */
  covarianceParameters: () => CovarianceParametersResult;
  /** Compute `100*(1 - alpha)%` confidence intervals for fixed effects. */
  coefCI: (alpha?: number) => [number, number][];
  /** Linear hypothesis F-test on fixed effects. */
  coefTest: (H?: NativeMatrixInput<number[][]>, c?: ScientificVector) => CoefTestResult;
  /** Predict response for new observations (marginal if `groupNew` omitted, conditional if supplied). */
  predict: (
    Xnew: NativeMatrixInput<number[][]>,
    Znew?: NativeMatrixInput<number[][]>,
    groupNew?: readonly (string | number)[]
  ) => number[];
}

/** Fitted generalized linear mixed-effects model object. */
export interface GeneralizedLinearMixedModelObject {
  /** Discriminator tag. */
  kind: 'GeneralizedLinearMixedModel';
  /** Canonical distribution family. */
  family: CanonicalGlmFamily;
  /** Resolved link function name. */
  link: GlmLink;
  /** Fixed-effect estimates `beta`. */
  coefficients: number[];
  /** Standard errors of fixed effects. */
  stderr: number[];
  /** Wald z/t statistics for fixed effects. */
  tValues: number[];
  /** Two-sided p-values for fixed effects. */
  pValues: number[];
  /** Covariance matrix of fixed effects. */
  covb: number[][];
  /** Fixed-effect names. */
  fixedEffectNames: string[];
  /** Empirical Bayes / Laplace mode random-effect estimates `b`. */
  randomEffectValues: number[];
  /** Approximate conditional standard errors of random effects. */
  randomEffectStderr: number[];
  /** Group label per random effect. */
  randomEffectGroups: string[];
  /** Term name per random effect. */
  randomEffectNames: string[];
  /** Distinct group levels. */
  groupLevels: string[];
  /** Random-effect covariance matrix `Psi`. */
  psi: number[][];
  /** Variance-component parameter(s). */
  theta: number[];
  /** Residual scale parameter `sqrt(dispersion)`. */
  residualStd: number;
  /** Dispersion parameter. */
  dispersion: number;
  /** Whether dispersion was estimated. */
  dispersionEstimated: boolean;
  /** Laplace-approximated marginal log-likelihood. */
  logLikelihood: number;
  /** Akaike Information Criterion. */
  aic: number;
  /** Bayesian Information Criterion. */
  bic: number;
  /** Conditional deviance. */
  deviance: number;
  /** Residual degrees of freedom. */
  dfResidual: number;
  /** Conditional fitted mean responses `g^{-1}(X * beta + Z * b)`. */
  fittedValues: number[];
  /** Conditional raw residuals `y - fittedValues`. */
  residuals: number[];
  /** Whether an intercept was prepended. */
  intercept: boolean;
  /** Extract fixed effects table. */
  fixedEffects: () => FixedEffectsResult;
  /** Extract random effects table. */
  randomEffects: () => RandomEffectsResult;
  /** Extract variance-covariance parameters. */
  covarianceParameters: () => CovarianceParametersResult;
  /** Compute `100*(1 - alpha)%` confidence intervals for fixed effects. */
  coefCI: (alpha?: number) => [number, number][];
  /** Predict mean response for new observations. */
  predict: (
    Xnew: NativeMatrixInput<number[][]>,
    groupNew?: readonly (string | number)[]
  ) => number[];
}

/** Shared structural mixed-model input for {@link fixedEffects}, {@link randomEffects}, and {@link covarianceParameters}. */
export type MixedModelLike = LinearMixedModelObject | GeneralizedLinearMixedModelObject;

// =============================================================================
// Formula & table parsing for fitlme / fitglme
// =============================================================================

interface ParsedMixedFormula {
  response: string;
  fixedTerms: string[];
  hasFixedIntercept: boolean;
  randomTerms: string[];
  hasRandomIntercept: boolean;
  groupVar: string;
}

function parseMixedFormula(formula: string, fn: string): ParsedMixedFormula {
  if (typeof formula !== 'string' || !formula.includes('~')) {
    throw new TypeError(
      `${fn}: formula must be a string containing '~', e.g. 'y ~ x + (1 | group)'`
    );
  }
  const [lhsRaw, rhsRaw] = formula.split('~');
  const response = lhsRaw.trim();
  if (!response) throw new RangeError(`${fn}: missing response variable on LHS of formula`);

  const reMatch = rhsRaw.match(/\(([^()|]+)\|([^()|]+)\)/);
  if (!reMatch) {
    throw new RangeError(`${fn}: formula must contain a random-effects term such as '(1 | group)'`);
  }
  const reLhs = reMatch[1].trim();
  const groupVar = reMatch[2].trim();
  if (!groupVar) throw new RangeError(`${fn}: missing grouping variable in random-effects term`);

  // Parse random terms
  const reParts = reLhs
    .split('+')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  let hasRandomIntercept = true;
  const randomTerms: string[] = [];
  for (const part of reParts) {
    if (part === '1') {
      hasRandomIntercept = true;
    } else if (part === '0' || part === '-1') {
      hasRandomIntercept = false;
    } else {
      randomTerms.push(part);
    }
  }

  // Parse fixed terms from remainder of RHS
  const fixedStr = rhsRaw.replace(reMatch[0], '').trim();
  const fixedTokens = fixedStr
    .split('+')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  let hasFixedIntercept = true;
  const fixedTerms: string[] = [];
  for (const tok of fixedTokens) {
    if (tok === '1') {
      hasFixedIntercept = true;
    } else if (tok === '0' || tok === '-1') {
      hasFixedIntercept = false;
    } else if (tok.startsWith('-')) {
      if (tok.slice(1).trim() === '1') hasFixedIntercept = false;
    } else {
      fixedTerms.push(tok);
    }
  }

  return {
    response,
    fixedTerms,
    hasFixedIntercept,
    randomTerms,
    hasRandomIntercept,
    groupVar,
  };
}

function extractColumn(data: MixedModelTabularData, name: string, fn: string): (number | string)[] {
  if (Array.isArray(data)) {
    if (data.length === 0) throw new RangeError(`${fn}: data table must be non-empty`);
    return data.map((row, i) => {
      if (!(name in row)) {
        throw new RangeError(`${fn}: column '${name}' not found in row ${i}`);
      }
      return row[name];
    });
  }
  if (typeof data === 'object' && data !== null) {
    const col = Reflect.get(data, name) as readonly (number | string)[] | undefined;
    if (!Array.isArray(col) || col.length === 0) {
      throw new RangeError(`${fn}: column '${name}' not found or empty in data object`);
    }
    return [...col];
  }
  throw new TypeError(`${fn}: data must be an array of row objects or a column-map object`);
}

function toNumericColumn(col: readonly (number | string)[], name: string, fn: string): number[] {
  return col.map((v, i) => {
    if (typeof v !== 'number') {
      throw new TypeError(`${fn}: numeric column '${name}' has non-number value at index ${i}`);
    }
    if (!Number.isFinite(v)) {
      throw new RangeError(`${fn}: numeric column '${name}' has non-finite value at index ${i}`);
    }
    return v;
  });
}

function extractTabularDesign(
  data: MixedModelTabularData,
  formula: string,
  fn: string
): {
  X: number[][];
  y: number[];
  Z: number[][];
  G: string[];
  fixedNames: string[];
  randomNames: string[];
  hasFixedIntercept: boolean;
} {
  const parsed = parseMixedFormula(formula, fn);
  const y = toNumericColumn(extractColumn(data, parsed.response, fn), parsed.response, fn);
  const n = y.length;
  const G = extractColumn(data, parsed.groupVar, fn).map((v) => String(v));
  if (G.length !== n) throw new RangeError(`${fn}: grouping column length mismatch`);

  const fixedCols: number[][] = [];
  const fixedNames: string[] = [];
  if (parsed.hasFixedIntercept) {
    fixedCols.push(new Array<number>(n).fill(1));
    fixedNames.push('(Intercept)');
  }
  for (const term of parsed.fixedTerms) {
    const c = toNumericColumn(extractColumn(data, term, fn), term, fn);
    if (c.length !== n) throw new RangeError(`${fn}: column '${term}' length mismatch`);
    fixedCols.push(c);
    fixedNames.push(term);
  }
  if (fixedCols.length === 0) {
    throw new RangeError(`${fn}: model must have at least one fixed-effect term`);
  }

  const randomCols: number[][] = [];
  const randomNames: string[] = [];
  if (parsed.hasRandomIntercept) {
    randomCols.push(new Array<number>(n).fill(1));
    randomNames.push('(Intercept)');
  }
  for (const term of parsed.randomTerms) {
    const c = toNumericColumn(extractColumn(data, term, fn), term, fn);
    if (c.length !== n) throw new RangeError(`${fn}: column '${term}' length mismatch`);
    randomCols.push(c);
    randomNames.push(term);
  }
  if (randomCols.length === 0) {
    throw new RangeError(`${fn}: model must have at least one random-effect term`);
  }

  const X: number[][] = Array.from({ length: n }, (_, i) => fixedCols.map((c) => c[i]));
  const Z: number[][] = Array.from({ length: n }, (_, i) => randomCols.map((c) => c[i]));
  return {
    X,
    y,
    Z,
    G,
    fixedNames,
    randomNames,
    hasFixedIntercept: parsed.hasFixedIntercept,
  };
}

// =============================================================================
// 1. fitlmematrix (Profiled REML / ML Linear Mixed-Effects Model)
// =============================================================================

interface LmeEval {
  negLogLik: number;
  logLik: number;
  beta: number[];
  sigma2: number;
  covBeta: number[][];
  Lv: number[][];
  Vinv: number[][];
  b: number[];
  bStderr: number[];
  Ddiag: number[];
}

/**
 * Fit a linear mixed-effects model from design matrices `y = X * beta + Z * b + e`
 * via exact profiled REML (default) or ML optimization, matching MATLAB `fitlmematrix`.
 *
 * @param XInput - Fixed-effects design matrix (`n x p`)
 * @param yInput - Response vector (`n`)
 * @param ZInput - Random-effects design matrix (`n x q`, e.g. column of ones for random intercept)
 * @param GInput - Grouping vector (`n`, string or number labels)
 * @param options - Optional {@link FitLmeOptions}
 * @returns {@link LinearMixedModelObject}
 *
 * @example
 * const X = [[1, 0], [1, 1], [1, 0], [1, 1], [1, 0], [1, 1]];
 * const Z = [[1], [1], [1], [1], [1], [1]];
 * const mdl = fitlmematrix(X, [1, 3, 2, 4, 5, 7], Z, ['A', 'A', 'B', 'B', 'C', 'C']);
 * mdl.coefficients // fixed intercept & slope
 */
export function fitlmematrix(
  XInput: NativeMatrixInput<number[][]>,
  yInput: ScientificVector,
  ZInput?: NativeMatrixInput<number[][]>,
  GInput?: readonly (string | number)[],
  options: FitLmeOptions = {}
): LinearMixedModelObject {
  const rawX = smRequireMatrix('fitlmematrix', XInput);
  const y = smRequireVector('fitlmematrix', yInput);
  const n = rawX.length;
  if (y.length !== n) {
    throw new RangeError(`fitlmematrix: y length (${y.length}) must match X rows (${n})`);
  }

  const prependIntercept = options.intercept === true;
  const X: number[][] = prependIntercept
    ? rawX.map((row) => [1, ...row])
    : rawX.map((row) => [...row]);
  const p = X[0].length;
  if (n <= p) {
    throw new RangeError(
      `fitlmematrix: need more observations (${n}) than fixed parameters (${p})`
    );
  }

  const Z: number[][] =
    ZInput !== undefined
      ? smRequireMatrix('fitlmematrix', ZInput)
      : Array.from({ length: n }, () => [1]);
  if (Z.length !== n) {
    throw new RangeError(`fitlmematrix: Z rows (${Z.length}) must match X rows (${n})`);
  }
  const q = Z[0].length;

  let groupLabels: string[];
  if (GInput !== undefined) {
    if (!Array.isArray(GInput) || GInput.length !== n) {
      throw new RangeError(`fitlmematrix: G must be an array of length ${n}`);
    }
    groupLabels = GInput.map((v) => String(v));
  } else {
    groupLabels = new Array<string>(n).fill('1');
  }

  const groupLevels = [...new Set(groupLabels)];
  const nGroups = groupLevels.length;
  const groupIndexMap = new Map<string, number>();
  groupLevels.forEach((lvl, idx) => groupIndexMap.set(lvl, idx));

  const fitMethod = options.fitMethod ?? 'REML';
  if (fitMethod !== 'REML' && fitMethod !== 'ML') {
    throw new TypeError(`fitlmematrix: fitMethod must be 'REML' or 'ML'`);
  }
  const covPattern = options.covariancePattern ?? 'diagonal';
  const nTheta = covPattern === 'isotropic' ? 1 : q;

  // Build expanded block random-effect design matrix Zfull (n x (nGroups * q))
  const totalRe = nGroups * q;
  const Zfull: number[][] = Array.from({ length: n }, () => new Array<number>(totalRe).fill(0));
  for (let i = 0; i < n; i++) {
    const gIdx = groupIndexMap.get(groupLabels[i]) ?? 0;
    const colOff = gIdx * q;
    for (let r = 0; r < q; r++) {
      Zfull[i][colOff + r] = Z[i][r];
    }
  }
  const ZfullT = smTranspose(Zfull);
  const Xt = smTranspose(X);

  const evalTheta = (thetaVec: readonly number[]): LmeEval | null => {
    const Ddiag = new Array<number>(totalRe);
    for (let g = 0; g < nGroups; g++) {
      for (let r = 0; r < q; r++) {
        Ddiag[g * q + r] = nTheta === 1 ? thetaVec[0] : thetaVec[r];
      }
    }

    // V = I + Zfull * diag(Ddiag) * Zfull^T
    const V: number[][] = Array.from({ length: n }, (_, i) =>
      Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))
    );
    for (let i = 0; i < n; i++) {
      const gIdx = groupIndexMap.get(groupLabels[i]) ?? 0;
      const off = gIdx * q;
      for (let j = i; j < n; j++) {
        if (groupLabels[j] !== groupLabels[i]) continue;
        let acc = 0;
        for (let r = 0; r < q; r++) acc += Z[i][r] * Ddiag[off + r] * Z[j][r];
        V[i][j] += acc;
        if (i !== j) V[j][i] += acc;
      }
    }

    let Lv: number[][];
    try {
      Lv = smCholeskyLower(V);
    } catch {
      return null;
    }

    let logDetV = 0;
    for (let i = 0; i < n; i++) {
      if (!(Lv[i][i] > 0) || !Number.isFinite(Lv[i][i])) return null;
      logDetV += 2 * Math.log(Lv[i][i]);
    }

    // Solve Lv * Xtilde = X and Lv * ytilde = y
    const ytilde = smForwardSolve(Lv, y);
    const XtildeCols: number[][] = Array.from({ length: p }, (_, j) => smForwardSolve(Lv, Xt[j]));

    // A = Xtilde^T Xtilde = X^T V^{-1} X
    const A: number[][] = Array.from({ length: p }, (_, a) =>
      Array.from({ length: p }, (_, b) => smDot(XtildeCols[a], XtildeCols[b]))
    );
    let La: number[][];
    try {
      La = smCholeskyLower(A);
    } catch {
      return null;
    }
    let logDetA = 0;
    for (let j = 0; j < p; j++) {
      if (!(La[j][j] > 0) || !Number.isFinite(La[j][j])) return null;
      logDetA += 2 * Math.log(La[j][j]);
    }

    const Xty = XtildeCols.map((col) => smDot(col, ytilde));
    const beta = smBackSolveTranspose(La, smForwardSolve(La, Xty));

    // Quadratic form Q = ||ytilde - Xtilde * beta||^2
    let Q = 0;
    for (let i = 0; i < n; i++) {
      let xb = 0;
      for (let j = 0; j < p; j++) xb += XtildeCols[j][i] * beta[j];
      const d = ytilde[i] - xb;
      Q += d * d;
    }

    const dfDenom = fitMethod === 'REML' ? n - p : n;
    const sigma2 = Math.max(Q / dfDenom, 1e-15);
    const logLik =
      fitMethod === 'REML'
        ? -0.5 * ((n - p) * Math.log(2 * Math.PI * sigma2) + logDetV + logDetA + (n - p))
        : -0.5 * (n * Math.log(2 * Math.PI * sigma2) + logDetV + n);

    if (!Number.isFinite(logLik)) return null;

    // Defer Vinv/BLUP computation until final optimum — fill lightweight placeholders here
    return {
      negLogLik: -logLik,
      logLik,
      beta,
      sigma2,
      covBeta: [],
      Lv,
      Vinv: [],
      b: [],
      bStderr: [],
      Ddiag,
    };
  };

  // Optimize log(theta) via BFGS and compare against boundary theta = 0
  const initLogTheta = new Array<number>(nTheta).fill(0);
  const bounds: [number, number][] = Array.from({ length: nTheta }, () => [-20, 12]);
  const opt = smBfgs(
    (logTh) => {
      const ev = evalTheta(logTh.map((v) => Math.exp(v)));
      return ev ? ev.negLogLik : 1e30;
    },
    initLogTheta,
    { bounds, tol: 1e-9, maxIter: options.maxIter ?? 200 }
  );

  let bestTheta = opt.x.map((v) => Math.exp(v));
  let bestEval = evalTheta(bestTheta);
  const boundaryTheta = new Array<number>(nTheta).fill(0);
  const boundaryEval = evalTheta(boundaryTheta);

  if (boundaryEval && (!bestEval || boundaryEval.negLogLik <= bestEval.negLogLik + 1e-12)) {
    bestTheta = boundaryTheta;
    bestEval = boundaryEval;
  }
  if (!bestEval) {
    throw new RangeError('fitlmematrix: failed to converge to a valid positive-definite model');
  }

  // Final covariance, V^{-1}, and exact BLUPs + prediction error SEs
  const { beta, sigma2, Lv, Ddiag, logLik } = bestEval;
  const Vinv: number[][] = Array.from({ length: n }, () => new Array<number>(n));
  const eVec = new Array<number>(n).fill(0);
  for (let j = 0; j < n; j++) {
    eVec[j] = 1;
    const col = smBackSolveTranspose(Lv, smForwardSolve(Lv, eVec));
    for (let i = 0; i < n; i++) Vinv[i][j] = col[i];
    eVec[j] = 0;
  }

  const VinvX = smMatMul(Vinv, X);
  const XtVinvX = smMatMul(Xt, VinvX);
  const invXtVinvX = smInvertMatrix(XtVinvX, 'fitlmematrix');
  const covb = invXtVinvX.map((row) => row.map((v) => v * sigma2));
  const stderr = covb.map((row, j) => Math.sqrt(Math.max(0, row[j])));
  const dfResidual = n - p;
  const tValues = beta.map((bj, j) => (stderr[j] > 0 ? bj / stderr[j] : NaN));
  const pValues = tValues.map((t) => (Number.isFinite(t) ? studentTTwoSidedP(t, dfResidual) : NaN));

  // BLUPs: b = D * Zfull^T * V^{-1} * (y - X * beta)
  const marginalFitted = smMatVec(X, beta);
  const margResid = y.map((yi, i) => yi - marginalFitted[i]);
  const VinvResid = smMatVec(Vinv, margResid);
  const ZtVinvResid = smMatVec(ZfullT, VinvResid);
  const b = ZtVinvResid.map((v, idx) => Ddiag[idx] * v);

  // Conditional prediction error variance: Cov(b - b_hat) = sigma2 * (D - D Z^T P Z D)
  // where P = V^{-1} - V^{-1} X (X^T V^{-1} X)^{-1} X^T V^{-1}
  const VinvXinvA = smMatMul(VinvX, invXtVinvX);
  const Pmat: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => {
      let sub = 0;
      for (let k = 0; k < p; k++) sub += VinvXinvA[i][k] * VinvX[j][k];
      return Vinv[i][j] - sub;
    })
  );
  const ZtPZ = smMatMul(smMatMul(ZfullT, Pmat), Zfull);
  const bStderr = Array.from({ length: totalRe }, (_, idx) => {
    const d = Ddiag[idx];
    const condVar = sigma2 * Math.max(0, d - d * d * ZtPZ[idx][idx]);
    return Math.sqrt(condVar);
  });

  const Zb = smMatVec(Zfull, b);
  const fittedValues = marginalFitted.map((m, i) => m + Zb[i]);
  const residuals = y.map((yi, i) => yi - fittedValues[i]);

  const fixedEffectNames =
    options.fixedEffectNames && options.fixedEffectNames.length === p
      ? [...options.fixedEffectNames]
      : Array.from({ length: p }, (_, j) =>
          j === 0 && (prependIntercept || X.every((r) => r[0] === 1)) ? '(Intercept)' : `x${j}`
        );
  const reBaseNames =
    options.randomEffectNames && options.randomEffectNames.length === q
      ? [...options.randomEffectNames]
      : Array.from({ length: q }, (_, r) => (r === 0 ? '(Intercept)' : `z${r}`));

  const randomEffectGroups: string[] = [];
  const randomEffectNames: string[] = [];
  for (let g = 0; g < nGroups; g++) {
    for (let r = 0; r < q; r++) {
      randomEffectGroups.push(groupLevels[g]);
      randomEffectNames.push(reBaseNames[r]);
    }
  }

  const psi: number[][] = Array.from({ length: q }, (_, r) =>
    Array.from({ length: q }, (_, c) =>
      r === c ? sigma2 * (nTheta === 1 ? bestTheta[0] : bestTheta[r]) : 0
    )
  );
  const residualStd = Math.sqrt(sigma2);
  const numParams = p + nTheta + 1;
  const aic = -2 * logLik + 2 * numParams;
  const bic = -2 * logLik + numParams * Math.log(fitMethod === 'REML' ? n - p : n);
  const deviance = -2 * logLik;

  const model: LinearMixedModelObject = {
    kind: 'LinearMixedModel',
    coefficients: beta,
    stderr,
    tValues,
    pValues,
    covb,
    fixedEffectNames,
    randomEffectValues: b,
    randomEffectStderr: bStderr,
    randomEffectGroups,
    randomEffectNames,
    groupLevels,
    psi,
    theta: bestTheta,
    residualStd,
    residualVariance: sigma2,
    logLikelihood: logLik,
    aic,
    bic,
    deviance,
    dfResidual,
    fittedValues,
    marginalFitted,
    residuals,
    fitMethod,
    intercept: prependIntercept || X.every((r) => r[0] === 1),
    fixedEffects: () => fixedEffects(model),
    randomEffects: () => randomEffects(model),
    covarianceParameters: () => covarianceParameters(model),
    coefCI: (alpha = 0.05) => coefCI(model, alpha),
    coefTest: (H, c) => coefTest(model, H, c),
    predict(XnewInput, ZnewInput, groupNew) {
      const XnewRaw = smRequireMatrix('LinearMixedModel.predict', XnewInput);
      const Xnew = prependIntercept
        ? XnewRaw.map((row) => [1, ...row])
        : XnewRaw.map((row) => [...row]);
      if (Xnew[0].length !== p) {
        throw new RangeError(
          `LinearMixedModel.predict: expected ${p} fixed columns, got ${Xnew[0].length}`
        );
      }
      const preds = smMatVec(Xnew, beta);
      if (groupNew !== undefined) {
        if (groupNew.length !== Xnew.length) {
          throw new RangeError('LinearMixedModel.predict: groupNew length must match Xnew rows');
        }
        const Znew =
          ZnewInput !== undefined
            ? smRequireMatrix('LinearMixedModel.predict', ZnewInput)
            : Array.from({ length: Xnew.length }, () => new Array<number>(q).fill(1));
        for (let i = 0; i < Xnew.length; i++) {
          const gIdx = groupIndexMap.get(String(groupNew[i]));
          if (gIdx !== undefined) {
            const off = gIdx * q;
            for (let r = 0; r < q; r++) preds[i] += Znew[i][r] * b[off + r];
          }
        }
      }
      return preds;
    },
  };

  return model;
}

// =============================================================================
// 2. fitlme (Formula or matrix convenience wrapper over fitlmematrix)
// =============================================================================

/**
 * Fit a linear mixed-effects model (`fitlme`), accepting either:
 * 1. Formula + tabular data: `fitlme(table, 'y ~ x1 + (1 | group)', options?)`, or
 * 2. Numeric arrays: `fitlme(X, y, group, options?)` (random intercept by `group`).
 *
 * @param dataOrX - Tabular data or fixed-effects predictor matrix (`n x p`)
 * @param formulaOrY - Formula string or response vector (`n`)
 * @param groupOrOpts - Options (for formula form) or grouping array (for matrix form)
 * @param options - Options (for matrix form)
 * @returns {@link LinearMixedModelObject}
 *
 * @example
 * fitlme([[0], [1], [0], [1], [0], [1]], [1, 3, 2, 4, 5, 7], ['A', 'A', 'B', 'B', 'C', 'C'])
 */
export function fitlme(
  data: MixedModelTabularData,
  formula: string,
  options?: FitLmeOptions
): LinearMixedModelObject;
export function fitlme(
  X: NativeMatrixInput<number[][]>,
  y: ScientificVector,
  group: readonly (string | number)[],
  options?: FitLmeOptions
): LinearMixedModelObject;
export function fitlme(
  dataOrX: MixedModelTabularData | NativeMatrixInput<number[][]>,
  formulaOrY: string | ScientificVector,
  groupOrOpts?: readonly (string | number)[] | FitLmeOptions,
  options?: FitLmeOptions
): LinearMixedModelObject {
  if (typeof formulaOrY === 'string') {
    const opts = (groupOrOpts && !Array.isArray(groupOrOpts) ? groupOrOpts : {}) as FitLmeOptions;
    const extracted = extractTabularDesign(dataOrX as MixedModelTabularData, formulaOrY, 'fitlme');
    return fitlmematrix(extracted.X, extracted.y, extracted.Z, extracted.G, {
      ...opts,
      intercept: false,
      fixedEffectNames: extracted.fixedNames,
      randomEffectNames: extracted.randomNames,
    });
  }
  const X = smRequireMatrix('fitlme', dataOrX);
  const y = smRequireVector('fitlme', formulaOrY);
  if (!Array.isArray(groupOrOpts)) {
    throw new TypeError('fitlme: expected grouping vector as third argument');
  }
  const opts = options ?? {};
  const Z = Array.from({ length: X.length }, () => [1]);
  return fitlmematrix(X, y, Z, groupOrOpts, {
    ...opts,
    intercept: opts.intercept !== false,
  });
}

// =============================================================================
// 3. fitglme (Laplace-Approximated Generalized Linear Mixed-Effects Model)
// =============================================================================

function glmeUnitDeviance(family: CanonicalGlmFamily, y: number, mu: number): number {
  if (family === 'normal') return (y - mu) * (y - mu);
  if (family === 'binomial') {
    const m = Math.min(1 - 1e-12, Math.max(1e-12, mu));
    const a = y > 0 ? y * Math.log(y / m) : 0;
    const b = y < 1 ? (1 - y) * Math.log((1 - y) / (1 - m)) : 0;
    return 2 * (a + b);
  }
  if (family === 'poisson') {
    const m = Math.max(mu, 1e-12);
    return 2 * ((y > 0 ? y * Math.log(y / m) : 0) - (y - m));
  }
  const m = Math.max(mu, 1e-12);
  return 2 * (-Math.log(y / m) + (y - m) / m);
}

function glmeVariance(family: CanonicalGlmFamily, mu: number): number {
  if (family === 'normal') return 1;
  if (family === 'binomial') {
    const m = Math.min(1 - 1e-12, Math.max(1e-12, mu));
    return m * (1 - m);
  }
  if (family === 'poisson') return Math.max(mu, 1e-12);
  return Math.max(mu * mu, 1e-24);
}

function glmeCondLogLik(
  family: CanonicalGlmFamily,
  y: readonly number[],
  mu: readonly number[],
  dispersion: number
): number {
  const n = y.length;
  if (family === 'binomial') {
    let ll = 0;
    for (let i = 0; i < n; i++) {
      const m = Math.min(1 - 1e-12, Math.max(1e-12, mu[i]));
      ll += y[i] * Math.log(m) + (1 - y[i]) * Math.log(1 - m);
    }
    return ll;
  }
  if (family === 'poisson') {
    let ll = 0;
    for (let i = 0; i < n; i++) {
      const m = Math.max(mu[i], 1e-12);
      // Omit constant log(y!) in comparison or compute via Stirling/exact for small integers
      let logFact = 0;
      const yi = Math.round(y[i]);
      if (yi > 1 && Math.abs(y[i] - yi) < 1e-9 && yi <= 170) {
        for (let k = 2; k <= yi; k++) logFact += Math.log(k);
      }
      ll += y[i] * Math.log(m) - m - logFact;
    }
    return ll;
  }
  if (family === 'gamma') {
    let dev = 0;
    for (let i = 0; i < n; i++) dev += glmeUnitDeviance('gamma', y[i], mu[i]);
    return -0.5 * (dev / Math.max(dispersion, 1e-12) + n * Math.log(2 * Math.PI * dispersion));
  }
  let rss = 0;
  for (let i = 0; i < n; i++) rss += (y[i] - mu[i]) ** 2;
  const s2 = Math.max(rss / n, 1e-15);
  return -0.5 * (n * Math.log(2 * Math.PI * s2) + n);
}

function fitGlmeCore(
  X: number[][],
  y: number[],
  groupLabels: string[],
  fixedNames: string[],
  randomName: string,
  hasIntercept: boolean,
  options: FitGlmeOptions
): GeneralizedLinearMixedModelObject {
  const n = X.length;
  const p = X[0].length;
  const distr = options.distribution ?? options.family ?? 'normal';

  // Fit base GLM for validation, family normalization, and warm starting values
  const baseGlm = glm(X, y, {
    family: distr,
    link: options.link,
    intercept: false,
  });

  const canonical = baseGlm.family;
  const linkName = baseGlm.link;
  const linkFns = resolveGlmLink(linkName, 'fitglme');

  // Normal + identity reduces directly to exact REML linear mixed model!
  if (canonical === 'normal' && linkName === 'identity') {
    const Z = Array.from({ length: n }, () => [1]);
    const lme = fitlmematrix(X, y, Z, groupLabels, {
      intercept: false,
      fixedEffectNames: fixedNames,
      randomEffectNames: [randomName],
      maxIter: options.maxIter,
    });
    const obj: GeneralizedLinearMixedModelObject = {
      kind: 'GeneralizedLinearMixedModel',
      family: 'normal',
      link: 'identity',
      coefficients: lme.coefficients,
      stderr: lme.stderr,
      tValues: lme.tValues,
      pValues: lme.pValues,
      covb: lme.covb,
      fixedEffectNames: lme.fixedEffectNames,
      randomEffectValues: lme.randomEffectValues,
      randomEffectStderr: lme.randomEffectStderr,
      randomEffectGroups: lme.randomEffectGroups,
      randomEffectNames: lme.randomEffectNames,
      groupLevels: lme.groupLevels,
      psi: lme.psi,
      theta: lme.theta,
      residualStd: lme.residualStd,
      dispersion: lme.residualVariance,
      dispersionEstimated: true,
      logLikelihood: lme.logLikelihood,
      aic: lme.aic,
      bic: lme.bic,
      deviance: lme.deviance,
      dfResidual: lme.dfResidual,
      fittedValues: lme.fittedValues,
      residuals: lme.residuals,
      intercept: hasIntercept,
      fixedEffects: () => fixedEffects(obj),
      randomEffects: () => randomEffects(obj),
      covarianceParameters: () => covarianceParameters(obj),
      coefCI: (alpha = 0.05) => coefCI(obj, alpha),
      predict: (Xnew, gNew) => lme.predict(Xnew, undefined, gNew),
    };
    return obj;
  }

  const groupLevels = [...new Set(groupLabels)];
  const nGroups = groupLevels.length;
  const groupIdx = groupLabels.map((lbl) => groupLevels.indexOf(lbl));
  const groupIndexMap = new Map<string, number>();
  groupLevels.forEach((lvl, idx) => groupIndexMap.set(lvl, idx));

  const maxIter = options.maxIter ?? 80;

  interface GlmeLaplaceEval {
    beta: number[];
    b: number[];
    covBeta: number[][];
    bStderr: number[];
    mu: number[];
    deviance: number;
    dispersion: number;
    laplaceLogLik: number;
  }

  const evalTau2 = (tau2: number): GlmeLaplaceEval | null => {
    const dim = p + nGroups;
    let params = [...baseGlm.coefficients, ...new Array<number>(nGroups).fill(0)];
    const invTau2 = tau2 > 1e-12 ? 1 / tau2 : 1e12;

    let lastH: number[][] = Array.from({ length: dim }, () => new Array<number>(dim).fill(0));

    for (let iter = 0; iter < maxIter; iter++) {
      const beta = params.slice(0, p);
      const b = params.slice(p);
      const w = new Array<number>(n);
      const z = new Array<number>(n);
      for (let i = 0; i < n; i++) {
        const eta = smDot(X[i], beta) + b[groupIdx[i]];
        const mu = linkFns.clampMu(linkFns.linkInv(eta));
        const dm = linkFns.dMuDEta(eta, mu);
        const v = glmeVariance(canonical, mu);
        w[i] = Math.min(1e6, Math.max((dm * dm) / v, 1e-10));
        z[i] = eta + (y[i] - mu) / dm;
      }

      // Assemble penalized normal equations for [beta; b]
      const H: number[][] = Array.from({ length: dim }, () => new Array<number>(dim).fill(0));
      const rhs = new Array<number>(dim).fill(0);
      for (let i = 0; i < n; i++) {
        const wi = w[i];
        const gi = p + groupIdx[i];
        const row = X[i];
        for (let a = 0; a < p; a++) {
          const wa = wi * row[a];
          for (let c = 0; c < p; c++) H[a][c] += wa * row[c];
          H[a][gi] += wa;
          H[gi][a] += wa;
          rhs[a] += wa * z[i];
        }
        H[gi][gi] += wi;
        rhs[gi] += wi * z[i];
      }
      for (let g = 0; g < nGroups; g++) {
        H[p + g][p + g] += invTau2;
      }
      for (let a = 0; a < p; a++) H[a][a] += 1e-10;
      lastH = H;

      let nextParams: number[];
      try {
        nextParams = smSolveLinear(H, rhs, 'fitglme');
      } catch {
        return null;
      }

      let maxDiff = 0;
      for (let k = 0; k < dim; k++)
        maxDiff = Math.max(maxDiff, Math.abs(nextParams[k] - params[k]));
      params = nextParams;
      if (maxDiff < 1e-8) break;
    }

    const beta = params.slice(0, p);
    const b = params.slice(p);
    const mu = new Array<number>(n);
    let deviance = 0;
    let pearsonChi2 = 0;
    const ztWzDiag = new Array<number>(nGroups).fill(0);
    for (let i = 0; i < n; i++) {
      const eta = smDot(X[i], beta) + b[groupIdx[i]];
      const mui = linkFns.clampMu(linkFns.linkInv(eta));
      mu[i] = mui;
      deviance += Math.max(0, glmeUnitDeviance(canonical, y[i], mui));
      const v = glmeVariance(canonical, mui);
      pearsonChi2 += (y[i] - mui) ** 2 / v;
      const dm = linkFns.dMuDEta(eta, mui);
      ztWzDiag[groupIdx[i]] += (dm * dm) / v;
    }

    const dfResid = Math.max(1, n - p);
    const dispersion = baseGlm.dispersionEstimated ? pearsonChi2 / dfResid : 1;

    // Laplace log-likelihood: condLL - 0.5/tau2 * sum(b^2) - 0.5 * sum(log(1 + tau2 * ztWz_g))
    const condLL = glmeCondLogLik(canonical, y, mu, dispersion);
    let penalty = 0;
    let logDetHalf = 0;
    if (tau2 > 1e-12) {
      for (let g = 0; g < nGroups; g++) {
        penalty += (0.5 * b[g] * b[g]) / tau2;
        logDetHalf += 0.5 * Math.log(1 + tau2 * ztWzDiag[g]);
      }
    }
    const laplaceLogLik = condLL - penalty - logDetHalf;
    if (!Number.isFinite(laplaceLogLik)) return null;

    let invH: number[][];
    try {
      invH = smInvertMatrix(lastH, 'fitglme');
    } catch {
      return null;
    }
    const covBeta: number[][] = Array.from({ length: p }, (_, a) =>
      Array.from({ length: p }, (_, c) => invH[a][c] * dispersion)
    );
    const bStderr = Array.from({ length: nGroups }, (_, g) =>
      Math.sqrt(Math.max(0, invH[p + g][p + g] * dispersion))
    );

    return { beta, b, covBeta, bStderr, mu, deviance, dispersion, laplaceLogLik };
  };

  // Optimize log(tau2) via BFGS and compare with boundary tau2 = 0
  const opt = smBfgs(
    (u) => {
      const ev = evalTau2(Math.exp(u[0]));
      return ev ? -ev.laplaceLogLik : 1e30;
    },
    [-1],
    { bounds: [[-14, 6]], tol: 1e-6, maxIter: 60 }
  );

  let bestTau2 = Math.exp(opt.x[0]);
  let best = evalTau2(bestTau2);
  const zeroEval = evalTau2(0);
  if (zeroEval && (!best || zeroEval.laplaceLogLik >= best.laplaceLogLik - 1e-10)) {
    bestTau2 = 0;
    best = zeroEval;
  }
  if (!best) {
    throw new RangeError('fitglme: Laplace estimation failed to converge');
  }

  const dfResidual = n - p;
  const stderr = best.covBeta.map((row, j) => Math.sqrt(Math.max(0, row[j])));
  const tValues = best.beta.map((bj, j) => (stderr[j] > 0 ? bj / stderr[j] : NaN));
  const pValues = tValues.map((t) => {
    if (!Number.isFinite(t)) return NaN;
    return baseGlm.dispersionEstimated
      ? studentTTwoSidedP(t, dfResidual)
      : erfcScalar(Math.abs(t) / Math.SQRT2);
  });
  const kParams = p + 1 + (baseGlm.dispersionEstimated ? 1 : 0);
  const aic = -2 * best.laplaceLogLik + 2 * kParams;
  const bic = -2 * best.laplaceLogLik + kParams * Math.log(n);
  const residuals = y.map((yi, i) => yi - best.mu[i]);

  const model: GeneralizedLinearMixedModelObject = {
    kind: 'GeneralizedLinearMixedModel',
    family: canonical,
    link: linkName,
    coefficients: best.beta,
    stderr,
    tValues,
    pValues,
    covb: best.covBeta,
    fixedEffectNames: fixedNames,
    randomEffectValues: best.b,
    randomEffectStderr: best.bStderr,
    randomEffectGroups: groupLevels,
    randomEffectNames: groupLevels.map(() => randomName),
    groupLevels,
    psi: [[bestTau2]],
    theta: [bestTau2],
    residualStd: Math.sqrt(best.dispersion),
    dispersion: best.dispersion,
    dispersionEstimated: baseGlm.dispersionEstimated,
    logLikelihood: best.laplaceLogLik,
    aic,
    bic,
    deviance: best.deviance,
    dfResidual,
    fittedValues: best.mu,
    residuals,
    intercept: hasIntercept,
    fixedEffects: () => fixedEffects(model),
    randomEffects: () => randomEffects(model),
    covarianceParameters: () => covarianceParameters(model),
    coefCI: (alpha = 0.05) => coefCI(model, alpha),
    predict(XnewInput, groupNew) {
      const XnewRaw = smRequireMatrix('GeneralizedLinearMixedModel.predict', XnewInput);
      const Xnew =
        hasIntercept && XnewRaw[0].length === p - 1
          ? XnewRaw.map((row) => [1, ...row])
          : XnewRaw.map((row) => [...row]);
      if (Xnew[0].length !== p) {
        throw new RangeError(
          `GeneralizedLinearMixedModel.predict: expected ${p} columns, got ${Xnew[0].length}`
        );
      }
      return Xnew.map((row, i) => {
        let eta = smDot(row, best.beta);
        if (groupNew !== undefined) {
          const gIdx = groupIndexMap.get(String(groupNew[i]));
          if (gIdx !== undefined) eta += best.b[gIdx];
        }
        return linkFns.linkInv(eta);
      });
    },
  };

  return model;
}

/**
 * Fit a generalized linear mixed-effects model (`fitglme`), supporting both
 * formula + tabular data (`fitglme(table, 'y ~ x + (1 | group)', opts?)`) and
 * matrix arrays (`fitglme(X, y, group, opts?)`).
 *
 * @param dataOrX - Tabular data or predictor matrix (`n x p`)
 * @param formulaOrY - Formula string or response vector (`n`)
 * @param groupOrOpts - Options (for formula form) or grouping vector (for matrix form)
 * @param options - Options (for matrix form)
 * @returns {@link GeneralizedLinearMixedModelObject}
 *
 * @example
 * fitglme([[0], [1], [0], [1], [0], [1]], [0, 1, 0, 1, 1, 1], ['A', 'A', 'B', 'B', 'C', 'C'], { distribution: 'binomial' })
 */
export function fitglme(
  data: MixedModelTabularData,
  formula: string,
  options?: FitGlmeOptions
): GeneralizedLinearMixedModelObject;
export function fitglme(
  X: NativeMatrixInput<number[][]>,
  y: ScientificVector,
  group: readonly (string | number)[],
  options?: FitGlmeOptions
): GeneralizedLinearMixedModelObject;
export function fitglme(
  dataOrX: MixedModelTabularData | NativeMatrixInput<number[][]>,
  formulaOrY: string | ScientificVector,
  groupOrOpts?: readonly (string | number)[] | FitGlmeOptions,
  options?: FitGlmeOptions
): GeneralizedLinearMixedModelObject {
  if (typeof formulaOrY === 'string') {
    const opts = (groupOrOpts && !Array.isArray(groupOrOpts) ? groupOrOpts : {}) as FitGlmeOptions;
    const ext = extractTabularDesign(dataOrX as MixedModelTabularData, formulaOrY, 'fitglme');
    return fitGlmeCore(
      ext.X,
      ext.y,
      ext.G,
      ext.fixedNames,
      ext.randomNames[0] ?? '(Intercept)',
      ext.hasFixedIntercept,
      opts
    );
  }
  const Xraw = smRequireMatrix('fitglme', dataOrX);
  const y = smRequireVector('fitglme', formulaOrY);
  if (!Array.isArray(groupOrOpts)) {
    throw new TypeError('fitglme: expected grouping vector as third argument');
  }
  if (groupOrOpts.length !== Xraw.length) {
    throw new RangeError('fitglme: group length must match X rows');
  }
  const opts = options ?? {};
  const useIntercept = opts.intercept !== false;
  const X = useIntercept ? Xraw.map((row) => [1, ...row]) : Xraw.map((row) => [...row]);
  const fixedNames =
    opts.fixedEffectNames && opts.fixedEffectNames.length === X[0].length
      ? [...opts.fixedEffectNames]
      : useIntercept
        ? ['(Intercept)', ...Array.from({ length: Xraw[0].length }, (_, j) => `x${j + 1}`)]
        : Array.from({ length: Xraw[0].length }, (_, j) => `x${j + 1}`);

  return fitGlmeCore(
    X,
    y,
    groupOrOpts.map((v) => String(v)),
    fixedNames,
    opts.randomEffectNames?.[0] ?? '(Intercept)',
    useIntercept,
    opts
  );
}

// =============================================================================
// 4. fixedEffects, randomEffects, covarianceParameters
// =============================================================================

/**
 * Extract fixed-effect estimates and inference statistics from a mixed-effects model.
 *
 * @param model - Fitted {@link LinearMixedModelObject} or {@link GeneralizedLinearMixedModelObject}
 * @returns {@link FixedEffectsResult}
 */
export function fixedEffects(model: MixedModelLike): FixedEffectsResult {
  if (
    typeof model !== 'object' ||
    model === null ||
    (model.kind !== 'LinearMixedModel' && model.kind !== 'GeneralizedLinearMixedModel')
  ) {
    throw new TypeError('fixedEffects: expected a LinearMixedModel or GeneralizedLinearMixedModel');
  }
  const useT = model.kind === 'LinearMixedModel' || model.dispersionEstimated;
  const crit = useT
    ? studentTQuantile(0.975, Math.max(1, model.dfResidual))
    : normalQuantile(0.975);

  const stats: FixedEffectStatRow[] = model.coefficients.map((est, j) => {
    const se = model.stderr[j];
    const tStat = model.tValues[j];
    const pValue = model.pValues[j];
    return {
      name: model.fixedEffectNames[j] ?? `x${j}`,
      estimate: est,
      se,
      tStat,
      df: model.dfResidual,
      pValue,
      lower: est - crit * se,
      upper: est + crit * se,
    };
  });
  return {
    beta: [...model.coefficients],
    names: stats.map((s) => s.name),
    stats,
  };
}

/**
 * Extract BLUP / empirical-Bayes random-effect estimates and prediction intervals
 * from a mixed-effects model.
 *
 * @param model - Fitted {@link LinearMixedModelObject} or {@link GeneralizedLinearMixedModelObject}
 * @returns {@link RandomEffectsResult}
 */
export function randomEffects(model: MixedModelLike): RandomEffectsResult {
  if (
    typeof model !== 'object' ||
    model === null ||
    (model.kind !== 'LinearMixedModel' && model.kind !== 'GeneralizedLinearMixedModel')
  ) {
    throw new TypeError(
      'randomEffects: expected a LinearMixedModel or GeneralizedLinearMixedModel'
    );
  }
  const useT = model.kind === 'LinearMixedModel' || model.dispersionEstimated;
  const crit = useT
    ? studentTQuantile(0.975, Math.max(1, model.dfResidual))
    : normalQuantile(0.975);

  const stats: RandomEffectStatRow[] = model.randomEffectValues.map((est, idx) => {
    const se = model.randomEffectStderr[idx] ?? 0;
    const tStat = se > 0 ? est / se : 0;
    const pValue =
      se > 0
        ? useT
          ? studentTTwoSidedP(tStat, Math.max(1, model.dfResidual))
          : erfcScalar(Math.abs(tStat) / Math.SQRT2)
        : 1;
    return {
      group: model.randomEffectGroups[idx] ?? '1',
      name: model.randomEffectNames[idx] ?? '(Intercept)',
      estimate: est,
      se,
      tStat,
      df: model.dfResidual,
      pValue,
      lower: est - crit * se,
      upper: est + crit * se,
    };
  });

  return {
    b: [...model.randomEffectValues],
    groups: [...model.randomEffectGroups],
    names: [...model.randomEffectNames],
    stats,
  };
}

/**
 * Extract random-effects covariance matrices and residual dispersion parameters
 * from a mixed-effects model.
 *
 * @param model - Fitted {@link LinearMixedModelObject} or {@link GeneralizedLinearMixedModelObject}
 * @returns {@link CovarianceParametersResult}
 */
export function covarianceParameters(model: MixedModelLike): CovarianceParametersResult {
  if (
    typeof model !== 'object' ||
    model === null ||
    (model.kind !== 'LinearMixedModel' && model.kind !== 'GeneralizedLinearMixedModel')
  ) {
    throw new TypeError(
      'covarianceParameters: expected a LinearMixedModel or GeneralizedLinearMixedModel'
    );
  }
  const residualVariance =
    model.kind === 'LinearMixedModel' ? model.residualVariance : model.dispersion;
  return {
    psi: [model.psi.map((row) => [...row])],
    residualStd: model.residualStd,
    residualVariance,
    theta: [...model.theta],
    groupNames: [...model.groupLevels],
  };
}

// =============================================================================
// 5. LinearMixedModel & GeneralizedLinearMixedModel callable constructors
// =============================================================================

/**
 * Construct/fit a {@link LinearMixedModelObject} (callable directly or via `LinearMixedModel.fit`).
 *
 * @param dataOrX - Tabular data or fixed-effects predictor matrix
 * @param formulaOrY - Formula string or response vector
 * @param groupOrOpts - Options or grouping vector
 * @param options - Options (when using matrix form)
 * @returns Fitted {@link LinearMixedModelObject}
 */
export const LinearMixedModel: typeof fitlme & {
  fit: typeof fitlme;
  fitMatrix: typeof fitlmematrix;
} = Object.assign(
  ((
    dataOrX: MixedModelTabularData | NativeMatrixInput<number[][]>,
    formulaOrY: string | ScientificVector,
    groupOrOpts?: readonly (string | number)[] | FitLmeOptions,
    options?: FitLmeOptions
  ): LinearMixedModelObject => {
    if (typeof formulaOrY === 'string') {
      return fitlme(
        dataOrX as MixedModelTabularData,
        formulaOrY,
        groupOrOpts as FitLmeOptions | undefined
      );
    }
    return fitlme(
      dataOrX as NativeMatrixInput<number[][]>,
      formulaOrY,
      groupOrOpts as readonly (string | number)[],
      options
    );
  }) as typeof fitlme,
  {
    fit: fitlme,
    fitMatrix: fitlmematrix,
  }
);

/**
 * Construct/fit a {@link GeneralizedLinearMixedModelObject} (callable directly or via
 * `GeneralizedLinearMixedModel.fit`).
 *
 * @param dataOrX - Tabular data or fixed-effects predictor matrix
 * @param formulaOrY - Formula string or response vector
 * @param groupOrOpts - Options or grouping vector
 * @param options - Options (when using matrix form)
 * @returns Fitted {@link GeneralizedLinearMixedModelObject}
 */
export const GeneralizedLinearMixedModel: typeof fitglme & {
  fit: typeof fitglme;
} = Object.assign(
  ((
    dataOrX: MixedModelTabularData | NativeMatrixInput<number[][]>,
    formulaOrY: string | ScientificVector,
    groupOrOpts?: readonly (string | number)[] | FitGlmeOptions,
    options?: FitGlmeOptions
  ): GeneralizedLinearMixedModelObject => {
    if (typeof formulaOrY === 'string') {
      return fitglme(
        dataOrX as MixedModelTabularData,
        formulaOrY,
        groupOrOpts as FitGlmeOptions | undefined
      );
    }
    return fitglme(
      dataOrX as NativeMatrixInput<number[][]>,
      formulaOrY,
      groupOrOpts as readonly (string | number)[],
      options
    );
  }) as typeof fitglme,
  {
    fit: fitglme,
  }
);
