/**
 * Multivariate decomposition and dimensionality-reduction methods (Group D):
 * `cmdscale`, `mdscale`, `pcacov`, `pcares`, `ppca`, `rotatefactors`,
 * `factoran`, `nnmf`, and `plsregress`.
 *
 * All symmetric eigendecompositions and SVDs route through `@danielsimonjr/mathts-matrix`
 * / cyclic Jacobi (`model-linalg.ts`) with MATLAB-compatible sign conventions.
 *
 * @packageDocumentation
 */
import { type NativeMatrixInput } from '@danielsimonjr/mathts-geometry/internal';
import { type ScientificVector } from '@danielsimonjr/mathts-matrix/internal';
import { chiSquaredSF } from '../distribution-functions/cdf-quantile.js';
import { pca } from '../tests-of-significance/pca.js';
import {
  smBfgs,
  smColMeans,
  smDot,
  smEnforceColumnSign,
  smInvertMatrix,
  smLstsq,
  smMatMul,
  smMatVec,
  smMulberry32,
  smNnls,
  smNorm2,
  smRequireMatrix,
  smRequirePositiveInt,
  smRequireVector,
  smSymEig,
  smThinSvd,
  smTranspose,
} from './model-linalg.js';

/** Result of classical multidimensional scaling ({@link cmdscale}). */
export interface CmdScaleResult {
  /** Configuration coordinates (`n x q`). */
  Y: number[][];
  /** Eigenvalues of the doubly centered Gram matrix, sorted descending (length `n`). */
  eigenvalues: number[];
  /** Relative reconstruction error `max(|e_neg|) / e_1` (0 when Euclidean). */
  maxRelativeError: number;
}

/** Stress criterion for {@link mdscale}. */
export type MdScaleCriterion = 'stress' | 'sstress' | 'metricstress' | 'metricsstress' | 'sammon';

/** Options for nonclassical multidimensional scaling ({@link mdscale}). */
export interface MdScaleOptions {
  /** Goodness-of-fit criterion (default `'stress'`, Kruskal's normalized stress-1). */
  criterion?: MdScaleCriterion;
  /** Initial configuration: `'cmdscale'` (default), `'random'`, or an `n x p` matrix. */
  start?: 'cmdscale' | 'random' | readonly (readonly number[])[];
  /** Maximum iterations (default `200`). */
  maxIter?: number;
  /** Relative stress convergence tolerance (default `1e-6`). */
  tol?: number;
  /** PRNG seed for `'random'` initialization (default `42`). */
  seed?: number;
}

/** Result of {@link mdscale}. */
export interface MdScaleResult {
  /** Fitted configuration coordinates (`n x p`). */
  Y: number[][];
  /** Final minimized stress value. */
  stress: number;
  /** Symmetric disparity matrix (`n x n`). */
  disparities: number[][];
  /** Number of iterations executed. */
  iterations: number;
  /** Whether convergence tolerance was reached. */
  converged: boolean;
}

/** Result of covariance-based PCA ({@link pcacov}). */
export interface PcaCovResult {
  /** Principal component coefficients (`p x p`, columns are eigenvectors). */
  coeff: number[][];
  /** Eigenvalues sorted descending (length `p`). */
  latent: number[];
  /** Percentage of total variance explained (`0..100`, length `p`). */
  explained: number[];
}

/** Result of PCA residuals ({@link pcares}). */
export interface PcaResResult {
  /** Residuals `X - reconstructed` (`n x p`). */
  residuals: number[][];
  /** Low-rank PCA reconstruction (`n x p`). */
  reconstructed: number[][];
}

/** Options for probabilistic PCA ({@link ppca}). */
export interface PpcaOptions {
  /** Maximum EM iterations when missing values are present (default `200`). */
  maxIter?: number;
  /** Relative log-likelihood convergence tolerance for EM (default `1e-7`). */
  tol?: number;
  /** Set to `'em'` to allow `NaN` missing values and fit via EM (default `'error'`). */
  missing?: 'error' | 'em';
}

/** Result of probabilistic PCA ({@link ppca}). */
export interface PpcaResult {
  /** Orthonormal principal axes (`p x k`). */
  coeff: number[][];
  /** Projected observation scores (`n x k`). */
  score: number[][];
  /** Principal component variances (length `k`). */
  pcvar: number[];
  /** Estimated variable means (length `p`). */
  mu: number[];
  /** Estimated isotropic residual variance `sigma^2`. */
  v: number;
  /** PPCA factor loading matrix `W` (`p x k`). */
  W: number[][];
  /** Posterior mean latent coordinates `E[z | x]` (`n x k`). */
  latentScores: number[][];
  /** Log-likelihood at the MLE. */
  logLikelihood: number;
  /** Number of iterations (`1` for closed-form complete data, EM iterations otherwise). */
  iterations: number;
  /** Reconstructed (and imputed if missing data existed) matrix (`n x p`). */
  reconstructed: number[][];
}

/** Supported factor rotation methods for {@link rotatefactors}. */
export type RotateFactorsMethod =
  'varimax' | 'quartimax' | 'equamax' | 'parsimax' | 'orthomax' | 'promax' | 'procrustes';

/** Options for {@link rotatefactors}. */
export interface RotateFactorsOptions {
  /** Rotation method (default `'varimax'`). */
  method?: RotateFactorsMethod;
  /** Apply Kaiser row normalization before rotation (default `true`). */
  normalize?: boolean;
  /** Orthomax weight `gamma` (default `1` = varimax). */
  coeff?: number;
  /** Promax target exponent `kappa >= 1` (default `4`). */
  power?: number;
  /** Target loading matrix (`p x m`) required when `method: 'procrustes'`. */
  target?: readonly (readonly number[])[];
  /** Procrustes rotation type: `'orthogonal'` (default) or `'oblique'`. */
  type?: 'orthogonal' | 'oblique';
  /** Maximum rotation sweeps (default `250`). */
  maxIter?: number;
  /** Convergence tolerance (default `1e-10`). */
  tol?: number;
}

/** Result of {@link rotatefactors}. */
export interface RotateFactorsResult {
  /** Rotated loadings matrix `B = A T` (`p x m`). */
  B: number[][];
  /** Rotation matrix `T` (`m x m`). */
  T: number[][];
  /** Factor correlation matrix `(T^T T)^{-1}` (identity for orthogonal rotations). */
  phi: number[][];
}

/** Options for maximum-likelihood factor analysis ({@link factoran}). */
export interface FactoranOptions {
  /** Rotation method (default `'varimax'`; `'none'` skips rotation). */
  rotate?: RotateFactorsMethod | 'none';
  /** Whether input `X` is raw observations (`'data'`, default) or a covariance/correlation matrix (`'covariance'`). */
  xtype?: 'data' | 'covariance';
  /** Number of observations `n` (required when `xtype: 'covariance'` for the chi-square test). */
  nobs?: number;
  /** Factor score method: `'wls'` (Bartlett, default) or `'regression'` (Thomson). */
  scores?: 'wls' | 'regression';
  /** Minimum uniqueness floor to prevent Heywood cases (default `0.005`). */
  delta?: number;
  /** Maximum BFGS iterations (default `300`). */
  maxIter?: number;
}

/** Goodness-of-fit statistics for {@link factoran}. */
export interface FactoranStats {
  /** Maximized log-likelihood discrepancy value `F`. */
  loglike: number;
  /** Degrees of freedom `0.5 * ((p - m)^2 - (p + m))`. */
  dfe: number;
  /** Bartlett-corrected chi-square statistic (undefined if `dfe <= 0` or `nobs` unknown). */
  chisq?: number;
  /** Upper-tail p-value of the chi-square goodness-of-fit test. */
  p?: number;
}

/** Result of maximum-likelihood factor analysis ({@link factoran}). */
export interface FactoranResult {
  /** Factor loadings matrix (`p x m`). */
  loadings: number[][];
  /** Specific variances / uniquenesses (length `p`). */
  psi: number[];
  /** Applied rotation matrix (`m x m`). */
  T: number[][];
  /** Goodness-of-fit test statistics. */
  stats: FactoranStats;
  /** Estimated factor scores (`n x m`, present when `xtype === 'data'`). */
  scores?: number[][];
}

/** Options for non-negative matrix factorization ({@link nnmf}). */
export interface NnmfOptions {
  /** Algorithm: `'als'` (alternating NNLS, default) or `'mult'` (Lee–Seung multiplicative updates). */
  algorithm?: 'als' | 'mult';
  /** Number of random restarts; best residual is returned (default `1`). */
  replicates?: number;
  /** Maximum iterations per replicate (default `100` for `'als'`, `500` for `'mult'`). */
  maxIter?: number;
  /** Relative residual convergence tolerance (default `1e-5`). */
  tol?: number;
  /** Optional initial `W` (`m x k`, non-negative). */
  w0?: readonly (readonly number[])[];
  /** Optional initial `H` (`k x n`, non-negative). */
  h0?: readonly (readonly number[])[];
  /** Deterministic PRNG seed for initialization (default `42`). */
  seed?: number;
}

/** Result of non-negative matrix factorization ({@link nnmf}). */
export interface NnmfResult {
  /** Non-negative left factor `W` (`m x k`). */
  W: number[][];
  /** Non-negative right factor `H` (`k x n`, unit-norm rows). */
  H: number[][];
  /** Root-mean-square residual `||A - W H||_F / sqrt(m * n)`. */
  D: number;
  /** Iterations executed for the best replicate. */
  iterations: number;
}

/** Options for Partial Least Squares regression ({@link plsregress}). */
export interface PlsRegressOptions {
  /** Optional K-fold cross-validation count (`>= 2`) for `MSE`. */
  cv?: number;
  /** PRNG seed for CV folds (default `42`). */
  seed?: number;
}

/** Diagnostics returned in `stats` by {@link plsregress}. */
export interface PlsRegressStats {
  /** Predictor weights matrix `W` (`p x ncomp`). */
  W: number[][];
  /** Hotelling's T² statistic per observation (length `n`). */
  T2: number[];
  /** Centered predictor residuals `X0 - XS * XL^T` (`n x p`). */
  Xresiduals: number[][];
  /** Centered response residuals `Y0 - XS * YL^T` (`n x m`). */
  Yresiduals: number[][];
}

/** Result of Partial Least Squares regression ({@link plsregress}). */
export interface PlsRegressResult {
  /** Predictor loadings (`p x ncomp`). */
  XL: number[][];
  /** Response loadings (`m x ncomp`). */
  YL: number[][];
  /** Predictor scores (`n x ncomp`). */
  XS: number[][];
  /** Response scores (`n x ncomp`). */
  YS: number[][];
  /** Regression coefficients (`(p + 1) x m`, intercept in row 0). */
  BETA: number[][];
  /** Fraction of variance explained (`2 x ncomp`: row 0 for X, row 1 for Y). */
  PCTVAR: number[][];
  /** Mean squared error (`2 x (ncomp + 1)` for `0..ncomp` components). */
  MSE: number[][];
  /** Additional SIMPLS diagnostics. */
  stats: PlsRegressStats;
}

// =============================================================================
// Distance matrix parser shared by cmdscale and mdscale
// =============================================================================

function parseDistanceMatrix(
  fn: string,
  DInput: NativeMatrixInput<number[][]> | ScientificVector
): number[][] {
  if (Array.isArray(DInput) && DInput.length > 0 && typeof DInput[0] === 'number') {
    const vec = smRequireVector(fn, DInput);
    const L = vec.length;
    const n = Math.round((1 + Math.sqrt(1 + 8 * L)) / 2);
    if ((n * (n - 1)) / 2 !== L || n < 2) {
      throw new RangeError(
        `${fn}: condensed distance vector length (${L}) is not n*(n-1)/2 for any n >= 2`
      );
    }
    const D: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    let idx = 0;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const d = vec[idx++];
        if (d < 0) throw new RangeError(`${fn}: dissimilarities must be non-negative`);
        D[i][j] = d;
        D[j][i] = d;
      }
    }
    return D;
  }

  const D = smRequireMatrix(fn, DInput);
  const n = D.length;
  if (D[0].length !== n) {
    throw new RangeError(`${fn}: distance matrix must be square (got ${n} x ${D[0].length})`);
  }
  if (n < 2) {
    throw new RangeError(`${fn}: need at least 2 objects`);
  }
  let maxEntry = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      if (D[i][j] < 0) throw new RangeError(`${fn}: dissimilarities must be non-negative`);
      maxEntry = Math.max(maxEntry, D[i][j]);
    }
  }
  const symTol = 1e-8 * Math.max(1, maxEntry);
  for (let i = 0; i < n; i++) {
    if (Math.abs(D[i][i]) > symTol) {
      throw new RangeError(`${fn}: diagonal of dissimilarity matrix must be zero`);
    }
    for (let j = i + 1; j < n; j++) {
      if (Math.abs(D[i][j] - D[j][i]) > symTol) {
        throw new RangeError(`${fn}: dissimilarity matrix must be symmetric`);
      }
      const avg = 0.5 * (D[i][j] + D[j][i]);
      D[i][j] = avg;
      D[j][i] = avg;
    }
    D[i][i] = 0;
  }
  return D;
}

// =============================================================================
// 1. cmdscale
// =============================================================================

/**
 * Classical (Torgerson–Gower) multidimensional scaling.
 *
 * Double-centers the squared dissimilarity matrix `B = -0.5 * J * D^2 * J` and
 * extracts coordinates `Y = V_+ * Lambda_+^{1/2}` from its positive eigenvalues.
 *
 * @param DInput - Symmetric `n x n` dissimilarity matrix or condensed upper-triangular vector
 * @param p - Optional target embedding dimension (defaults to all positive eigenvalues)
 * @returns {@link CmdScaleResult} (`{ Y, eigenvalues, maxRelativeError }`)
 *
 * @example
 * const res = cmdscale([[0, 1, 2], [1, 0, 1], [2, 1, 0]], 1);
 * res.Y // 1D collinear coordinates
 */
export function cmdscale(
  DInput: NativeMatrixInput<number[][]> | ScientificVector,
  p?: number
): CmdScaleResult {
  const D = parseDistanceMatrix('cmdscale', DInput);
  const n = D.length;
  if (p !== undefined) {
    const dim = smRequirePositiveInt('cmdscale', 'p', p);
    if (dim > n) {
      throw new RangeError(`cmdscale: p (${dim}) cannot exceed number of objects (${n})`);
    }
  }

  // Double centering: B = -0.5 * J * D^2 * J
  const D2: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => D[i][j] * D[i][j])
  );
  const rowMeans = new Array<number>(n).fill(0);
  let grandMean = 0;
  for (let i = 0; i < n; i++) {
    let s = 0;
    for (let j = 0; j < n; j++) s += D2[i][j];
    rowMeans[i] = s / n;
    grandMean += s;
  }
  grandMean /= n * n;

  const B: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: n }, (_, j) => -0.5 * (D2[i][j] - rowMeans[i] - rowMeans[j] + grandMean))
  );

  const { values, vectors } = smSymEig(B);
  const maxEv = Math.max(values[0], 0);
  const posTol = Math.max(maxEv * 1e-12, 1e-15);

  let posCount = 0;
  for (let i = 0; i < n; i++) {
    if (values[i] > posTol) posCount++;
  }
  const minEv = values[n - 1];
  const maxRelativeError = maxEv > 0 && minEv < 0 ? Math.abs(minEv) / maxEv : 0;

  const outDim = p !== undefined ? p : Math.max(1, posCount);
  const Y: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: outDim }, (_, j) =>
      j < posCount ? vectors[i][j] * Math.sqrt(values[j]) : 0
    )
  );
  smEnforceColumnSign(Y);

  return { Y, eigenvalues: values, maxRelativeError };
}

// =============================================================================
// 2. mdscale (SMACOF + Kruskal PAVA isotonic regression)
// =============================================================================

function pairwiseDistances(Y: readonly (readonly number[])[]): number[][] {
  const n = Y.length;
  const p = Y[0].length;
  const dist: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      let s = 0;
      for (let d = 0; d < p; d++) {
        const diff = Y[i][d] - Y[j][d];
        s += diff * diff;
      }
      const r = Math.sqrt(s);
      dist[i][j] = r;
      dist[j][i] = r;
    }
  }
  return dist;
}

/** Pool Adjacent Violators Algorithm (PAVA) for non-decreasing isotonic regression. */
function pavaNonDecreasing(y: readonly number[]): number[] {
  const blocks: { sum: number; count: number; start: number; end: number }[] = [];
  for (let i = 0; i < y.length; i++) {
    blocks.push({ sum: y[i], count: 1, start: i, end: i });
    while (blocks.length >= 2) {
      const b2 = blocks[blocks.length - 1];
      const b1 = blocks[blocks.length - 2];
      if (b1.sum / b1.count > b2.sum / b2.count) {
        b1.sum += b2.sum;
        b1.count += b2.count;
        b1.end = b2.end;
        blocks.pop();
      } else {
        break;
      }
    }
  }
  const out = new Array<number>(y.length);
  for (const b of blocks) {
    const val = Math.max(0, b.sum / b.count);
    for (let i = b.start; i <= b.end; i++) out[i] = val;
  }
  return out;
}

function centerAndAlignMds(Y: number[][]): number[][] {
  const p = Y[0].length;
  const means = smColMeans(Y);
  const Yc = Y.map((row) => row.map((v, j) => v - means[j]));
  if (p === 1) {
    smEnforceColumnSign(Yc);
    return Yc;
  }
  const svdRes = smThinSvd(Yc);
  const aligned = smMatMul(Yc, svdRes.V);
  smEnforceColumnSign(aligned);
  return aligned;
}

/**
 * Nonclassical metric and nonmetric multidimensional scaling (`mdscale`).
 *
 * Minimizes Kruskal stress-1 (`'stress'`, default), metric stress (`'metricstress'`),
 * squared-distance stress (`'sstress'` / `'metricsstress'`), or Sammon stress
 * (`'sammon'`) via SMACOF majorization, PAVA isotonic regression, and BFGS.
 *
 * @param DInput - Symmetric `n x n` dissimilarity matrix or condensed vector
 * @param p - Target embedding dimension (`1 <= p < n`)
 * @param options - Optional {@link MdScaleOptions}
 * @returns {@link MdScaleResult}
 *
 * @example
 * const res = mdscale([[0, 1, 2], [1, 0, 1], [2, 1, 0]], 1, { criterion: 'metricstress' });
 * res.stress // ~0
 */
export function mdscale(
  DInput: NativeMatrixInput<number[][]> | ScientificVector,
  p: number,
  options: MdScaleOptions = {}
): MdScaleResult {
  const D = parseDistanceMatrix('mdscale', DInput);
  const n = D.length;
  const dim = smRequirePositiveInt('mdscale', 'p', p);
  if (dim >= n) {
    throw new RangeError(`mdscale: p (${dim}) must be strictly less than n (${n})`);
  }

  const criterion: MdScaleCriterion = options.criterion ?? 'stress';
  const validCriteria: readonly MdScaleCriterion[] = [
    'stress',
    'sstress',
    'metricstress',
    'metricsstress',
    'sammon',
  ];
  if (!validCriteria.includes(criterion)) {
    throw new TypeError(`mdscale: unknown criterion ${JSON.stringify(criterion)}`);
  }

  const maxIter = options.maxIter ?? 200;
  const tol = options.tol ?? 1e-6;

  // Initialize configuration Y
  let Y: number[][];
  if (Array.isArray(options.start)) {
    Y = smRequireMatrix('mdscale', options.start);
    if (Y.length !== n || Y[0].length !== dim) {
      throw new RangeError(`mdscale: start matrix must be ${n} x ${dim}`);
    }
  } else if (options.start === 'random') {
    const rng = smMulberry32(options.seed ?? 42);
    Y = Array.from({ length: n }, () => Array.from({ length: dim }, () => rng() - 0.5));
  } else {
    Y = cmdscale(D, dim).Y;
    // Break degeneracy if cmdscale yielded zero columns
    const rng = smMulberry32(options.seed ?? 42);
    for (let j = 0; j < dim; j++) {
      let colNorm = 0;
      for (let i = 0; i < n; i++) colNorm += Y[i][j] * Y[i][j];
      if (colNorm < 1e-14) {
        for (let i = 0; i < n; i++) Y[i][j] = (rng() - 0.5) * 1e-2;
      }
    }
  }

  // Pair list sorted by observed dissimilarity D[i][j] for PAVA
  const pairs: { i: number; j: number; d: number }[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) pairs.push({ i, j, d: D[i][j] });
  }
  pairs.sort((a, b) => a.d - b.d);

  // For sstress, metricsstress, and sammon: BFGS optimization of the exact criterion
  if (criterion === 'sammon' || criterion === 'metricsstress' || criterion === 'sstress') {
    let denom = 0;
    for (const pr of pairs) {
      if (criterion === 'sammon') denom += pr.d;
      else denom += pr.d ** 4;
    }
    denom = Math.max(denom, 1e-15);

    const computeDisparities = (distMat: number[][]): number[][] => {
      if (criterion !== 'sstress') return D.map((r) => [...r]);
      const dSqSorted = pairs.map((pr) => distMat[pr.i][pr.j] ** 2);
      const isoSq = pavaNonDecreasing(dSqSorted);
      const disp: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
      for (let k = 0; k < pairs.length; k++) {
        const val = Math.sqrt(isoSq[k]);
        disp[pairs[k].i][pairs[k].j] = val;
        disp[pairs[k].j][pairs[k].i] = val;
      }
      return disp;
    };

    const objective = (flat: number[]): number => {
      const mat: number[][] = Array.from({ length: n }, (_, i) =>
        flat.slice(i * dim, (i + 1) * dim)
      );
      const dist = pairwiseDistances(mat);
      if (criterion === 'sammon') {
        let num = 0;
        for (const pr of pairs) {
          if (pr.d > 0) {
            const diff = dist[pr.i][pr.j] - pr.d;
            num += (diff * diff) / pr.d;
          }
        }
        return num / denom;
      }
      const disp = computeDisparities(dist);
      let num = 0;
      let den = 0;
      for (const pr of pairs) {
        const d2 = dist[pr.i][pr.j] ** 2;
        const dh2 = disp[pr.i][pr.j] ** 2;
        num += (d2 - dh2) ** 2;
        den += dh2 * dh2;
      }
      return den > 0 ? Math.sqrt(num / den) : 0;
    };

    const x0 = Y.flat();
    const res = smBfgs(objective, x0, { tol, maxIter });
    const Yfinal = centerAndAlignMds(
      Array.from({ length: n }, (_, i) => res.x.slice(i * dim, (i + 1) * dim))
    );
    const distFinal = pairwiseDistances(Yfinal);
    const dispFinal = computeDisparities(distFinal);
    return {
      Y: Yfinal,
      stress: res.fval,
      disparities: dispFinal,
      iterations: res.iterations,
      converged: res.converged,
    };
  }

  // SMACOF majorization for 'metricstress' and nonmetric Kruskal 'stress'
  const isNonMetric = criterion === 'stress';
  let disp = D.map((r) => [...r]);
  let prevStress = Infinity;
  let stress = Infinity;
  let iterations = 0;
  let converged = false;

  for (let iter = 0; iter < maxIter; iter++) {
    iterations = iter + 1;
    const dist = pairwiseDistances(Y);

    if (isNonMetric) {
      // Order distances by observed dissimilarity; resolve ties by primary order (ascending dist)
      const ordered = pairs
        .map((pr) => ({ i: pr.i, j: pr.j, dObs: pr.d, dCur: dist[pr.i][pr.j] }))
        .sort((a, b) => (a.dObs !== b.dObs ? a.dObs - b.dObs : a.dCur - b.dCur));
      const iso = pavaNonDecreasing(ordered.map((o) => o.dCur));
      // Normalize disparities so sum(disp^2) == sum(dist^2)
      let sumIso2 = 0;
      let sumDist2 = 0;
      for (let k = 0; k < iso.length; k++) {
        sumIso2 += iso[k] * iso[k];
        sumDist2 += ordered[k].dCur * ordered[k].dCur;
      }
      const scale = sumIso2 > 0 ? Math.sqrt(sumDist2 / sumIso2) : 1;
      disp = Array.from({ length: n }, () => new Array<number>(n).fill(0));
      for (let k = 0; k < ordered.length; k++) {
        const v = iso[k] * scale;
        disp[ordered[k].i][ordered[k].j] = v;
        disp[ordered[k].j][ordered[k].i] = v;
      }
    }

    // Compute normalized stress-1
    let num = 0;
    let den = 0;
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const diff = dist[i][j] - disp[i][j];
        num += diff * diff;
        den += disp[i][j] * disp[i][j];
      }
    }
    stress = den > 0 ? Math.sqrt(num / den) : 0;
    if (Math.abs(prevStress - stress) <= tol * Math.max(1, stress)) {
      converged = true;
      break;
    }
    prevStress = stress;

    // Guttman transform: Y_new = (1 / n) * B(Y) * Y
    const B: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
    for (let i = 0; i < n; i++) {
      let rowSum = 0;
      for (let j = 0; j < n; j++) {
        if (i === j) continue;
        const bij = dist[i][j] > 1e-12 ? -disp[i][j] / dist[i][j] : 0;
        B[i][j] = bij;
        rowSum -= bij;
      }
      B[i][i] = rowSum;
    }
    const BY = smMatMul(B, Y);
    Y = BY.map((row) => row.map((v) => v / n));
  }

  Y = centerAndAlignMds(Y);
  return { Y, stress, disparities: disp, iterations, converged };
}

// =============================================================================
// 3. pcacov
// =============================================================================

/**
 * Principal Component Analysis directly on a symmetric covariance (or correlation)
 * matrix `V` (`p x p`), matching MATLAB `[coeff, latent, explained] = pcacov(V)`.
 *
 * @param VInput - Symmetric positive-semidefinite covariance matrix (`p x p`)
 * @returns {@link PcaCovResult} (`{ coeff, latent, explained }`)
 *
 * @example
 * pcacov([[2, 1], [1, 2]]) // latent ~= [3, 1], explained ~= [75, 25]
 */
export function pcacov(VInput: NativeMatrixInput<number[][]>): PcaCovResult {
  const V = smRequireMatrix('pcacov', VInput);
  const p = V.length;
  if (V[0].length !== p) {
    throw new RangeError(`pcacov: covariance matrix must be square (got ${p} x ${V[0].length})`);
  }
  let maxAbs = 0;
  for (let i = 0; i < p; i++) {
    for (let j = 0; j < p; j++) maxAbs = Math.max(maxAbs, Math.abs(V[i][j]));
  }
  const symTol = 1e-8 * Math.max(1, maxAbs);
  for (let i = 0; i < p; i++) {
    for (let j = i + 1; j < p; j++) {
      if (Math.abs(V[i][j] - V[j][i]) > symTol) {
        throw new RangeError('pcacov: covariance matrix must be symmetric');
      }
    }
  }

  const { values, vectors } = smSymEig(V);
  const minEv = values[p - 1];
  if (minEv < -1e-7 * Math.max(1, values[0])) {
    throw new RangeError('pcacov: covariance matrix must be positive semidefinite');
  }
  const latent = values.map((ev) => (ev < 0 ? 0 : ev));
  let total = 0;
  for (let i = 0; i < p; i++) total += latent[i];
  const explained = latent.map((ev) => (total > 0 ? (100 * ev) / total : 0));

  return { coeff: vectors, latent, explained };
}

// =============================================================================
// 4. pcares
// =============================================================================

/**
 * Residuals from a `ndim`-component Principal Component Analysis reconstruction,
 * matching MATLAB `[residuals, reconstructed] = pcares(X, ndim)`.
 *
 * @param XInput - Data matrix (`n x p`)
 * @param ndim - Number of retained principal components (`0 <= ndim <= p`)
 * @returns {@link PcaResResult} (`{ residuals, reconstructed }`)
 *
 * @example
 * pcares([[1, 2], [3, 4], [5, 6]], 1).residuals // ~all zeros
 */
export function pcares(XInput: NativeMatrixInput<number[][]>, ndim: number): PcaResResult {
  const X = smRequireMatrix('pcares', XInput);
  const n = X.length;
  const p = X[0].length;
  if (typeof ndim !== 'number') {
    throw new TypeError('pcares: ndim must be an integer');
  }
  if (!Number.isInteger(ndim) || ndim < 0 || ndim > p) {
    throw new RangeError(`pcares: ndim must be an integer in [0, ${p}]`);
  }

  const mu = smColMeans(X);
  if (ndim === 0) {
    const reconstructed = Array.from({ length: n }, () => [...mu]);
    const residuals = X.map((row) => row.map((v, j) => v - mu[j]));
    return { residuals, reconstructed };
  }

  const res = pca(X, { numComponents: ndim, economy: false });
  const k = res.coeff[0].length;
  const reconstructed: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: p }, (_, j) => {
      let acc = mu[j];
      for (let c = 0; c < k; c++) acc += res.score[i][c] * res.coeff[j][c];
      return acc;
    })
  );
  const residuals: number[][] = Array.from({ length: n }, (_, i) =>
    Array.from({ length: p }, (_, j) => X[i][j] - reconstructed[i][j])
  );
  return { residuals, reconstructed };
}

// =============================================================================
// 5. ppca (Tipping & Bishop 1999 — closed-form MLE + EM for missing values)
// =============================================================================

/**
 * Probabilistic Principal Component Analysis (Tipping & Bishop 1999).
 *
 * For complete data, computes the exact maximum-likelihood solution via eigendecomposition
 * of the sample covariance matrix. When `options.missing === 'em'`, accepts `NaN` missing
 * entries and fits the model via the EM algorithm.
 *
 * @param XInput - Data matrix (`n x p`)
 * @param k - Latent subspace dimension (`1 <= k < p`)
 * @param options - Optional {@link PpcaOptions}
 * @returns {@link PpcaResult}
 *
 * @example
 * const res = ppca([[1, 2, 3], [2, 4, 5.9], [3, 6, 9.1], [4, 8, 12]], 1);
 * res.v // small isotropic noise variance
 */
export function ppca(
  XInput: NativeMatrixInput<number[][]>,
  k: number,
  options: PpcaOptions = {}
): PpcaResult {
  const allowMissing = options.missing === 'em';
  const X = smRequireMatrix('ppca', XInput, allowMissing);
  const n = X.length;
  const p = X[0].length;
  const kDim = smRequirePositiveInt('ppca', 'k', k);
  if (n < 2) throw new RangeError('ppca: need at least 2 observations');
  if (kDim >= p) {
    throw new RangeError(`ppca: k (${kDim}) must be strictly less than number of variables (${p})`);
  }

  let hasMissing = false;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < p; j++) {
      if (Number.isNaN(X[i][j])) hasMissing = true;
    }
  }

  if (!hasMissing) {
    const mu = smColMeans(X);
    const Xc = X.map((row) => row.map((val, j) => val - mu[j]));
    // MLE covariance S = (1/n) Xc^T Xc
    const S: number[][] = Array.from({ length: p }, () => new Array<number>(p).fill(0));
    for (let a = 0; a < p; a++) {
      for (let b = a; b < p; b++) {
        let acc = 0;
        for (let i = 0; i < n; i++) acc += Xc[i][a] * Xc[i][b];
        S[a][b] = acc / n;
        S[b][a] = S[a][b];
      }
    }

    const { values, vectors } = smSymEig(S);
    const eigVals = values.map((ev) => Math.max(0, ev));
    let tailSum = 0;
    for (let j = kDim; j < p; j++) tailSum += eigVals[j];
    const v = tailSum / (p - kDim);

    const coeff: number[][] = Array.from({ length: p }, (_, r) =>
      Array.from({ length: kDim }, (_, c) => vectors[r][c])
    );
    const W: number[][] = Array.from({ length: p }, (_, r) =>
      Array.from({ length: kDim }, (_, c) => vectors[r][c] * Math.sqrt(Math.max(0, eigVals[c] - v)))
    );
    const pcvar = eigVals.slice(0, kDim);

    // M = W^T W + v I (diagonal in canonical basis: diag(eigVals[0..k-1]))
    const latentScores: number[][] = Array.from({ length: n }, (_, i) => {
      const row = Xc[i];
      return Array.from({ length: kDim }, (_, c) => {
        let wtX = 0;
        for (let r = 0; r < p; r++) wtX += W[r][c] * row[r];
        return eigVals[c] > 0 ? wtX / eigVals[c] : 0;
      });
    });

    const score = smMatMul(Xc, coeff);
    const reconstructed: number[][] = Array.from({ length: n }, (_, i) =>
      Array.from({ length: p }, (_, j) => {
        let acc = mu[j];
        for (let c = 0; c < kDim; c++) acc += score[i][c] * coeff[j][c];
        return acc;
      })
    );

    // Exact Tipping & Bishop log-likelihood at MLE:
    // L = -n/2 * (p*log(2*pi) + sum_{j=1}^k log(lambda_j) + (p-k)*log(v) + p)
    let logDetC = 0;
    for (let j = 0; j < kDim; j++) logDetC += Math.log(Math.max(eigVals[j], 1e-300));
    logDetC += (p - kDim) * Math.log(Math.max(v, 1e-300));
    const logLikelihood = -0.5 * n * (p * Math.log(2 * Math.PI) + logDetC + p);

    return {
      coeff,
      score,
      pcvar,
      mu,
      v,
      W,
      latentScores,
      logLikelihood,
      iterations: 1,
      reconstructed,
    };
  }

  // EM PPCA for incomplete data (missing NaNs)
  const maxIter = options.maxIter ?? 200;
  const tol = options.tol ?? 1e-7;
  const obsMask: boolean[][] = X.map((row) => row.map((val) => !Number.isNaN(val)));

  // Initial column means from observed entries
  const mu = new Array<number>(p).fill(0);
  for (let j = 0; j < p; j++) {
    let s = 0;
    let cnt = 0;
    for (let i = 0; i < n; i++) {
      if (obsMask[i][j]) {
        s += X[i][j];
        cnt++;
      }
    }
    if (cnt === 0) throw new RangeError(`ppca: column ${j} is entirely missing`);
    mu[j] = s / cnt;
  }

  const Xfilled: number[][] = X.map((row, i) => row.map((val, j) => (obsMask[i][j] ? val : mu[j])));

  // Initialize W and v from complete-data PPCA on mean-imputed matrix
  const initFit = ppca(Xfilled, kDim);
  let W = initFit.W.map((r) => [...r]);
  let v = Math.max(initFit.v, 1e-4);
  let curMu = [...initFit.mu];
  let iterations = 0;
  let prevObj = Infinity;

  for (let iter = 0; iter < maxIter; iter++) {
    iterations = iter + 1;
    const Ez: number[][] = new Array(n);
    const sumEzEzt: number[][] = Array.from({ length: kDim }, () =>
      new Array<number>(kDim).fill(0)
    );
    const Wt = smTranspose(W);
    const Mfull = smMatMul(Wt, W);
    for (let c = 0; c < kDim; c++) Mfull[c][c] += v;
    const MinvFull = smInvertMatrix(Mfull, 'ppca');
    const MinvWtFull = smMatMul(MinvFull, Wt);

    // E-step: condition on observed entries O_i of each row i
    let extraMissVar = 0;
    for (let i = 0; i < n; i++) {
      const obsIdx: number[] = [];
      for (let j = 0; j < p; j++) {
        if (obsMask[i][j]) obsIdx.push(j);
      }
      let zi: number[];
      let covZi: number[][];
      if (obsIdx.length === p) {
        const xc = Xfilled[i].map((val, j) => val - curMu[j]);
        zi = smMatVec(MinvWtFull, xc);
        covZi = MinvFull.map((row) => row.map((val) => v * val));
      } else {
        const Wo = obsIdx.map((j) => W[j]);
        const Wot = smTranspose(Wo);
        const Mo = smMatMul(Wot, Wo);
        for (let c = 0; c < kDim; c++) Mo[c][c] += v;
        const Moinv = smInvertMatrix(Mo, 'ppca');
        const xco = obsIdx.map((j) => X[i][j] - curMu[j]);
        zi = smMatVec(smMatMul(Moinv, Wot), xco);
        covZi = Moinv.map((row) => row.map((val) => v * val));
        // Impute missing coordinates with E[x_m | x_o] = mu_m + W_m * E[z_i | x_o]
        for (let j = 0; j < p; j++) {
          if (!obsMask[i][j]) {
            Xfilled[i][j] = curMu[j] + smDot(W[j], zi);
            extraMissVar += v + smDot(W[j], smMatVec(covZi, W[j]));
          }
        }
      }
      Ez[i] = zi;
      for (let a = 0; a < kDim; a++) {
        for (let b = 0; b < kDim; b++) {
          sumEzEzt[a][b] += covZi[a][b] + zi[a] * zi[b];
        }
      }
    }

    // M-step: update mu, W, v
    curMu = smColMeans(Xfilled);
    const Xc = Xfilled.map((row) => row.map((val, j) => val - curMu[j]));
    const sumXz: number[][] = Array.from({ length: p }, () => new Array<number>(kDim).fill(0));
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < p; j++) {
        for (let c = 0; c < kDim; c++) sumXz[j][c] += Xc[i][j] * Ez[i][c];
      }
    }
    const invSumEz = smInvertMatrix(sumEzEzt, 'ppca');
    W = smMatMul(sumXz, invSumEz);

    let rss = extraMissVar;
    for (let i = 0; i < n; i++) {
      const pred = smMatVec(W, Ez[i]);
      for (let j = 0; j < p; j++) {
        const d = Xc[i][j] - pred[j];
        rss += d * d;
      }
    }
    const newV = Math.max(rss / (n * p), 1e-10);
    const diff = Math.abs(newV - v) / Math.max(1, v);
    v = newV;
    if (diff < tol && Math.abs(prevObj - rss) <= tol * Math.max(1, rss)) break;
    prevObj = rss;
  }

  // Orthonormalize W via SVD to obtain canonical coeff, score, pcvar
  const svdW = smThinSvd(W);
  const coeff = svdW.U;
  const pcvar = svdW.S.map((s) => s * s + v);
  const XcFinal = Xfilled.map((row) => row.map((val, j) => val - curMu[j]));
  const score = smMatMul(XcFinal, coeff);
  const WtF = smTranspose(W);
  const Mf = smMatMul(WtF, W);
  for (let c = 0; c < kDim; c++) Mf[c][c] += v;
  const MinvWtF = smMatMul(smInvertMatrix(Mf, 'ppca'), WtF);
  const latentScores = XcFinal.map((row) => smMatVec(MinvWtF, row));

  let logDetC = 0;
  for (let j = 0; j < kDim; j++) logDetC += Math.log(Math.max(pcvar[j], 1e-300));
  logDetC += (p - kDim) * Math.log(Math.max(v, 1e-300));
  const logLikelihood = -0.5 * n * (p * Math.log(2 * Math.PI) + logDetC + p);

  return {
    coeff,
    score,
    pcvar,
    mu: curMu,
    v,
    W,
    latentScores,
    logLikelihood,
    iterations,
    reconstructed: Xfilled,
  };
}

// =============================================================================
// 6. rotatefactors (Kaiser orthomax, promax, Procrustes)
// =============================================================================

/**
 * Rotate a factor loadings matrix `A` (`p x m`) via orthogonal or oblique rotation,
 * matching MATLAB `[B, T] = rotatefactors(A, ...)`.
 *
 * Supports `'varimax'` (default), `'quartimax'`, `'equamax'`, `'parsimax'`,
 * `'orthomax'`, `'promax'`, and `'procrustes'`.
 *
 * @param AInput - Unrotated loadings matrix (`p x m`)
 * @param options - Optional {@link RotateFactorsOptions}
 * @returns {@link RotateFactorsResult} (`{ B, T, phi }`)
 *
 * @example
 * const res = rotatefactors([[0.7, 0.7], [0.7, -0.7], [0.1, 0.1]]);
 * res.B // rotated loadings with simple structure
 */
export function rotatefactors(
  AInput: NativeMatrixInput<number[][]>,
  options: RotateFactorsOptions = {}
): RotateFactorsResult {
  const A = smRequireMatrix('rotatefactors', AInput);
  const p = A.length;
  const m = A[0].length;
  const method: RotateFactorsMethod = options.method ?? 'varimax';
  const normalize = options.normalize !== false;
  const maxIter = options.maxIter ?? 250;
  const tol = options.tol ?? 1e-10;

  if (m === 1) {
    const B = A.map((r) => [...r]);
    const signs = smEnforceColumnSign(B);
    return { B, T: [[signs[0]]], phi: [[1]] };
  }

  if (method === 'procrustes') {
    if (!options.target) {
      throw new RangeError('rotatefactors: procrustes method requires a target matrix');
    }
    const target = smRequireMatrix('rotatefactors', options.target);
    if (target.length !== p || target[0].length !== m) {
      throw new RangeError(
        `rotatefactors: target size (${target.length} x ${target[0].length}) must match A (${p} x ${m})`
      );
    }
    const procType = options.type ?? 'orthogonal';
    if (procType === 'orthogonal') {
      const AtTarget = smMatMul(smTranspose(A), target);
      const svdRes = smThinSvd(AtTarget);
      const T = smMatMul(svdRes.U, smTranspose(svdRes.V));
      const B = smMatMul(A, T);
      const phi = Array.from({ length: m }, (_, i) =>
        Array.from({ length: m }, (_, j) => (i === j ? 1 : 0))
      );
      return { B, T, phi };
    }
    if (procType === 'oblique') {
      const AtA = smMatMul(smTranspose(A), A);
      const AtTarget = smMatMul(smTranspose(A), target);
      const U = smMatMul(smInvertMatrix(AtA, 'rotatefactors'), AtTarget);
      const UtUinv = smInvertMatrix(smMatMul(smTranspose(U), U), 'rotatefactors');
      const d = Array.from({ length: m }, (_, j) => Math.sqrt(Math.max(UtUinv[j][j], 1e-15)));
      const T = U.map((row) => row.map((v, j) => v * d[j]));
      const B = smMatMul(A, T);
      const phi = smInvertMatrix(smMatMul(smTranspose(T), T), 'rotatefactors');
      return { B, T, phi };
    }
    throw new TypeError(`rotatefactors: unknown procrustes type ${JSON.stringify(procType)}`);
  }

  if (method === 'promax') {
    const kappa = options.power ?? 4;
    if (typeof kappa !== 'number' || !Number.isFinite(kappa) || kappa < 1) {
      throw new RangeError('rotatefactors: promax power must be >= 1');
    }
    const varimaxRes = rotatefactors(A, {
      method: 'varimax',
      normalize,
      maxIter,
      tol,
    });
    const B0 = varimaxRes.B;
    const T0 = varimaxRes.T;
    // Build Hendrickson-White target P
    const colMax = Array.from({ length: m }, (_, j) => {
      let mx = 0;
      for (let i = 0; i < p; i++) mx = Math.max(mx, Math.abs(B0[i][j]));
      return mx > 0 ? mx : 1;
    });
    const P: number[][] = Array.from({ length: p }, (_, i) =>
      Array.from({ length: m }, (_, j) => {
        const scaled = B0[i][j] / colMax[j];
        return Math.sign(scaled) * Math.pow(Math.abs(scaled), kappa);
      })
    );
    const B0tB0 = smMatMul(smTranspose(B0), B0);
    const U = smMatMul(smInvertMatrix(B0tB0, 'rotatefactors'), smMatMul(smTranspose(B0), P));
    const UtUinv = smInvertMatrix(smMatMul(smTranspose(U), U), 'rotatefactors');
    const colNorms = Array.from({ length: m }, (_, j) => Math.sqrt(Math.max(UtUinv[j][j], 1e-15)));
    const Uscaled = U.map((row) => row.map((v, j) => v * colNorms[j]));
    const T = smMatMul(T0, Uscaled);
    const B = smMatMul(A, T);
    const phi = smInvertMatrix(smMatMul(smTranspose(T), T), 'rotatefactors');
    return { B, T, phi };
  }

  // Orthogonal orthomax family
  let gamma: number;
  if (method === 'varimax') {
    gamma = 1;
  } else if (method === 'quartimax') {
    gamma = 0;
  } else if (method === 'equamax') {
    gamma = m / 2;
  } else if (method === 'parsimax') {
    gamma = p + m - 2 > 0 ? (p * (m - 1)) / (p + m - 2) : 1;
  } else if (method === 'orthomax') {
    gamma = options.coeff ?? 1;
    if (typeof gamma !== 'number' || !Number.isFinite(gamma)) {
      throw new RangeError('rotatefactors: orthomax coeff must be finite');
    }
  } else {
    throw new TypeError(`rotatefactors: unknown method ${JSON.stringify(method)}`);
  }

  // Optional Kaiser row normalization
  const rowNorms = new Array<number>(p).fill(1);
  const work: number[][] = A.map((row, i) => {
    if (!normalize) return [...row];
    const h = smNorm2(row);
    rowNorms[i] = h > 1e-15 ? h : 1;
    return row.map((v) => v / rowNorms[i]);
  });

  const T: number[][] = Array.from({ length: m }, (_, i) =>
    Array.from({ length: m }, (_, j) => (i === j ? 1 : 0))
  );

  // Pairwise Kaiser planar rotations
  for (let sweep = 0; sweep < maxIter; sweep++) {
    let maxAngle = 0;
    for (let j = 0; j < m - 1; j++) {
      for (let k = j + 1; k < m; k++) {
        let aSum = 0;
        let bSum = 0;
        let cSum = 0;
        let dSum = 0;
        for (let i = 0; i < p; i++) {
          const x = work[i][j];
          const y = work[i][k];
          const u = x * x - y * y;
          const v = 2 * x * y;
          aSum += u;
          bSum += v;
          cSum += u * u - v * v;
          dSum += 2 * u * v;
        }
        const num = dSum - ((2 * gamma) / p) * aSum * bSum;
        const den = cSum - (gamma / p) * (aSum * aSum - bSum * bSum);
        const theta = 0.25 * Math.atan2(num, den);
        if (Math.abs(theta) < tol) continue;
        maxAngle = Math.max(maxAngle, Math.abs(theta));
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);
        for (let i = 0; i < p; i++) {
          const x = work[i][j];
          const y = work[i][k];
          work[i][j] = x * cosT + y * sinT;
          work[i][k] = -x * sinT + y * cosT;
        }
        for (let r = 0; r < m; r++) {
          const tj = T[r][j];
          const tk = T[r][k];
          T[r][j] = tj * cosT + tk * sinT;
          T[r][k] = -tj * sinT + tk * cosT;
        }
      }
    }
    if (maxAngle < tol) break;
  }

  const B: number[][] = work.map((row, i) => row.map((v) => v * rowNorms[i]));
  // Apply column sign convention consistently to B and T
  const signs = smEnforceColumnSign(B);
  for (let c = 0; c < m; c++) {
    if (signs[c] < 0) {
      for (let r = 0; r < m; r++) T[r][c] = -T[r][c];
    }
  }
  const phi = Array.from({ length: m }, (_, i) =>
    Array.from({ length: m }, (_, j) => (i === j ? 1 : 0))
  );
  return { B, T, phi };
}

// =============================================================================
// 7. factoran (Maximum-Likelihood Factor Analysis)
// =============================================================================

/**
 * Maximum-likelihood exploratory factor analysis (`Sigma = Lambda Lambda^T + Psi`),
 * matching MATLAB `[lambda, psi, T, stats, F] = factoran(X, m, ...)`.
 *
 * Minimizes Jöreskog's exact ML discrepancy over uniquenesses `psi` with exact
 * analytical gradients via BFGS, enforces the Heywood bound (`delta = 0.005`),
 * applies optional factor rotation (default `'varimax'`), and computes Bartlett
 * or regression factor scores plus the chi-square goodness-of-fit test.
 *
 * @param XInput - Observation matrix (`n x p`) or covariance/correlation matrix (`p x p` with `xtype: 'covariance'`)
 * @param m - Number of common factors (`1 <= m`, satisfying Ledermann bound `(p - m)^2 >= p + m`)
 * @param options - Optional {@link FactoranOptions}
 * @returns {@link FactoranResult}
 *
 * @example
 * const res = factoran(data, 2, { rotate: 'varimax' });
 * res.loadings // p x 2 rotated loadings
 */
export function factoran(
  XInput: NativeMatrixInput<number[][]>,
  m: number,
  options: FactoranOptions = {}
): FactoranResult {
  const X = smRequireMatrix('factoran', XInput);
  const mFac = smRequirePositiveInt('factoran', 'm', m);
  const xtype = options.xtype ?? 'data';
  const delta = options.delta ?? 0.005;
  if (!(delta > 0 && delta < 1)) {
    throw new RangeError('factoran: delta must lie in (0, 1)');
  }

  let R: number[][];
  let nobs: number | undefined;
  let p: number;
  let stdData: number[][] | undefined;

  if (xtype === 'covariance') {
    p = X.length;
    if (X[0].length !== p) {
      throw new RangeError('factoran: covariance matrix must be square');
    }
    nobs = options.nobs;
    const diagStd = Array.from({ length: p }, (_, i) => {
      if (!(X[i][i] > 0)) throw new RangeError('factoran: covariance diagonal must be positive');
      return Math.sqrt(X[i][i]);
    });
    R = Array.from({ length: p }, (_, i) =>
      Array.from({ length: p }, (_, j) => X[i][j] / (diagStd[i] * diagStd[j]))
    );
  } else {
    const n = X.length;
    p = X[0].length;
    if (n <= p) {
      throw new RangeError(`factoran: need more observations (${n}) than variables (${p})`);
    }
    nobs = n;
    const means = smColMeans(X);
    const stds = new Array<number>(p);
    for (let j = 0; j < p; j++) {
      let ss = 0;
      for (let i = 0; i < n; i++) ss += (X[i][j] - means[j]) ** 2;
      const s = Math.sqrt(ss / (n - 1));
      if (!(s > 0)) throw new RangeError(`factoran: variable ${j} has zero variance`);
      stds[j] = s;
    }
    stdData = X.map((row) => row.map((v, j) => (v - means[j]) / stds[j]));
    R = Array.from({ length: p }, () => new Array<number>(p).fill(0));
    for (let a = 0; a < p; a++) {
      R[a][a] = 1;
      for (let b = a + 1; b < p; b++) {
        let acc = 0;
        for (let i = 0; i < n; i++) acc += stdData[i][a] * stdData[i][b];
        const r = acc / (n - 1);
        R[a][b] = r;
        R[b][a] = r;
      }
    }
  }

  const dfe = Math.floor(0.5 * ((p - mFac) * (p - mFac) - (p + mFac)));
  if (dfe < 0) {
    throw new RangeError(
      `factoran: too many factors (${mFac}) for ${p} variables (degrees of freedom = ${dfe} < 0)`
    );
  }

  // Verify R is positive definite
  const eigR = smSymEig(R);
  if (eigR.values[p - 1] <= 1e-12) {
    throw new RangeError('factoran: correlation matrix must be positive definite');
  }

  // Initial uniquenesses from SMC: psi_i = (1 - m / (2p)) / (R^{-1})_ii
  const Rinv = smInvertMatrix(R, 'factoran');
  const initPsi = Array.from({ length: p }, (_, i) => {
    const val = (1 - mFac / (2 * p)) / Math.max(Rinv[i][i], 1);
    return Math.min(0.999, Math.max(delta, val));
  });

  const evalSstar = (u: readonly number[]): { values: number[]; vectors: number[][] } => {
    const invSqrtPsi = u.map((ui) => Math.exp(-0.5 * ui));
    const Sstar: number[][] = Array.from({ length: p }, (_, i) =>
      Array.from({ length: p }, (_, j) => R[i][j] * invSqrtPsi[i] * invSqrtPsi[j])
    );
    return smSymEig(Sstar);
  };

  const discrepancy = (u: number[]): number => {
    const { values } = evalSstar(u);
    let f = 0;
    for (let j = 0; j < p; j++) {
      if (j >= mFac || values[j] < 1) {
        const th = Math.max(values[j], 1e-15);
        f += th - Math.log(th) - 1;
      }
    }
    return f;
  };

  const discrepancyGrad = (u: number[]): number[] => {
    const { values, vectors } = evalSstar(u);
    const g = new Array<number>(p).fill(0);
    for (let j = 0; j < p; j++) {
      if (j >= mFac || values[j] < 1) {
        const w = 1 - values[j];
        for (let i = 0; i < p; i++) {
          const vij = vectors[i][j];
          g[i] += w * vij * vij;
        }
      }
    }
    return g;
  };

  const loBound = Math.log(delta);
  const hiBound = Math.log(0.9999);
  const bounds: [number, number][] = Array.from({ length: p }, () => [loBound, hiBound]);
  const opt = smBfgs(
    discrepancy,
    initPsi.map((v) => Math.log(v)),
    {
      grad: discrepancyGrad,
      bounds,
      tol: 1e-10,
      maxIter: options.maxIter ?? 300,
    }
  );

  const psi = opt.x.map((u) => Math.exp(u));
  const { values: theta, vectors: omega } = evalSstar(opt.x);
  const unrotated: number[][] = Array.from({ length: p }, (_, i) => {
    const sp = Math.sqrt(psi[i]);
    return Array.from(
      { length: mFac },
      (_, j) => sp * omega[i][j] * Math.sqrt(Math.max(0, theta[j] - 1))
    );
  });
  smEnforceColumnSign(unrotated);

  let loadings = unrotated;
  let T: number[][] = Array.from({ length: mFac }, (_, i) =>
    Array.from({ length: mFac }, (_, j) => (i === j ? 1 : 0))
  );
  const rotMethod = options.rotate ?? 'varimax';
  if (rotMethod !== 'none' && mFac > 1) {
    const rot = rotatefactors(unrotated, { method: rotMethod });
    loadings = rot.B;
    T = rot.T;
  }

  const fMin = opt.fval;
  const stats: FactoranStats = { loglike: fMin, dfe };
  if (dfe > 0 && nobs !== undefined) {
    const scale = nobs - 1 - (2 * p + 5) / 6 - (2 * mFac) / 3;
    const chisq = Math.max(0, scale * fMin);
    stats.chisq = chisq;
    stats.p = chiSquaredSF(chisq, dfe);
  }

  let scores: number[][] | undefined;
  if (stdData) {
    const scoreMethod = options.scores ?? 'wls';
    const Lt = smTranspose(loadings);
    if (scoreMethod === 'regression') {
      // Thomson regression scores: F = Z * R^{-1} * Lambda
      const Wreg = smMatMul(Rinv, loadings);
      scores = smMatMul(stdData, Wreg);
    } else if (scoreMethod === 'wls') {
      // Bartlett WLS scores: F = Z * Psi^{-1} * Lambda * (Lambda^T Psi^{-1} Lambda)^{-1}
      const PsiInvL = loadings.map((row, i) => row.map((v) => v / psi[i]));
      const LtPsiInvL = smMatMul(Lt, PsiInvL);
      const Wbart = smMatMul(PsiInvL, smInvertMatrix(LtPsiInvL, 'factoran'));
      scores = smMatMul(stdData, Wbart);
    } else {
      throw new TypeError(`factoran: unknown scores method ${JSON.stringify(scoreMethod)}`);
    }
  }

  return { loadings, psi, T, stats, scores };
}

// =============================================================================
// 8. nnmf (Non-Negative Matrix Factorization)
// =============================================================================

function frobeniusRms(
  A: readonly (readonly number[])[],
  W: readonly (readonly number[])[],
  H: readonly (readonly number[])[]
): number {
  const m = A.length;
  const n = A[0].length;
  const k = H.length;
  let ss = 0;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      let wh = 0;
      for (let c = 0; c < k; c++) wh += W[i][c] * H[c][j];
      const d = A[i][j] - wh;
      ss += d * d;
    }
  }
  return Math.sqrt(ss / (m * n));
}

function normalizeNnmfFactors(W: number[][], H: number[][]): { W: number[][]; H: number[][] } {
  const m = W.length;
  const k = H.length;
  const n = H[0].length;
  const Wout = W.map((r) => [...r]);
  const Hout = H.map((r) => [...r]);

  for (let c = 0; c < k; c++) {
    const hNorm = smNorm2(Hout[c]);
    if (hNorm > 0) {
      for (let j = 0; j < n; j++) Hout[c][j] /= hNorm;
      for (let i = 0; i < m; i++) Wout[i][c] *= hNorm;
    }
  }

  // Sort components by descending column norm of W (matching MATLAB nnmf)
  const colNorms = Array.from({ length: k }, (_, c) => {
    let s = 0;
    for (let i = 0; i < m; i++) s += Wout[i][c] * Wout[i][c];
    return Math.sqrt(s);
  });
  const order = Array.from({ length: k }, (_, c) => c).sort((a, b) => colNorms[b] - colNorms[a]);
  const Wsorted: number[][] = Array.from({ length: m }, (_, i) => order.map((c) => Wout[i][c]));
  const Hsorted: number[][] = order.map((c) => Hout[c]);
  return { W: Wsorted, H: Hsorted };
}

/**
 * Non-negative Matrix Factorization `A ≈ W * H` (`W >= 0`, `H >= 0`), matching
 * MATLAB `[W, H, D] = nnmf(A, k, ...)`.
 *
 * Supports `'als'` (alternating exact Lawson–Hanson NNLS, default) and `'mult'`
 * (Lee–Seung multiplicative updates), with optional multiple random restarts
 * (`replicates`) and deterministic seeding.
 *
 * @param AInput - Non-negative matrix (`m x n`)
 * @param k - Factorization rank (`1 <= k <= min(m, n)`)
 * @param options - Optional {@link NnmfOptions}
 * @returns {@link NnmfResult} (`{ W, H, D, iterations }`)
 *
 * @example
 * const res = nnmf([[1, 2], [3, 6], [2, 4]], 1);
 * res.D // ~0
 */
export function nnmf(
  AInput: NativeMatrixInput<number[][]>,
  k: number,
  options: NnmfOptions = {}
): NnmfResult {
  const A = smRequireMatrix('nnmf', AInput);
  const m = A.length;
  const n = A[0].length;
  const kDim = smRequirePositiveInt('nnmf', 'k', k);
  if (kDim > Math.min(m, n)) {
    throw new RangeError(`nnmf: k (${kDim}) cannot exceed min(m, n) (${Math.min(m, n)})`);
  }
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) {
      if (A[i][j] < 0) throw new RangeError('nnmf: matrix entries must be non-negative');
    }
  }

  const alg = options.algorithm ?? 'als';
  if (alg !== 'als' && alg !== 'mult') {
    throw new TypeError(`nnmf: unknown algorithm ${JSON.stringify(alg)}; expected 'als' or 'mult'`);
  }
  const replicates = options.replicates ?? 1;
  smRequirePositiveInt('nnmf', 'replicates', replicates);
  const maxIter = options.maxIter ?? (alg === 'als' ? 100 : 500);
  const tol = options.tol ?? 1e-5;
  const rng = smMulberry32(options.seed ?? 42);

  let avgA = 0;
  for (let i = 0; i < m; i++) {
    for (let j = 0; j < n; j++) avgA += A[i][j];
  }
  const initScale = Math.sqrt(Math.max(avgA / (m * n * kDim), 1e-6));

  let bestW: number[][] | null = null;
  let bestH: number[][] | null = null;
  let bestD = Infinity;
  let bestIter = 0;

  for (let rep = 0; rep < replicates; rep++) {
    let W: number[][];
    let H: number[][];
    if (rep === 0 && options.w0) {
      W = smRequireMatrix('nnmf', options.w0);
      if (W.length !== m || W[0].length !== kDim) {
        throw new RangeError(`nnmf: w0 must be ${m} x ${kDim}`);
      }
    } else {
      W = Array.from({ length: m }, () =>
        Array.from({ length: kDim }, () => (0.1 + rng()) * initScale)
      );
    }
    if (rep === 0 && options.h0) {
      H = smRequireMatrix('nnmf', options.h0);
      if (H.length !== kDim || H[0].length !== n) {
        throw new RangeError(`nnmf: h0 must be ${kDim} x ${n}`);
      }
    } else {
      H = Array.from({ length: kDim }, () =>
        Array.from({ length: n }, () => (0.1 + rng()) * initScale)
      );
    }

    let prevD = Infinity;
    let iters = 0;

    if (alg === 'mult') {
      const eps = 1e-12;
      for (let iter = 0; iter < maxIter; iter++) {
        iters = iter + 1;
        // H <- H * (W^T A) / (W^T W H + eps)
        const Wt = smTranspose(W);
        const WtA = smMatMul(Wt, A);
        const WtWH = smMatMul(smMatMul(Wt, W), H);
        for (let c = 0; c < kDim; c++) {
          for (let j = 0; j < n; j++) {
            H[c][j] *= WtA[c][j] / (WtWH[c][j] + eps);
          }
        }
        // W <- W * (A H^T) / (W H H^T + eps)
        const Ht = smTranspose(H);
        const AHt = smMatMul(A, Ht);
        const WHHt = smMatMul(W, smMatMul(H, Ht));
        for (let i = 0; i < m; i++) {
          for (let c = 0; c < kDim; c++) {
            W[i][c] *= AHt[i][c] / (WHHt[i][c] + eps);
          }
        }
        const curD = frobeniusRms(A, W, H);
        if (Number.isFinite(prevD) && Math.abs(prevD - curD) <= tol * Math.max(1, prevD)) {
          prevD = curD;
          break;
        }
        prevD = curD;
      }
    } else {
      // Alternating exact NNLS
      const At = smTranspose(A);
      for (let iter = 0; iter < maxIter; iter++) {
        iters = iter + 1;
        // Solve min ||W * H[:, j] - A[:, j]||_2 s.t. H[:, j] >= 0
        for (let j = 0; j < n; j++) {
          const hj = smNnls(W, At[j], 1e-10).x;
          for (let c = 0; c < kDim; c++) H[c][j] = hj[c];
        }
        // Solve min ||H^T * W[i, :]^T - A[i, :]^T||_2 s.t. W[i, :] >= 0
        const Ht = smTranspose(H);
        for (let i = 0; i < m; i++) {
          const wi = smNnls(Ht, A[i], 1e-10).x;
          for (let c = 0; c < kDim; c++) W[i][c] = wi[c];
        }
        const curD = frobeniusRms(A, W, H);
        if (Number.isFinite(prevD) && Math.abs(prevD - curD) <= tol * Math.max(1, prevD)) {
          prevD = curD;
          break;
        }
        prevD = curD;
      }
    }

    if (prevD < bestD) {
      bestD = prevD;
      bestW = W;
      bestH = H;
      bestIter = iters;
    }
  }

  if (bestW === null || bestH === null) {
    throw new RangeError('nnmf: failed to compute factorization');
  }
  const normalized = normalizeNnmfFactors(bestW, bestH);
  return {
    W: normalized.W,
    H: normalized.H,
    D: bestD,
    iterations: bestIter,
  };
}

// =============================================================================
// 9. plsregress (SIMPLS — de Jong 1993)
// =============================================================================

interface SimplsCore {
  XL: number[][];
  YL: number[][];
  XS: number[][];
  YS: number[][];
  W: number[][];
  BETA: number[][];
  PCTVAR: number[][];
  Xresiduals: number[][];
  Yresiduals: number[][];
  T2: number[];
  betaSteps: number[][][];
}

function runSimpls(X: number[][], Y: number[][], ncomp: number): SimplsCore {
  const n = X.length;
  const p = X[0].length;
  const m = Y[0].length;
  const xMean = smColMeans(X);
  const yMean = smColMeans(Y);
  const X0 = X.map((row) => row.map((v, j) => v - xMean[j]));
  const Y0 = Y.map((row) => row.map((v, j) => v - yMean[j]));

  // Cross-product matrix S = X0^T Y0 (p x m)
  const S = smMatMul(smTranspose(X0), Y0);

  const XL: number[][] = Array.from({ length: p }, () => new Array<number>(ncomp).fill(0));
  const YL: number[][] = Array.from({ length: m }, () => new Array<number>(ncomp).fill(0));
  const XS: number[][] = Array.from({ length: n }, () => new Array<number>(ncomp).fill(0));
  const YS: number[][] = Array.from({ length: n }, () => new Array<number>(ncomp).fill(0));
  const W: number[][] = Array.from({ length: p }, () => new Array<number>(ncomp).fill(0));
  const Vbasis: number[][] = [];

  const betaSteps: number[][][] = [];
  // Step 0: intercept-only prediction (all slopes 0)
  const beta0: number[][] = Array.from({ length: p + 1 }, (_, r) =>
    r === 0 ? [...yMean] : new Array<number>(m).fill(0)
  );
  betaSteps.push(beta0);

  for (let a = 0; a < ncomp; a++) {
    // Dominant left singular vector of S (for m = 1, just normalized S[:, 0])
    let rVec: number[];
    if (m === 1) {
      rVec = S.map((row) => row[0]);
    } else {
      const svdS = smThinSvd(S);
      rVec = svdS.U.map((row) => row[0]);
    }

    // t = X0 * rVec
    const t = smMatVec(X0, rVec);
    const tNorm = smNorm2(t);
    const invT = tNorm > 1e-15 ? 1 / tNorm : 0;
    const tUnit = t.map((v) => v * invT);
    const rUnit = rVec.map((v) => v * invT);

    // X-loadings p_a = X0^T tUnit, Y-loadings q_a = Y0^T tUnit
    const pVec = smMatVec(smTranspose(X0), tUnit);
    const qVec = smMatVec(smTranspose(Y0), tUnit);

    // u = Y0 * qVec, orthogonalized against previous t vectors
    const uVec = smMatVec(Y0, qVec);
    for (let prev = 0; prev < a; prev++) {
      let proj = 0;
      for (let i = 0; i < n; i++) proj += XS[i][prev] * uVec[i];
      for (let i = 0; i < n; i++) uVec[i] -= proj * XS[i][prev];
    }

    // Orthonormal Krylov basis vector v_a from pVec (modified Gram-Schmidt, 2 passes)
    const vVec = [...pVec];
    for (let pass = 0; pass < 2; pass++) {
      for (const prevV of Vbasis) {
        const proj = smDot(prevV, vVec);
        for (let j = 0; j < p; j++) vVec[j] -= proj * prevV[j];
      }
    }
    const vNorm = smNorm2(vVec);
    if (vNorm > 1e-15) {
      for (let j = 0; j < p; j++) vVec[j] /= vNorm;
      Vbasis.push(vVec);
      // Deflate S <- S - v (v^T S)
      const vtS = new Array<number>(m).fill(0);
      for (let c = 0; c < m; c++) {
        let acc = 0;
        for (let j = 0; j < p; j++) acc += vVec[j] * S[j][c];
        vtS[c] = acc;
      }
      for (let j = 0; j < p; j++) {
        for (let c = 0; c < m; c++) S[j][c] -= vVec[j] * vtS[c];
      }
    }

    for (let j = 0; j < p; j++) {
      XL[j][a] = pVec[j];
      W[j][a] = rUnit[j];
    }
    for (let c = 0; c < m; c++) YL[c][a] = qVec[c];
    for (let i = 0; i < n; i++) {
      XS[i][a] = tUnit[i];
      YS[i][a] = uVec[i];
    }

    // Cumulative BETA for components 0..a: B_slopes = W[:, 0..a] * YL[:, 0..a]^T
    const slopes: number[][] = Array.from({ length: p }, (_, j) =>
      Array.from({ length: m }, (_, c) => {
        let acc = 0;
        for (let k = 0; k <= a; k++) acc += W[j][k] * YL[c][k];
        return acc;
      })
    );
    const intercepts = Array.from({ length: m }, (_, c) => {
      let xb = 0;
      for (let j = 0; j < p; j++) xb += xMean[j] * slopes[j][c];
      return yMean[c] - xb;
    });
    betaSteps.push([intercepts, ...slopes]);
  }

  // Variance explained per component (PCTVAR: 2 x ncomp)
  let totalXss = 0;
  for (let i = 0; i < n; i++) totalXss += smDot(X0[i], X0[i]);
  let totalYss = 0;
  for (let i = 0; i < n; i++) totalYss += smDot(Y0[i], Y0[i]);

  const pctX = new Array<number>(ncomp);
  const pctY = new Array<number>(ncomp);
  for (let a = 0; a < ncomp; a++) {
    let pss = 0;
    for (let j = 0; j < p; j++) pss += XL[j][a] * XL[j][a];
    let qss = 0;
    for (let c = 0; c < m; c++) qss += YL[c][a] * YL[c][a];
    pctX[a] = totalXss > 0 ? pss / totalXss : 0;
    pctY[a] = totalYss > 0 ? qss / totalYss : 0;
  }

  const Xhat = smMatMul(XS, smTranspose(XL));
  const Yhat = smMatMul(XS, smTranspose(YL));
  const Xresiduals = X0.map((row, i) => row.map((v, j) => v - Xhat[i][j]));
  const Yresiduals = Y0.map((row, i) => row.map((v, c) => v - Yhat[i][c]));

  // Hotelling's T² on unit-norm orthogonal X-scores: T²_i = (n - 1) * sum_a XS[i][a]^2
  const T2 = XS.map((row) => (n - 1) * smDot(row, row));

  return {
    XL,
    YL,
    XS,
    YS,
    W,
    BETA: betaSteps[ncomp],
    PCTVAR: [pctX, pctY],
    Xresiduals,
    Yresiduals,
    T2,
    betaSteps,
  };
}

/**
 * Partial Least Squares (PLS) regression via the SIMPLS algorithm (de Jong 1993),
 * matching MATLAB `[XL, YL, XS, YS, BETA, PCTVAR, MSE, stats] = plsregress(X, Y, ncomp)`.
 *
 * @param XInput - Predictor matrix (`n x p`)
 * @param YInput - Univariate response vector (`n`) or multivariate response matrix (`n x m`)
 * @param ncomp - Number of PLS components (`1 <= ncomp <= min(n - 1, p)`)
 * @param options - Optional {@link PlsRegressOptions} (e.g. `cv` for K-fold MSE)
 * @returns {@link PlsRegressResult}
 *
 * @example
 * const res = plsregress([[1, 2], [2, 4.1], [3, 5.9], [4, 8]], [3, 6, 9, 12], 1);
 * res.BETA // intercept and slopes
 */
export function plsregress(
  XInput: NativeMatrixInput<number[][]>,
  YInput: NativeMatrixInput<number[][]> | ScientificVector,
  ncomp?: number,
  options: PlsRegressOptions = {}
): PlsRegressResult {
  const X = smRequireMatrix('plsregress', XInput);
  const n = X.length;
  const p = X[0].length;
  if (n < 2) throw new RangeError('plsregress: need at least 2 observations');

  let Y: number[][];
  if (Array.isArray(YInput) && YInput.length > 0 && Array.isArray(YInput[0])) {
    Y = smRequireMatrix('plsregress', YInput);
  } else {
    const yVec = smRequireVector('plsregress', YInput);
    Y = yVec.map((v) => [v]);
  }
  if (Y.length !== n) {
    throw new RangeError(`plsregress: Y rows (${Y.length}) must match X rows (${n})`);
  }
  const m = Y[0].length;
  const maxComp = Math.min(n - 1, p);
  const kComp = ncomp !== undefined ? smRequirePositiveInt('plsregress', 'ncomp', ncomp) : maxComp;
  if (kComp > maxComp) {
    throw new RangeError(`plsregress: ncomp (${kComp}) cannot exceed min(n - 1, p) (${maxComp})`);
  }

  const core = runSimpls(X, Y, kComp);

  // Training MSE across 0..kComp components
  const xMean = smColMeans(X);
  const yMean = smColMeans(Y);
  const X0 = X.map((row) => row.map((v, j) => v - xMean[j]));
  const Y0 = Y.map((row) => row.map((v, c) => v - yMean[c]));

  let mseX = new Array<number>(kComp + 1).fill(0);
  let mseY = new Array<number>(kComp + 1).fill(0);

  let ssX0 = 0;
  for (let i = 0; i < n; i++) ssX0 += smDot(X0[i], X0[i]);
  let ssY0 = 0;
  for (let i = 0; i < n; i++) ssY0 += smDot(Y0[i], Y0[i]);
  mseX[0] = ssX0 / n;
  mseY[0] = ssY0 / n;

  for (let a = 1; a <= kComp; a++) {
    let ssX = ssX0;
    for (let k = 0; k < a; k++) {
      for (let j = 0; j < p; j++) ssX -= core.XL[j][k] * core.XL[j][k];
    }
    mseX[a] = Math.max(0, ssX) / n;

    const betaA = core.betaSteps[a];
    let ssY = 0;
    for (let i = 0; i < n; i++) {
      for (let c = 0; c < m; c++) {
        let pred = betaA[0][c];
        for (let j = 0; j < p; j++) pred += X[i][j] * betaA[j + 1][c];
        const d = Y[i][c] - pred;
        ssY += d * d;
      }
    }
    mseY[a] = ssY / n;
  }

  // Optional K-fold CV MSE
  if (options.cv !== undefined) {
    const kFolds = options.cv;
    if (!Number.isInteger(kFolds) || kFolds < 2 || kFolds > n) {
      throw new RangeError(`plsregress: cv must be an integer in [2, ${n}]`);
    }
    const rng = smMulberry32(options.seed ?? 42);
    const perm = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = perm[i];
      perm[i] = perm[j];
      perm[j] = tmp;
    }
    const folds = new Array<number>(n);
    for (let i = 0; i < n; i++) folds[perm[i]] = i % kFolds;

    const cvSsX = new Array<number>(kComp + 1).fill(0);
    const cvSsY = new Array<number>(kComp + 1).fill(0);
    for (let f = 0; f < kFolds; f++) {
      const trX: number[][] = [];
      const trY: number[][] = [];
      const teIdx: number[] = [];
      for (let i = 0; i < n; i++) {
        if (folds[i] === f) teIdx.push(i);
        else {
          trX.push(X[i]);
          trY.push(Y[i]);
        }
      }
      const trMaxComp = Math.min(kComp, trX.length - 1, p);
      const trFit = runSimpls(trX, trY, trMaxComp);
      const trXMean = smColMeans(trX);
      for (const ti of teIdx) {
        const xc = X[ti].map((v, j) => v - trXMean[j]);
        cvSsX[0] += smDot(xc, xc);
        for (let a = 0; a <= trMaxComp; a++) {
          const betaA = trFit.betaSteps[a];
          for (let c = 0; c < m; c++) {
            let pred = betaA[0][c];
            for (let j = 0; j < p; j++) pred += X[ti][j] * betaA[j + 1][c];
            cvSsY[a] += (Y[ti][c] - pred) ** 2;
          }
          if (a >= 1) {
            // Project test xc onto training XL[:, 0..a-1] via least squares
            const XLa = trFit.XL.map((row) => row.slice(0, a));
            const tProj = smLstsq(XLa, xc);
            const xRec = smMatVec(XLa, tProj);
            let errX = 0;
            for (let j = 0; j < p; j++) errX += (xc[j] - xRec[j]) ** 2;
            cvSsX[a] += errX;
          }
        }
      }
    }
    mseX = cvSsX.map((s) => s / n);
    mseY = cvSsY.map((s) => s / n);
  }

  return {
    XL: core.XL,
    YL: core.YL,
    XS: core.XS,
    YS: core.YS,
    BETA: core.BETA,
    PCTVAR: core.PCTVAR,
    MSE: [mseX, mseY],
    stats: {
      W: core.W,
      T2: core.T2,
      Xresiduals: core.Xresiduals,
      Yresiduals: core.Yresiduals,
    },
  };
}
