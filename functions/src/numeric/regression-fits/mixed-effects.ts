/**
 * Nonlinear mixed-effects models: `nlmefit` (approximate maximum likelihood)
 * and `nlmefitsa` (stochastic approximation EM), with the names of MATLAB.
 */

import { createSeededRng } from '@danielsimonjr/mathts-core';
import { normalCDF } from '@danielsimonjr/mathts-statistics/internal/analysis';
import { rootsHermite } from '../quadrature/weighted-gauss-nodes.js';
import { convergenceError } from '../optimize/validation.js';
import { toNumericMatrix, type SplineVectorInput } from '../splines-and-interpolation/helpers.js';
import {
  centralJacobian,
  finiteVector,
  factorGram,
  numberFrom,
  readPredictors,
  solveDesign,
  sumSquares,
  type PredictorInput,
} from './fit-kernel.js';

/**
 * Mixed-effects model for one observation: `(phi, x, v) => y` with the
 * parameters `phi` of the group, the predictors `x` of the observation (a
 * number, or a row of a matrix), and the predictors `v` of the group.
 */
export type MixedEffectsModel<X extends number | number[] = number | number[]> = (
  phi: number[],
  x: X,
  v: number[]
) => number;

/** Transformation from the linear predictor to a parameter. */
export type ParameterTransform = 'none' | 'log' | 'probit' | 'logit';

/** Options shared by {@link nlmefit} and {@link nlmefitsa}. */
export interface MixedEffectsOptions {
  /** Zero-based indices of the parameters with a random effect (default all). */
  reParamsSelect?: readonly number[];
  /**
   * Pattern of the covariance of the random effects: `'diagonal'` (default), `'full'`, or a
   * matrix whose nonzero entries mark the blocks of correlated effects.
   */
  covPattern?: 'diagonal' | 'full' | readonly (readonly number[])[];
  /** Transformation per parameter; `phi = T(beta + b)` (default `'none'` for all). */
  paramTransform?: readonly ParameterTransform[];
}

/** Options for {@link nlmefit}. */
export interface NlmefitOptions extends MixedEffectsOptions {
  /**
   * Approximation of the likelihood: `'LME'` (default) and `'RELME'` alternate between penalized
   * nonlinear least squares and a linear mixed model (maximum and restricted likelihood),
   * `'FO'` linearizes at zero random effects, `'FOCE'` at their conditional estimates.
   */
  approximationType?: 'LME' | 'RELME' | 'FO' | 'FOCE';
  /**
   * Design matrix of the fixed effects, one row per parameter and one column per fixed effect,
   * or one such matrix per group in the order of the first occurrence (default identity).
   */
  feDesign?: readonly (readonly number[])[] | readonly (readonly (readonly number[])[])[];
  /** Largest number of iterations of the alternation (default `200`). */
  maxIter?: number;
  /** Relative change at which the iteration stops (default `1e-8`). */
  tol?: number;
}

/** Statistics of a mixed-effects fit. */
export interface MixedEffectsStatistics {
  /** Degrees of freedom of the error. */
  dfe: number;
  /** Maximized (approximate) log-likelihood. */
  logl: number;
  /** Error variance. */
  mse: number;
  /** Root mean square of the individual residuals `ires` with `dfe` degrees of freedom. */
  rmse: number;
  /** Standard deviation of the error. */
  errorparam: number;
  /** Akaike information criterion. */
  aic: number;
  /** Bayesian information criterion with the number of groups as sample size. */
  bic: number;
  /** Covariance matrix of the fixed effects. */
  covb: number[][];
  /** Standard errors of the fixed effects. */
  sebeta: number[];
  /** Individual residuals, at the estimated random effects. */
  ires: number[];
  /** Population residuals, at zero random effects. */
  pres: number[];
  /** The iteration converged. */
  converged: boolean;
  /** Number of iterations. */
  iterations: number;
}

/** Result of {@link nlmefit} and {@link nlmefitsa}. */
export interface MixedEffectsResult {
  /** Fixed effects. */
  beta: number[];
  /** Covariance matrix of the random effects. */
  PSI: number[][];
  /** Statistics of the fit. */
  stats: MixedEffectsStatistics;
  /** Random effects: one row per effect, one column per group. */
  B: number[][];
  /** Labels of the groups, in the order of the columns of `B`. */
  groups: (string | number)[];
}

interface GroupData {
  /** Positions of the observations. */
  at: number[];
  y: number[];
  /** Fixed-effects design `[parameter][effect]`. */
  design: number[][];
  /** Model values for given linear predictors. */
  predict(linear: readonly number[]): number[];
}

interface Setup {
  groups: GroupData[];
  labels: (string | number)[];
  n: number;
  /** Number of parameters, fixed effects and random effects. */
  p: number;
  f: number;
  r: number;
  random: number[];
  /** Block label of each random effect. */
  blocks: number[];
  /** Pairs `[row, column]` of the free entries of the lower Cholesky factor. */
  entries: [number, number][];
}

function transformer(fnName: string, kind: ParameterTransform): (v: number) => number {
  switch (kind) {
    case 'none':
      return (v) => v;
    case 'log':
      return Math.exp;
    case 'probit':
      return (v) => normalCDF(v);
    case 'logit':
      return (v) => 1 / (1 + Math.exp(-v));
    default:
      throw new RangeError(`${fnName}: unknown transformation ${String(kind)}`);
  }
}

/** Connected components of the covariance pattern. */
function readBlocks(
  fnName: string,
  pattern: MixedEffectsOptions['covPattern'],
  r: number
): number[] {
  const own = Array.from({ length: r }, (_, i) => i);
  if (pattern === undefined || pattern === 'diagonal') return own;
  if (pattern === 'full') return own.map(() => 0);
  const m = toNumericMatrix(fnName, pattern, 'covPattern');
  if (m.length !== r || m.some((row) => row.length !== r)) {
    throw new RangeError(`${fnName}: covPattern must be a ${r} x ${r} matrix`);
  }
  const block = [...own];
  for (let pass = 0; pass < r; pass++) {
    for (let i = 0; i < r; i++) {
      for (let j = 0; j < r; j++) {
        if (m[i][j] !== 0 || m[j][i] !== 0) block[i] = block[j] = Math.min(block[i], block[j]);
      }
    }
  }
  for (let i = 0; i < r; i++) {
    for (let j = 0; j < r; j++) {
      if (block[i] === block[j] && i !== j && m[i][j] === 0) {
        throw new RangeError(`${fnName}: covPattern must be a block pattern`);
      }
    }
  }
  return block;
}

function readSetup(
  fnName: string,
  X: PredictorInput,
  y: SplineVectorInput,
  group: readonly (string | number)[],
  V: readonly (readonly number[])[] | null,
  model: unknown,
  beta0: number[],
  options: MixedEffectsOptions & Pick<NlmefitOptions, 'feDesign'>
): Setup {
  if (typeof model !== 'function') throw new TypeError(`${fnName}: the model must be a function`);
  const { rows } = readPredictors(fnName, X, 'X');
  const ys = finiteVector(fnName, y, 'y');
  const n = ys.length;
  if (rows.length !== n || !Array.isArray(group) || group.length !== n) {
    throw new RangeError(`${fnName}: X, y and group must have the same number of rows`);
  }
  const labels = [...new Set(group)];
  if (labels.length < 2) throw new RangeError(`${fnName}: need at least 2 groups`);
  const covariates = V === null ? null : toNumericMatrix(fnName, V, 'V');
  if (covariates !== null && covariates.length !== labels.length) {
    throw new RangeError(`${fnName}: V must have one row per group (${labels.length})`);
  }
  const f = beta0.length;
  const design = options.feDesign;
  let designs: number[][][];
  if (design === undefined) {
    const identity = beta0.map((_, i) => beta0.map((__, j) => (i === j ? 1 : 0)));
    designs = labels.map(() => identity);
  } else {
    const nested = Array.isArray(design[0]?.[0]);
    const list = nested
      ? (design as readonly (readonly (readonly number[])[])[])
      : labels.map(() => design as readonly (readonly number[])[]);
    if (list.length !== labels.length) {
      throw new RangeError(`${fnName}: feDesign must hold one matrix per group (${labels.length})`);
    }
    designs = list.map((d) => toNumericMatrix(fnName, d, 'feDesign'));
    if (designs.some((d) => d.length !== designs[0].length || d.some((row) => row.length !== f))) {
      throw new RangeError(`${fnName}: feDesign must have one column per entry of beta0 (${f})`);
    }
  }
  const p = designs[0].length;
  const random = [...(options.reParamsSelect ?? Array.from({ length: p }, (_, i) => i))];
  if (
    random.some((i) => !Number.isInteger(i) || i < 0 || i >= p) ||
    new Set(random).size !== random.length
  ) {
    throw new RangeError(`${fnName}: reParamsSelect must hold distinct indices from 0 to ${p - 1}`);
  }
  if (random.length === 0) throw new RangeError(`${fnName}: need at least one random effect`);
  const kinds = options.paramTransform ?? new Array<ParameterTransform>(p).fill('none');
  if (kinds.length !== p) throw new RangeError(`${fnName}: paramTransform must have ${p} entries`);
  const transforms = kinds.map((k) => transformer(fnName, k));
  const call = model as (phi: number[], x: number | number[], v: number[]) => unknown;
  const groups = labels.map((label, g): GroupData => {
    const at = group.flatMap((v, i) => (v === label ? [i] : []));
    const v = covariates?.[g] ?? [];
    return {
      at,
      y: at.map((i) => ys[i]),
      design: designs[g],
      predict: (linear) => {
        const phi = linear.map((e, k) => transforms[k](e));
        return at.map((i) => numberFrom(fnName, call([...phi], rows[i], v)));
      },
    };
  });
  const r = random.length;
  const blocks = readBlocks(fnName, options.covPattern, r);
  const entries: [number, number][] = [];
  for (let i = 0; i < r; i++) {
    for (let j = 0; j <= i; j++) if (blocks[i] === blocks[j]) entries.push([i, j]);
  }
  if (n <= f + entries.length + 1) {
    throw new RangeError(`${fnName}: need more than ${f + entries.length + 1} observations`);
  }
  return { groups, labels, n, p, f, r, random, blocks, entries };
}

/** Linear predictors `A beta + B L u` of a group. */
function linearPredictor(
  s: Setup,
  g: GroupData,
  beta: readonly number[],
  lower: readonly (readonly number[])[],
  u: readonly number[]
): number[] {
  const eta = g.design.map((row) => row.reduce((acc, v, j) => acc + v * beta[j], 0));
  s.random.forEach((k, i) => {
    for (let j = 0; j <= i; j++) eta[k] += lower[i][j] * u[j];
  });
  return eta;
}

function lowerFactor(s: Setup, theta: readonly number[]): number[][] {
  const l = Array.from({ length: s.r }, () => new Array<number>(s.r).fill(0));
  s.entries.forEach(([i, j], k) => {
    l[i][j] = theta[k];
  });
  return l;
}

/** Derivatives of a group with respect to the fixed effects and to `u`. */
function groupJacobians(
  s: Setup,
  g: GroupData,
  eta: readonly number[],
  lower: readonly (readonly number[])[]
): { value: number[]; x: number[][]; b: number[][]; z: number[][] } {
  const j = centralJacobian((e) => g.predict(e), eta);
  return {
    value: g.predict(eta),
    x: j.map((row) =>
      Array.from({ length: s.f }, (_, c) => row.reduce((acc, v, k) => acc + v * g.design[k][c], 0))
    ),
    b: j.map((row) => s.random.map((k) => row[k])),
    z: j.map((row) =>
      Array.from({ length: s.r }, (_, c) =>
        s.random.reduce((acc, k, i) => acc + row[k] * lower[i][c], 0)
      )
    ),
  };
}

/** Linear mixed model of one group: response, fixed and random design. */
interface LinearGroup {
  w: number[];
  x: number[][];
  z: number[][];
}

/** Solution of `min Σ |w - X beta - Z u|² + |u|²`. */
interface LinearSolutionMixed {
  beta: number[];
  u: number[][];
  rss: number;
  /** `Σ log|I + Z'Z|` */
  logDet: number;
  /** `(X' V⁻¹ X)⁻¹ = G G'` */
  factor: number[][];
}

function solveMixed(groups: readonly LinearGroup[], f: number, r: number): LinearSolutionMixed {
  const rowsX: number[][] = [];
  const rowsW: number[] = [];
  let logDet = 0;
  const parts = groups.map(({ w, x, z }) => {
    const unit = Array.from({ length: r }, (_, i) =>
      Array.from({ length: r }, (__, j) => (i === j ? 1 : 0))
    );
    const design = [...z, ...unit];
    const project = (column: readonly number[]): { fit: number[]; rest: number[] } => {
      const rhs = [...column, ...unit.map(() => 0)];
      const { beta } = solveDesign(design, rhs, 0);
      return {
        fit: beta,
        rest: rhs.map((v, i) => v - design[i].reduce((acc, d, j) => acc + d * beta[j], 0)),
      };
    };
    const cw = project(w);
    const cx = Array.from({ length: f }, (_, c) => project(x.map((row) => row[c])));
    cw.rest.forEach((v, i) => {
      rowsW.push(v);
      rowsX.push(cx.map((c) => c.rest[i]));
    });
    logDet += logDeterminant(z, r);
    return { cw, cx };
  });
  const { beta, factor } = solveDesign(rowsX, rowsW);
  const rss = sumSquares(
    rowsW.map((v, i) => v - rowsX[i].reduce((acc, d, j) => acc + d * beta[j], 0))
  );
  const u = parts.map(({ cw, cx }) =>
    cw.fit.map((v, k) => v - cx.reduce((acc, c, j) => acc + c.fit[k] * beta[j], 0))
  );
  return { beta, u, rss, logDet, factor };
}

/** `log|I + Z'Z|` by Cholesky. */
function logDeterminant(z: readonly (readonly number[])[], r: number): number {
  const m = Array.from({ length: r }, (_, i) =>
    Array.from(
      { length: r },
      (__, j) => (i === j ? 1 : 0) + z.reduce((acc, row) => acc + row[i] * row[j], 0)
    )
  );
  let sum = 0;
  for (let i = 0; i < r; i++) {
    for (let j = 0; j <= i; j++) {
      let v = m[i][j];
      for (let k = 0; k < j; k++) v -= m[i][k] * m[j][k];
      m[i][j] = i === j ? Math.sqrt(v) : v / m[j][j];
    }
    sum += 2 * Math.log(m[i][i]);
  }
  return sum;
}

/** Penalized nonlinear least squares over the fixed effects and all `u` for a given factor. */
function penalizedFit(
  fnName: string,
  s: Setup,
  start: { beta: number[]; u: number[][] },
  lower: readonly (readonly number[])[],
  fixedBeta: boolean
): { beta: number[]; u: number[][] } {
  const cost = (beta: number[], u: number[][]): number =>
    s.groups.reduce((acc, g, i) => {
      const value = g.predict(linearPredictor(s, g, beta, lower, u[i]));
      return acc + sumSquares(value.map((v, q) => g.y[q] - v)) + sumSquares(u[i]);
    }, 0);
  let { beta, u } = start;
  let current = cost(beta, u);
  if (!Number.isFinite(current)) {
    throw new RangeError(`${fnName}: the model is not finite at the current parameters`);
  }
  for (let iter = 0; iter < 200; iter++) {
    const linear = s.groups.map((g, i): LinearGroup => {
      const { value, x, z } = groupJacobians(s, g, linearPredictor(s, g, beta, lower, u[i]), lower);
      const w = g.y.map(
        (v, q) =>
          v -
          value[q] +
          z[q].reduce((acc, d, k) => acc + d * u[i][k], 0) +
          (fixedBeta ? 0 : x[q].reduce((acc, d, k) => acc + d * beta[k], 0))
      );
      return { w, x: fixedBeta ? x.map(() => []) : x, z };
    });
    const next = solveMixed(linear, fixedBeta ? 0 : s.f, s.r);
    const target = fixedBeta ? beta : next.beta;
    let step = 1;
    let accepted = false;
    for (let half = 0; half < 40; half++) {
      const b = beta.map((v, k) => v + step * (target[k] - v));
      const e = u.map((row, i) => row.map((v, k) => v + step * (next.u[i][k] - v)));
      const value = cost(b, e);
      if (value <= current) {
        const change = Math.max(
          ...b.map((v, k) => Math.abs(v - beta[k]) / (Math.abs(v) + 1e-10)),
          ...e.flatMap((row, i) => row.map((v, k) => Math.abs(v - u[i][k])))
        );
        beta = b;
        u = e;
        accepted = change > 1e-11;
        current = value;
        break;
      }
      step /= 2;
    }
    if (!accepted) break;
  }
  return { beta, u };
}

/**
 * Maximum of a smooth function of a few variables by damped Newton steps.
 *
 * The derivatives are differences with steps of 1 % of the natural unit
 * `1 / sqrt(|f''|)` of each coordinate; `units` starts these units.
 */
function maximise(
  f: (x: number[]) => number,
  start: readonly number[],
  units: readonly number[]
): number[] {
  const d = start.length;
  let x = [...start];
  let fx = f(x);
  const unit = units.map((v) => (v > 0 && Number.isFinite(v) ? v : 1));
  let damping = 0;
  for (let iter = 0; iter < 100; iter++) {
    const h = unit.map((v) => 0.01 * v);
    const at = (...moves: [number, number][]): number => {
      const y = [...x];
      for (const [k, m] of moves) y[k] += m * h[k];
      return f(y);
    };
    const gradient = new Array<number>(d);
    const hessian = Array.from({ length: d }, () => new Array<number>(d).fill(0));
    for (let i = 0; i < d; i++) {
      const [p1, m1, p2, m2] = [at([i, 1]), at([i, -1]), at([i, 2]), at([i, -2])];
      gradient[i] = (8 * (p1 - m1) - (p2 - m2)) / 12;
      hessian[i][i] = (16 * (p1 + m1) - (p2 + m2) - 30 * fx) / 12;
      for (let j = 0; j < i; j++) {
        hessian[i][j] = hessian[j][i] =
          (at([i, 1], [j, 1]) - at([i, 1], [j, -1]) - at([i, -1], [j, 1]) + at([i, -1], [j, -1])) /
          4;
      }
    }
    if (!gradient.every(Number.isFinite)) return x;
    let moved = false;
    let small = false;
    for (let trial = 0; trial < 30 && !moved; trial++) {
      const step = ascentStep(hessian, gradient, damping);
      const y = step === null ? null : x.map((v, k) => v + step[k] * h[k]);
      const fy = y === null ? NaN : f(y);
      if (step !== null && y !== null && fy >= fx) {
        // The steps are in units of 1 % of the natural scale.
        small = Math.max(...step.map(Math.abs)) < 1e-7;
        x = y;
        fx = fy;
        damping = damping < 1e-6 ? 0 : damping / 10;
        moved = true;
      } else {
        damping = Math.max(1e-6, damping * 10);
      }
    }
    if (!moved || small) return x;
    for (let i = 0; i < d; i++) {
      const natural = h[i] / Math.sqrt(Math.abs(hessian[i][i]));
      if (Number.isFinite(natural)) {
        unit[i] = Math.min(4 * unit[i], Math.max(unit[i] / 4, natural));
      }
    }
  }
  return x;
}

/** Solve `(damping - H) step = g`, or `null` when the matrix is not positive definite. */
function ascentStep(
  hessian: readonly (readonly number[])[],
  gradient: readonly number[],
  damping: number
): number[] | null {
  const l: number[][] = [];
  for (let i = 0; i < gradient.length; i++) {
    l.push([]);
    for (let j = 0; j <= i; j++) {
      let v = (i === j ? damping : 0) - hessian[i][j];
      for (let k = 0; k < j; k++) v -= l[i][k] * l[j][k];
      if (i === j) {
        if (!(v > 0)) return null;
        l[i].push(Math.sqrt(v));
      } else {
        l[i].push(v / l[j][j]);
      }
    }
  }
  const x = forward(l, gradient);
  for (let i = x.length - 1; i >= 0; i--) {
    for (let k = i + 1; k < x.length; k++) x[i] -= l[k][i] * x[k];
    x[i] /= l[i][i];
  }
  return x;
}

/** Log-likelihood with the error variance profiled out. */
function profiled(n: number, rss: number, logDet: number, extra = 0): number {
  return -0.5 * (n * (Math.log((2 * Math.PI * rss) / n) + 1) + logDet + extra);
}

/** Positive scales on the diagonal: the likelihood depends only on `L L'`. */
function positiveDiagonal(lower: number[][]): number[][] {
  return lower.map((row) => row.map((v, j) => (lower[j][j] < 0 ? -v : v)));
}

/** Start of the relative factor: each effect changes the predictions by about one error deviation. */
function startTheta(s: Setup, jacobians: readonly (readonly (readonly number[])[])[]): number[] {
  return s.entries.map(([i, j]) => {
    if (i !== j) return 0;
    const total = jacobians.reduce((acc, b) => acc + sumSquares(b.map((row) => row[i])), 0);
    return Math.sqrt(s.n / (total > 0 ? total : 1));
  });
}

function finish(
  s: Setup,
  beta: number[],
  lower: number[][],
  u: readonly (readonly number[])[],
  sigma2: number,
  logl: number,
  factor: readonly (readonly number[])[],
  converged: boolean,
  iterations: number
): MixedEffectsResult {
  const q = s.f + s.entries.length + 1;
  const dfe = s.n - q;
  const ires = new Array<number>(s.n).fill(NaN);
  const pres = new Array<number>(s.n).fill(NaN);
  s.groups.forEach((g, i) => {
    const own = g.predict(linearPredictor(s, g, beta, lower, u[i]));
    const mean = g.predict(linearPredictor(s, g, beta, lower, new Array<number>(s.r).fill(0)));
    g.at.forEach((at, k) => {
      ires[at] = g.y[k] - own[k];
      pres[at] = g.y[k] - mean[k];
    });
  });
  const covb = factorGram(factor, sigma2);
  return {
    beta,
    PSI: factorGram(lower, sigma2),
    B: s.random.map((_, i) => u.map((row) => row.reduce((acc, v, j) => acc + lower[i][j] * v, 0))),
    groups: s.labels,
    stats: {
      dfe,
      logl,
      mse: sigma2,
      rmse: Math.sqrt(sumSquares(ires) / dfe),
      errorparam: Math.sqrt(sigma2),
      aic: -2 * logl + 2 * q,
      bic: -2 * logl + Math.log(s.groups.length) * q,
      covb,
      sebeta: covb.map((row, k) => Math.sqrt(row[k])),
      ires,
      pres,
      converged,
      iterations,
    },
  };
}

/** Linear mixed model at the current estimates. */
function linearise(
  s: Setup,
  beta: readonly number[],
  lower: readonly (readonly number[])[],
  u: readonly (readonly number[])[]
): { w: number[]; x: number[][]; b: number[][] }[] {
  return s.groups.map((g, i) => {
    const eta = linearPredictor(s, g, beta, lower, u[i]);
    const { value, x, b, z } = groupJacobians(s, g, eta, lower);
    return {
      w: g.y.map(
        (v, q) =>
          v -
          value[q] +
          x[q].reduce((acc, d, k) => acc + d * beta[k], 0) +
          z[q].reduce((acc, d, k) => acc + d * u[i][k], 0)
      ),
      x,
      b,
    };
  });
}

const timesLower = (
  b: readonly (readonly number[])[],
  lower: readonly (readonly number[])[]
): number[][] =>
  b.map((row) => lower.map((_, c) => row.reduce((acc, v, i) => acc + v * lower[i][c], 0)));

/**
 * Nonlinear mixed-effects regression (MATLAB `nlmefit`).
 *
 * `y = f(phi, x, v) + e` with `phi = T(A beta + b)` for each group, normal
 * random effects `b ~ N(0, PSI)` and errors `e ~ N(0, s²)`.
 *
 * Reference for the default method: M. J. Lindstrom, D. M. Bates, Biometrics
 * 46 (1990) 673-687.
 *
 * @param X - Predictors: a vector, or one row per observation
 * @param y - Responses
 * @param group - Group label of each observation
 * @param V - Group predictors, one row per group in the order of the first occurrence, or `null`
 * @param model - `(phi, x, v) => y`
 * @param beta0 - Initial fixed effects
 * @param options - `reParamsSelect`, `covPattern`, `paramTransform`, `approximationType`,
 *   `feDesign`, `maxIter`, `tol`
 * @returns Fixed effects, covariance of the random effects, statistics and random effects
 *
 * @example
 * const fit = nlmefit(time, conc, subject, null,
 *   (phi, t) => phi[0] * Math.exp(-phi[1] * t), [2, 1], { reParamsSelect: [0] });
 * fit.beta;
 * fit.stats.logl;
 */
export function nlmefit(
  X: SplineVectorInput,
  y: SplineVectorInput,
  group: readonly (string | number)[],
  V: readonly (readonly number[])[] | null,
  model: MixedEffectsModel<number>,
  beta0: SplineVectorInput,
  options?: NlmefitOptions
): MixedEffectsResult;
export function nlmefit(
  X: readonly (readonly number[])[],
  y: SplineVectorInput,
  group: readonly (string | number)[],
  V: readonly (readonly number[])[] | null,
  model: MixedEffectsModel<number[]>,
  beta0: SplineVectorInput,
  options?: NlmefitOptions
): MixedEffectsResult;
export function nlmefit(
  X: PredictorInput,
  y: SplineVectorInput,
  group: readonly (string | number)[],
  V: readonly (readonly number[])[] | null,
  model: MixedEffectsModel<number> | MixedEffectsModel<number[]>,
  beta0: SplineVectorInput,
  options: NlmefitOptions = {}
): MixedEffectsResult {
  const fnName = 'nlmefit';
  const start = finiteVector(fnName, beta0, 'beta0');
  const s = readSetup(fnName, X, y, group, V, model, start, options);
  const { approximationType = 'LME', maxIter = 200, tol = 1e-8 } = options;
  if (!['LME', 'RELME', 'FO', 'FOCE'].includes(approximationType)) {
    throw new RangeError(`${fnName}: unknown approximationType ${String(approximationType)}`);
  }
  const zero = (): number[][] => s.groups.map(() => new Array<number>(s.r).fill(0));
  const nothing = lowerFactor(
    s,
    s.entries.map(() => 0)
  );
  // Fixed effects alone, as the starting point.
  let { beta } = penalizedFit(fnName, s, { beta: start, u: zero() }, nothing, false);
  const first = linearise(s, beta, nothing, zero());
  const thetaUnits = startTheta(
    s,
    first.map((g) => g.b)
  );
  let theta = [...thetaUnits];
  // An off-diagonal entry has the unit of its row.
  const unitOf = s.entries.map(
    ([i]) => thetaUnits[s.entries.findIndex(([a, b]) => a === i && b === i)]
  );
  let u = zero();
  const restricted = approximationType === 'RELME';

  const alternate = (
    limit: number,
    tolerance: number
  ): { converged: boolean; iterations: number } => {
    for (let iter = 1; iter <= limit; iter++) {
      const lower = lowerFactor(s, theta);
      const penalized = penalizedFit(fnName, s, { beta, u }, lower, false);
      const linear = linearise(s, penalized.beta, lower, penalized.u);
      const logLikelihood = (t: number[]): number => {
        const l = lowerFactor(s, t);
        const fit = solveMixed(
          linear.map(({ w, x, b }) => ({ w, x, z: timesLower(b, l) })),
          s.f,
          s.r
        );
        if (!restricted) return profiled(s.n, fit.rss, fit.logDet);
        // The factor of (X'V⁻¹X)⁻¹ gives the determinant of the restricted likelihood.
        return profiled(s.n - s.f, fit.rss, fit.logDet, -logGram(fit.factor));
      };
      const next = maximise(logLikelihood, theta, unitOf);
      const l = positiveDiagonal(lowerFactor(s, next));
      const nextTheta = s.entries.map(([i, j]) => l[i][j]);
      const fit = solveMixed(
        linear.map(({ w, x, b }) => ({ w, x, z: timesLower(b, l) })),
        s.f,
        s.r
      );
      const size = Math.max(...nextTheta.map(Math.abs));
      const change = Math.max(
        ...nextTheta.map((v, k) => Math.abs(v - theta[k]) / size),
        ...fit.beta.map((v, k) => Math.abs(v - beta[k]) / (Math.abs(v) + 1e-10))
      );
      beta = fit.beta;
      u = fit.u;
      theta = nextTheta;
      if (change <= tolerance) return { converged: true, iterations: iter };
    }
    return { converged: false, iterations: limit };
  };

  if (approximationType === 'LME' || approximationType === 'RELME') {
    const { converged, iterations } = alternate(maxIter, tol);
    const lower = lowerFactor(s, theta);
    const linear = linearise(s, beta, lower, u);
    const fit = solveMixed(
      linear.map(({ w, x, b }) => ({ w, x, z: timesLower(b, lower) })),
      s.f,
      s.r
    );
    const dof = restricted ? s.n - s.f : s.n;
    const logl = restricted
      ? profiled(dof, fit.rss, fit.logDet, -logGram(fit.factor))
      : profiled(dof, fit.rss, fit.logDet);
    return finish(s, beta, lower, fit.u, fit.rss / dof, logl, fit.factor, converged, iterations);
  }

  // FO and FOCE: direct maximization over the fixed effects and the factor.
  alternate(3, 1e-2);
  const conditional = approximationType === 'FOCE';
  let modes = conditional ? u : zero();
  const lowerStart = lowerFactor(s, theta);
  const startFit = solveMixed(
    linearise(s, beta, lowerStart, u).map(({ w, x, b }) => ({
      w,
      x,
      z: timesLower(b, lowerStart),
    })),
    s.f,
    s.r
  );
  const betaUnits = startFit.factor.map((row) => Math.sqrt((sumSquares(row) * startFit.rss) / s.n));
  const parts = (
    q: readonly number[]
  ): { b: number[]; lower: number[][]; rss: number; logDet: number; e: number[][] } => {
    const b = q.slice(0, s.f);
    const lower = lowerFactor(s, q.slice(s.f));
    if (!conditional) {
      let rss = 0;
      let logDet = 0;
      s.groups.forEach((g) => {
        const eta = linearPredictor(s, g, b, lower, new Array<number>(s.r).fill(0));
        const { value, z } = groupJacobians(s, g, eta, lower);
        const w = g.y.map((v, i) => v - value[i]);
        const fit = solveMixed([{ w, x: w.map(() => []), z }], 0, s.r);
        rss += fit.rss;
        logDet += fit.logDet;
      });
      return { b, lower, rss, logDet, e: zero() };
    }
    const { u: e } = penalizedFit(fnName, s, { beta: b, u: modes }, lower, true);
    let rss = 0;
    let logDet = 0;
    s.groups.forEach((g, i) => {
      const { value, z } = groupJacobians(s, g, linearPredictor(s, g, b, lower, e[i]), lower);
      rss += sumSquares(g.y.map((v, k) => v - value[k])) + sumSquares(e[i]);
      logDet += logDeterminant(z, s.r);
    });
    return { b, lower, rss, logDet, e };
  };
  const objective = (q: number[]): number => {
    try {
      const { rss, logDet } = parts(q);
      return profiled(s.n, rss, logDet);
    } catch (error) {
      if (error instanceof RangeError) return -Infinity;
      throw error;
    }
  };
  let q = [...beta, ...theta];
  let value = objective(q);
  let converged = false;
  let iterations = 0;
  while (!converged && iterations < maxIter) {
    iterations++;
    const next = maximise(objective, q, [...betaUnits, ...unitOf]);
    const improved = objective(next);
    if (!(improved > value + 1e-10 * Math.max(1, Math.abs(value)))) converged = true;
    if (improved >= value) {
      q = next;
      value = improved;
      modes = parts(q).e;
    }
  }
  const end = parts(q);
  const lower = positiveDiagonal(end.lower);
  // A change of the sign of a column of L changes the sign of its coordinate.
  let e = end.e.map((row) => row.map((v, j) => (end.lower[j][j] < 0 ? -v : v)));
  if (!conditional) e = penalizedFit(fnName, s, { beta: end.b, u: zero() }, lower, true).u;
  const at = conditional ? e : zero();
  const fit = solveMixed(
    linearise(s, end.b, lower, at).map(({ w, x, b }) => ({ w, x, z: timesLower(b, lower) })),
    s.f,
    s.r
  );
  return finish(s, end.b, lower, e, end.rss / s.n, value, fit.factor, converged, iterations);
}

/** `log|G G'|` of a square factor, by the rank-revealing solver. */
function logGram(factor: readonly (readonly number[])[]): number {
  const m = factor.map((row) => [...row]);
  let sum = 0;
  for (let k = 0; k < m.length; k++) {
    let pivot = k;
    for (let i = k + 1; i < m.length; i++) {
      if (Math.abs(m[i][k]) > Math.abs(m[pivot][k])) pivot = i;
    }
    [m[k], m[pivot]] = [m[pivot], m[k]];
    sum += 2 * Math.log(Math.abs(m[k][k]));
    for (let i = k + 1; i < m.length; i++) {
      const factorOf = m[i][k] / m[k][k];
      for (let j = k; j < m.length; j++) m[i][j] -= factorOf * m[k][j];
    }
  }
  return sum;
}

/** Options for {@link nlmefitsa}. */
export interface NlmefitsaOptions extends MixedEffectsOptions {
  /** Initial covariance matrix of the random effects (default: from a linearized fit). */
  psi0?: readonly (readonly number[])[];
  /** Initial error variance (default: from a linearized fit). */
  mse0?: number;
  /** Iterations of the sampler before the first update (default `5`). */
  nBurnIn?: number;
  /**
   * Iterations with full steps and with decreasing steps (default `[200, 300]`). More iterations
   * of the second kind reduce the Monte Carlo error.
   */
  nIterations?: readonly [number, number];
  /** Metropolis steps of each kind per iteration (default `[2, 2, 2]`). */
  nMCMCIterations?: readonly [number, number, number];
  /** Number of parallel chains per group (default `1`). */
  nChains?: number;
  /** Seed of the random numbers (default `1`); equal seeds give equal results. */
  seed?: number;
  /**
   * Method for the log-likelihood: `'is'` for importance sampling (default), `'gq'` for adaptive
   * Gauss-Hermite quadrature, `'none'` for `NaN`.
   */
  logLikMethod?: 'is' | 'gq' | 'none';
}

/** Lower Cholesky factor of a positive semidefinite matrix. */
function cholesky(fnName: string, a: readonly (readonly number[])[]): number[][] {
  const r = a.length;
  const l = a.map(() => new Array<number>(r).fill(0));
  for (let i = 0; i < r; i++) {
    for (let j = 0; j <= i; j++) {
      let v = a[i][j];
      for (let k = 0; k < j; k++) v -= l[i][k] * l[j][k];
      if (i === j) {
        if (!(v > 0)) throw new RangeError(`${fnName}: the covariance is not positive definite`);
        l[i][i] = Math.sqrt(v);
      } else {
        l[i][j] = v / l[j][j];
      }
    }
  }
  return l;
}

/** Solve `L x = b`. */
const forward = (l: readonly (readonly number[])[], b: readonly number[]): number[] => {
  const x: number[] = [];
  b.forEach((v, i) => {
    let s = v;
    for (let k = 0; k < i; k++) s -= l[i][k] * x[k];
    x.push(s / l[i][i]);
  });
  return x;
};

/**
 * Nonlinear mixed-effects regression by stochastic approximation EM
 * (MATLAB `nlmefitsa`).
 *
 * The method maximizes the exact likelihood up to a Monte Carlo error, which
 * falls with the number of iterations. It starts from the fixed-effects fit
 * that `beta0` leads to. The model and the inputs are the same
 * as in {@link nlmefit}. The result depends on `seed` only.
 *
 * Reference: B. Delyon, M. Lavielle, E. Moulines, Annals of Statistics 27
 * (1999) 94-128.
 *
 * @param X - Predictors: a vector, or one row per observation
 * @param y - Responses
 * @param group - Group label of each observation
 * @param V - Group predictors, one row per group in the order of the first occurrence, or `null`
 * @param model - `(phi, x, v) => y`
 * @param beta0 - Initial fixed effects, one per parameter
 * @param options - `reParamsSelect`, `covPattern`, `paramTransform`, `nIterations`, `seed`, ...
 * @returns Fixed effects, covariance of the random effects, statistics and random effects
 *   (conditional modes)
 *
 * @example
 * nlmefitsa(time, conc, subject, null, model, [2, 1], { nIterations: [200, 1000], seed: 7 });
 */
export function nlmefitsa(
  X: SplineVectorInput,
  y: SplineVectorInput,
  group: readonly (string | number)[],
  V: readonly (readonly number[])[] | null,
  model: MixedEffectsModel<number>,
  beta0: SplineVectorInput,
  options?: NlmefitsaOptions
): MixedEffectsResult;
export function nlmefitsa(
  X: readonly (readonly number[])[],
  y: SplineVectorInput,
  group: readonly (string | number)[],
  V: readonly (readonly number[])[] | null,
  model: MixedEffectsModel<number[]>,
  beta0: SplineVectorInput,
  options?: NlmefitsaOptions
): MixedEffectsResult;
export function nlmefitsa(
  X: PredictorInput,
  y: SplineVectorInput,
  group: readonly (string | number)[],
  V: readonly (readonly number[])[] | null,
  model: MixedEffectsModel<number> | MixedEffectsModel<number[]>,
  beta0: SplineVectorInput,
  options: NlmefitsaOptions = {}
): MixedEffectsResult {
  const fnName = 'nlmefitsa';
  let beta = finiteVector(fnName, beta0, 'beta0');
  const s = readSetup(fnName, X, y, group, V, model, beta, options);
  const {
    nBurnIn = 5,
    nIterations = [200, 300],
    nMCMCIterations = [2, 2, 2],
    nChains = 1,
    seed = 1,
    logLikMethod = 'is',
  } = options;
  for (const [name, v] of [
    ['nBurnIn', nBurnIn],
    ['nIterations', nIterations[0]],
    ['nIterations', nIterations[1]],
    ...nMCMCIterations.map((c): [string, number] => ['nMCMCIterations', c]),
  ] as [string, number][]) {
    if (!Number.isInteger(v) || v < 0) {
      throw new RangeError(`${fnName}: ${name} must hold non-negative integers`);
    }
  }
  if (!Number.isInteger(nChains) || nChains < 1) {
    throw new RangeError(`${fnName}: nChains must be a positive integer`);
  }
  if (!['is', 'gq', 'none'].includes(logLikMethod)) {
    throw new RangeError(`${fnName}: unknown logLikMethod ${String(logLikMethod)}`);
  }
  const rng = createSeededRng(seed);
  const uniform = (): number => rng.next();
  const normal = (): number => rng.normal();
  const { r, random } = s;
  const fixedOnly = beta.map((_, k) => k).filter((k) => !random.includes(k));
  const zeros = (): number[] => new Array<number>(r).fill(0);

  // Initial variances: residual variance of the fixed-effects model, effects of that size.
  const nothing = lowerFactor(
    s,
    s.entries.map(() => 0)
  );
  beta = penalizedFit(fnName, s, { beta, u: s.groups.map(zeros) }, nothing, false).beta;
  const linear = linearise(s, beta, nothing, s.groups.map(zeros));
  const misfit = s.groups.reduce(
    (acc, g) =>
      acc +
      sumSquares(
        g.predict(linearPredictor(s, g, beta, nothing, zeros())).map((v, i) => v - g.y[i])
      ),
    0
  );
  let sigma2 = options.mse0 ?? misfit / s.n;
  if (!(sigma2 > 0)) throw new RangeError(`${fnName}: the initial error variance must be positive`);
  const start = startTheta(
    s,
    linear.map((g) => g.b)
  );
  let psi = random.map(() => zeros());
  if (options.psi0 !== undefined) {
    psi = toNumericMatrix(fnName, options.psi0, 'psi0');
    if (psi.length !== r || psi.some((row) => row.length !== r)) {
      throw new RangeError(`${fnName}: psi0 must be a ${r} x ${r} matrix`);
    }
  } else {
    s.entries.forEach(([i, j], k) => {
      if (i === j) psi[i][i] = start[k] ** 2 * sigma2;
    });
  }
  let lower = cholesky(fnName, psi);

  // State of the chains: linear predictor of the parameters with random effects.
  interface Chain {
    g: GroupData;
    eta: number[];
    rest: number;
  }
  const full = (eta: readonly number[]): number[] => {
    const out = [...beta];
    random.forEach((k, i) => {
      out[k] = eta[i];
    });
    return out;
  };
  const misfitOf = (g: GroupData, eta: readonly number[]): number => {
    const v = sumSquares(g.predict(full(eta)).map((e, i) => e - g.y[i]));
    return Number.isNaN(v) ? Infinity : v;
  };
  const mean = (): number[] => random.map((k) => beta[k]);
  const chains: Chain[] = s.groups.flatMap((g) =>
    Array.from({ length: nChains }, () => ({ g, eta: mean(), rest: misfitOf(g, mean()) }))
  );
  const prior = (eta: readonly number[]): number => {
    const m = mean();
    return sumSquares(
      forward(
        lower,
        eta.map((v, i) => v - m[i])
      )
    );
  };
  const scales = psi.map((row, i) => Math.sqrt(row[i]));
  let jointScale = 1;
  const sweep = (): void => {
    const accepted = scales.map(() => 0);
    let joint = 0;
    const m = mean();
    for (const chain of chains) {
      const attempt = (eta: number[], ratioPrior: number): boolean => {
        const rest = misfitOf(chain.g, eta);
        const log = (chain.rest - rest) / (2 * sigma2) + ratioPrior;
        if (!(Math.log(uniform()) < log)) return false;
        chain.eta = eta;
        chain.rest = rest;
        return true;
      };
      for (let k = 0; k < nMCMCIterations[0]; k++) {
        const z = scales.map(normal);
        attempt(
          m.map((v, i) => v + lower[i].reduce((acc, e, j) => acc + e * z[j], 0)),
          0
        );
      }
      for (let k = 0; k < nMCMCIterations[1]; k++) {
        for (let i = 0; i < r; i++) {
          const eta = [...chain.eta];
          eta[i] += scales[i] * normal();
          if (attempt(eta, (prior(chain.eta) - prior(eta)) / 2)) accepted[i]++;
        }
      }
      for (let k = 0; k < nMCMCIterations[2]; k++) {
        const eta = chain.eta.map((v, i) => v + jointScale * scales[i] * normal());
        if (attempt(eta, (prior(chain.eta) - prior(eta)) / 2)) joint++;
      }
    }
    // Aim at an acceptance rate of 40 % for the random walks.
    if (nMCMCIterations[1] > 0) {
      const count = chains.length * nMCMCIterations[1];
      for (let i = 0; i < r; i++) scales[i] *= 1 + 0.4 * (accepted[i] / count - 0.4);
    }
    if (nMCMCIterations[2] > 0) {
      jointScale *= 1 + 0.4 * (joint / (chains.length * nMCMCIterations[2]) - 0.4);
    }
  };
  for (let k = 0; k < nBurnIn; k++) sweep();

  // Sufficient statistics of the complete data and their stochastic approximation.
  let s1 = zeros();
  let s2 = random.map(() => zeros());
  let s3 = 0;
  let info = fixedOnly.map(() => fixedOnly.map(() => 0));
  const m = s.groups.length;
  const total = nIterations[0] + nIterations[1];
  for (let iter = 1; iter <= total; iter++) {
    const gamma = iter <= nIterations[0] ? 1 : 1 / (iter - nIterations[0]);
    sweep();
    const mix = (old: number, now: number): number => old + gamma * (now - old);
    const share = 1 / nChains;
    s1 = s1.map((v, i) => mix(v, share * chains.reduce((acc, c) => acc + c.eta[i], 0)));
    s2 = s2.map((row, i) =>
      row.map((v, j) => mix(v, share * chains.reduce((acc, c) => acc + c.eta[i] * c.eta[j], 0)))
    );
    if (fixedOnly.length > 0) {
      // Parameters without random effects: a preconditioned step along the score.
      const jtj = fixedOnly.map(() => fixedOnly.map(() => 0));
      const jtr = fixedOnly.map(() => 0);
      for (const c of chains) {
        const at = full(c.eta);
        const jac = centralJacobian(
          (v) => {
            const eta = [...at];
            fixedOnly.forEach((k, q) => {
              eta[k] = v[q];
            });
            return c.g.predict(eta);
          },
          fixedOnly.map((k) => at[k])
        );
        const rest = c.g.predict(at).map((v, i) => c.g.y[i] - v);
        fixedOnly.forEach((_, a) => {
          jtr[a] += share * jac.reduce((acc, row, i) => acc + row[a] * rest[i], 0);
          fixedOnly.forEach((__, b) => {
            jtj[a][b] += share * jac.reduce((acc, row) => acc + row[a] * row[b], 0);
          });
        });
      }
      info = info.map((row, a) => row.map((v, b) => mix(v, jtj[a][b])));
      const { beta: step } = solveDesign(info, jtr);
      const next = [...beta];
      fixedOnly.forEach((k, q) => {
        next[k] += gamma * step[q];
      });
      if (next.every(Number.isFinite)) beta = next;
      for (const c of chains) c.rest = misfitOf(c.g, c.eta);
    }
    s3 = mix(s3, share * chains.reduce((acc, c) => acc + c.rest, 0));
    const centre = s1.map((v) => v / m);
    beta = [...beta];
    random.forEach((k, i) => {
      beta[k] = centre[i];
    });
    psi = s2.map((row, i) =>
      row.map((v, j) => (s.blocks[i] === s.blocks[j] ? v / m - centre[i] * centre[j] : 0))
    );
    // The first iterations must not collapse a variance before the chains have moved.
    if (iter <= nIterations[0] / 2) {
      psi.forEach((row, i) => {
        row[i] = Math.max(row[i], 0.95 * lower[i].reduce((acc, v) => acc + v * v, 0));
      });
      sigma2 = Math.max(s3 / s.n, 0.95 * sigma2);
    } else {
      sigma2 = s3 / s.n;
    }
    psi.forEach((row, i) => {
      row[i] = Math.max(row[i], 1e-20 * (1 + centre[i] ** 2));
    });
    lower = cholesky(fnName, psi);
  }
  if (!Number.isFinite(sigma2) || !beta.every(Number.isFinite)) {
    throw convergenceError(fnName, `${fnName}: the iteration diverged; try other initial values`);
  }

  const relative = lower.map((row) => row.map((v) => v / Math.sqrt(sigma2)));
  const { u } = penalizedFit(fnName, s, { beta, u: s.groups.map(zeros) }, relative, true);
  const lin = linearise(s, beta, relative, u).map(({ w, x, b }) => ({
    w,
    x,
    z: timesLower(b, relative),
  }));
  const { factor } = solveMixed(lin, s.f, r);
  let logl = NaN;
  if (logLikMethod !== 'none') {
    const rule = rootsHermite(r <= 2 ? 24 : r === 3 ? 12 : 8);
    logl = s.groups.reduce((acc, g, i) => {
      // Proposal: normal with the mode and the curvature of the integrand in u.
      const { z } = lin[i];
      const curvature = zeros().map((_, a) =>
        zeros().map((__, b) => (a === b ? 1 : 0) + z.reduce((t, row) => t + row[a] * row[b], 0))
      );
      const c = cholesky(fnName, curvature);
      const spread = zeros().map((_, k) => {
        // Columns of C⁻ᵀ, so that spread * z has the covariance curvature⁻¹ (times sigma²).
        const unit = zeros();
        unit[k] = 1;
        return forward(c, unit);
      });
      const logSpread = -c.reduce((t, row, k) => t + Math.log(row[k]), 0);
      const integrand = (v: readonly number[]): number => {
        const e = u[i].map((mode, k) => mode + spread[k].reduce((t, d, q) => t + d * v[q], 0));
        const value = g.predict(linearPredictor(s, g, beta, relative, e));
        const cost = sumSquares(value.map((t, q) => t - g.y[q])) + sumSquares(e);
        return -cost / (2 * sigma2) + logSpread;
      };
      const root = Math.sqrt(sigma2);
      const terms: number[] = [];
      if (logLikMethod === 'gq') {
        const walk = (v: number[], weight: number): void => {
          if (v.length === r) {
            terms.push(integrand(v.map((e) => root * e)) + sumSquares(v) / 2 + weight);
            return;
          }
          rule.nodes.forEach((e, k) =>
            walk([...v, Math.SQRT2 * e], weight + Math.log(rule.weights[k] / Math.sqrt(Math.PI)))
          );
        };
        walk([], 0);
      } else {
        const count = 4000;
        for (let k = 0; k < count; k += 2) {
          const v = zeros().map(normal);
          for (const sign of [1, -1]) {
            terms.push(
              integrand(v.map((e) => sign * root * e)) + sumSquares(v) / 2 - Math.log(count)
            );
          }
        }
      }
      const top = Math.max(...terms);
      const sum = terms.reduce((t, e) => t + Math.exp(e - top), 0);
      return acc + top + Math.log(sum) - (g.y.length / 2) * Math.log(2 * Math.PI * sigma2);
    }, 0);
  }
  return finish(s, beta, relative, u, sigma2, logl, factor, true, total);
}
