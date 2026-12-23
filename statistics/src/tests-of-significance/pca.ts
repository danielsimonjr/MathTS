import { svd } from '@danielsimonjr/mathts-matrix';
import { type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import {
  smEnforceColumnSign,
  smRequireMatrix,
  smRequirePositiveInt,
  smRequireVector,
} from '../statistical-models/model-linalg.js';
import { type f64, type PCAResult } from './shared.js';

/** Options for {@link pca} and {@link principalComponentAnalysis}. */
export interface PcaOptions {
  /** Number of principal components to retain. */
  numComponents?: number;
  /** MATLAB-style alias for {@link numComponents}. */
  NumComponents?: number;
  /** Center variables by their (weighted) mean before SVD (default `true`). */
  centered?: boolean;
  /** MATLAB-style alias for {@link centered}. */
  Centered?: boolean;
  /** Positive observation weights (length `n`). */
  weights?: readonly number[];
  /** MATLAB-style alias for {@link weights}. */
  Weights?: readonly number[];
  /**
   * Variable weights: `'variance'` (reciprocal sample variance, correlation-matrix PCA)
   * or a positive vector of length `p`.
   */
  variableWeights?: 'variance' | readonly number[];
  /** MATLAB-style alias for {@link variableWeights}. */
  VariableWeights?: 'variance' | readonly number[];
  /**
   * Economy-size output: retain at most `min(n - 1, p)` components when centered
   * (`min(n, p)` when uncentered). Default `true` for {@link pca}, `false` for
   * {@link principalComponentAnalysis}.
   */
  economy?: boolean;
  /** MATLAB-style alias for {@link economy}. */
  Economy?: boolean;
}

/** MATLAB-compatible result of {@link pca}. */
export interface PcaResult {
  /** Principal component coefficients (`p x k`, columns are principal axes). */
  coeff: f64[][];
  /** Principal component scores (`n x k`). */
  score: f64[][];
  /** Principal component variances (eigenvalues of the covariance matrix, descending). */
  latent: f64[];
  /** Hotelling's T² statistic for each observation in full component space (length `n`). */
  tsquared: f64[];
  /** Percentage of total variance explained by each component (`0..100`). */
  explained: f64[];
  /** Estimated mean of each variable (zeros when `centered: false`). */
  mu: f64[];
  /** Principal component directions as rows (`k x p`, transpose of `coeff`). */
  components: f64[][];
  /** Alias for `score` (`n x k`). */
  scores: f64[][];
}

interface ResolvedPcaOptions {
  numComponents?: number;
  centered: boolean;
  weights?: number[];
  variableWeights?: 'variance' | number[];
  economy: boolean;
}

function resolvePcaOptions(
  fn: string,
  opts: PcaOptions | undefined,
  defaultEconomy: boolean
): ResolvedPcaOptions {
  if (opts === undefined) {
    return { centered: true, economy: defaultEconomy };
  }
  if (typeof opts !== 'object' || opts === null || Array.isArray(opts)) {
    throw new TypeError(`${fn}: options must be an object`);
  }
  const numRaw = opts.numComponents ?? opts.NumComponents;
  const numComponents =
    numRaw !== undefined ? smRequirePositiveInt(fn, 'numComponents', numRaw) : undefined;
  const centeredRaw = opts.centered ?? opts.Centered;
  if (centeredRaw !== undefined && typeof centeredRaw !== 'boolean') {
    throw new TypeError(`${fn}: centered must be a boolean`);
  }
  const centered = centeredRaw ?? true;
  const economyRaw = opts.economy ?? opts.Economy;
  if (economyRaw !== undefined && typeof economyRaw !== 'boolean') {
    throw new TypeError(`${fn}: economy must be a boolean`);
  }
  const economy = economyRaw ?? defaultEconomy;
  const weightsRaw = opts.weights ?? opts.Weights;
  const weights = weightsRaw !== undefined ? smRequireVector(fn, weightsRaw) : undefined;
  const vwRaw = opts.variableWeights ?? opts.VariableWeights;
  let variableWeights: 'variance' | number[] | undefined;
  if (vwRaw !== undefined) {
    if (vwRaw === 'variance') {
      variableWeights = 'variance';
    } else if (Array.isArray(vwRaw) || vwRaw instanceof Float64Array) {
      variableWeights = smRequireVector(fn, vwRaw);
    } else {
      throw new TypeError(`${fn}: variableWeights must be 'variance' or a numeric vector`);
    }
  }
  return { numComponents, centered, weights, variableWeights, economy };
}

function runPcaCore(
  fn: string,
  dataInput: NativeMatrixInput<f64[][]>,
  resolved: ResolvedPcaOptions,
  explainedScale: number
): PcaResult {
  const data = smRequireMatrix(fn, dataInput);
  const n = data.length;
  const p = data[0].length;
  if (resolved.centered && n < 2) {
    throw new RangeError(`${fn}: need at least 2 observations when centered`);
  }

  // Validate observation weights
  let obsWeights: number[] | undefined;
  let weightSum = n;
  if (resolved.weights !== undefined) {
    if (resolved.weights.length !== n) {
      throw new RangeError(
        `${fn}: weights length (${resolved.weights.length}) must match rows (${n})`
      );
    }
    let wSum = 0;
    for (let i = 0; i < n; i++) {
      if (!(resolved.weights[i] > 0)) {
        throw new RangeError(`${fn}: weights must be strictly positive`);
      }
      wSum += resolved.weights[i];
    }
    obsWeights = resolved.weights;
    weightSum = wSum;
  }

  // Compute (weighted) column means
  const mu = new Array<f64>(p).fill(0);
  if (resolved.centered) {
    for (let j = 0; j < p; j++) {
      let acc = 0;
      if (obsWeights) {
        for (let i = 0; i < n; i++) acc += obsWeights[i] * data[i][j];
      } else {
        for (let i = 0; i < n; i++) acc += data[i][j];
      }
      mu[j] = acc / weightSum;
    }
  }

  const centeredData: f64[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: p }, (_, j) => data[i][j] - mu[j])
  );

  // Covariance denominator: unweighted centered -> (n - 1), unweighted uncentered -> n,
  // weighted -> sum(w) (matching MATLAB pca).
  const dof = obsWeights ? weightSum : resolved.centered ? n - 1 : n;
  const rowScale = Array.from({ length: n }, (_, i) =>
    Math.sqrt((obsWeights ? obsWeights[i] : 1) / dof)
  );

  // Variable weights phi_j
  const phi = new Array<f64>(p).fill(1);
  if (resolved.variableWeights === 'variance') {
    for (let j = 0; j < p; j++) {
      let vj = 0;
      for (let i = 0; i < n; i++) {
        const s = rowScale[i] * centeredData[i][j];
        vj += s * s;
      }
      phi[j] = vj > 0 ? 1 / vj : 1;
    }
  } else if (Array.isArray(resolved.variableWeights)) {
    if (resolved.variableWeights.length !== p) {
      throw new RangeError(
        `${fn}: variableWeights length (${resolved.variableWeights.length}) must match columns (${p})`
      );
    }
    for (let j = 0; j < p; j++) {
      if (!(resolved.variableWeights[j] > 0)) {
        throw new RangeError(`${fn}: variableWeights must be strictly positive`);
      }
      phi[j] = resolved.variableWeights[j];
    }
  }
  const sqrtPhi = phi.map((v) => Math.sqrt(v));
  const invSqrtPhi = sqrtPhi.map((v) => 1 / v);

  // Build weighted matrix M (n x p) such that M^T M = diag(sqrt(phi)) S diag(sqrt(phi))
  const M: f64[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: p }, (_, j) => rowScale[i] * centeredData[i][j] * sqrtPhi[j])
  );

  // Full matrices when economy is false and n < p so we get a complete p x p orthogonal basis.
  const needFullV = !resolved.economy && n < p;
  const svdRes = svd(M, { fullMatrices: needFullV });
  const vCols = svdRes.V[0].length;
  const fullLatent = new Array<f64>(vCols).fill(0);
  for (let k = 0; k < svdRes.S.length; k++) {
    fullLatent[k] = svdRes.S[k] * svdRes.S[k];
  }

  // Transform V back to original variable coordinates and apply MATLAB column-sign convention.
  const fullCoeff: f64[][] = Array.from({ length: p }, (_, j) =>
    Array.from({ length: vCols }, (_, k) => svdRes.V[j][k] * invSqrtPhi[j])
  );
  smEnforceColumnSign(fullCoeff);

  // Full scores: score = X_c * diag(phi) * coeff
  const fullScore: f64[][] = Array.from({ length: n }, (_, i) => {
    const row = centeredData[i];
    return Array.from({ length: vCols }, (_, k) => {
      let acc = 0;
      for (let j = 0; j < p; j++) acc += row[j] * phi[j] * fullCoeff[j][k];
      return acc;
    });
  });

  // Hotelling's T² computed in the full positive-eigenvalue subspace (matching MATLAB).
  const maxLatent = fullLatent[0] ?? 0;
  const rankTol = Math.max(n, p) * 2.220446049250313e-16 * maxLatent;
  const tsquared = new Array<f64>(n).fill(0);
  if (maxLatent > 0) {
    for (let i = 0; i < n; i++) {
      let t2 = 0;
      for (let k = 0; k < fullLatent.length; k++) {
        if (fullLatent[k] > rankTol) {
          const s = fullScore[i][k];
          t2 += (s * s) / fullLatent[k];
        }
      }
      tsquared[i] = t2;
    }
  }

  // Determine number of components to return
  const maxEco = resolved.centered ? Math.min(n - 1, p) : Math.min(n, p);
  const avail = resolved.economy ? Math.min(maxEco, vCols) : Math.min(p, vCols);
  const nComp =
    resolved.numComponents !== undefined ? Math.min(resolved.numComponents, avail) : avail;

  let totalVar = 0;
  for (let k = 0; k < fullLatent.length; k++) totalVar += fullLatent[k];

  const coeff: f64[][] = Array.from({ length: p }, (_, j) => fullCoeff[j].slice(0, nComp));
  const components: f64[][] = Array.from({ length: nComp }, (_, k) =>
    Array.from({ length: p }, (_, j) => coeff[j][k])
  );
  const score: f64[][] = Array.from({ length: n }, (_, i) => fullScore[i].slice(0, nComp));
  const latent = fullLatent.slice(0, nComp);
  const explained = latent.map((ev) => (totalVar > 0 ? (explainedScale * ev) / totalVar : 0));

  return {
    coeff,
    score,
    latent,
    tsquared,
    explained,
    mu,
    components,
    scores: score,
  };
}

/**
 * Principal Component Analysis (PCA) via Singular Value Decomposition.
 *
 * Reduces dimensionality of `dataInput` (`n x p`, rows = observations, columns = variables)
 * using SVD of the centered (and optionally weighted) data matrix. Preserves backward
 * compatibility with `(data, k)` while exposing `latent`, `tsquared`, `mu`, `coeff`, and
 * centering / observation-weight / variable-weight options.
 *
 * @param dataInput - 2D array or matrix (`n x p`)
 * @param kOrOptions - Number of principal components to retain, or a {@link PcaOptions} object
 * @returns PCA result with `components`, `coeff`, `explained` (fractions in `[0, 1]`),
 *   `scores`, `latent`, `tsquared`, and `mu`
 *
 * @example
 * const result = principalComponentAnalysis([[1, 2], [3, 4], [5, 6]], 1);
 * result.components  // [[0.707..., 0.707...]]
 * result.explained   // [1.0]
 */
export function principalComponentAnalysis(
  dataInput: NativeMatrixInput<f64[][]>,
  kOrOptions?: number | PcaOptions
): PCAResult {
  let opts: PcaOptions | undefined;
  if (typeof kOrOptions === 'number') {
    opts = { numComponents: kOrOptions };
  } else {
    opts = kOrOptions;
  }
  const resolved = resolvePcaOptions('principalComponentAnalysis', opts, false);
  const res = runPcaCore('principalComponentAnalysis', dataInput, resolved, 1);
  return {
    components: res.components,
    coeff: res.coeff,
    explained: res.explained,
    scores: res.scores,
    latent: res.latent,
    tsquared: res.tsquared,
    mu: res.mu,
  };
}

/**
 * MATLAB-compatible Principal Component Analysis via Singular Value Decomposition.
 *
 * Computes principal component loadings (`coeff`, `p x k`), projected scores (`score`, `n x k`),
 * covariance eigenvalues (`latent`), Hotelling's T² (`tsquared`), percentage of variance
 * explained (`explained`, summing to 100), and variable means (`mu`). Supports `centered`,
 * `weights`, `variableWeights` (`'variance'` or positive vector), `numComponents`, and
 * `economy` (plus MATLAB PascalCase option aliases).
 *
 * @param dataInput - 2D array or matrix (`n x p`)
 * @param options - Optional {@link PcaOptions}
 * @returns The {@link PcaResult}
 *
 * @example
 * const res = pca([[1, 2], [3, 4], [5, 7], [7, 8]]);
 * res.explained // percentages summing to 100
 */
export function pca(dataInput: NativeMatrixInput<f64[][]>, options?: PcaOptions): PcaResult {
  const resolved = resolvePcaOptions('pca', options, true);
  return runPcaCore('pca', dataInput, resolved, 100);
}
