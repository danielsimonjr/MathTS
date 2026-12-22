import {
  chebyshevDistance,
  manhattanDistance,
  minkowskiDistance,
} from '@danielsimonjr/mathts-geometry';
import {
  assertFiniteMatrix,
  assertEqualVectorLength,
  columnVariances,
  invertClusterSquareMatrix,
  isArrayLike1D,
  makeSpatialRng,
  quadForm,
  sampleCovarianceMatrix,
  shuffleInPlace,
  validateBoolOrNumVector,
  validateSpatialMatrix,
  validateNumericVector,
  validateWeights,
  type BooleanOrNumericVector,
  type DistanceVector,
  type SpatialSeed,
} from './validation.js';

/** Named pairwise distance metrics supported by `pdist`, `cdist`, and spatial searchers. */
export type DistanceMetricName =
  | 'euclidean'
  | 'sqeuclidean'
  | 'cityblock'
  | 'manhattan'
  | 'chebyshev'
  | 'chebychev'
  | 'minkowski'
  | 'cosine'
  | 'correlation'
  | 'hamming'
  | 'jaccard'
  | 'braycurtis'
  | 'canberra'
  | 'dice'
  | 'rogerstanimoto'
  | 'russellrao'
  | 'seuclidean'
  | 'sokalsneath'
  | 'yule'
  | 'mahalanobis'
  | 'jensenshannon'
  | 'kulczynski1'
  | 'sokalmichener'
  | 'spearman';

/** Custom pairwise distance callback between two equal-length numeric vectors. */
export type CustomDistanceFn = (u: readonly number[], v: readonly number[]) => number;

/** Distance metric accepted by `pdist`, `cdist`, `linkage`, `kmedoids`, and searchers. */
export type DistanceMetric = DistanceMetricName | CustomDistanceFn;

/** Optional parameters for `pdist` and `cdist`. */
export interface PairwiseDistanceOptions {
  /** Minkowski p-norm order (default `2`). */
  p?: number;
  /** Optional non-negative feature weight vector for weighted metrics. */
  w?: readonly number[];
  /** Feature variance vector for `'seuclidean'` (defaults to sample variance with `ddof = 1`). */
  V?: readonly number[];
  /** Inverse covariance matrix for `'mahalanobis'` (defaults to inverse of sample covariance). */
  VI?: readonly (readonly number[])[];
}

/** Result of {@link directedHausdorff}: directed Hausdorff distance and realizing point indices. */
export interface DirectedHausdorffResult {
  /** Directed Hausdorff distance from `u` to `v`. */
  distance: number;
  /** Row index in `u` realizing the maximum nearest-neighbor distance. */
  index1: number;
  /** Row index in `v` nearest to `u[index1]`. */
  index2: number;
}

/** Force mode for {@link squareform}. */
export type SquareformForce = 'no' | 'tomatrix' | 'tovector';

/** Computes SciPy `_nbool_correspond_all` contingency totals `(nff, nft, ntf, ntt)`. */
function boolContingency(
  u: readonly number[],
  v: readonly number[],
  allBool: boolean,
  w?: readonly number[]
): { nff: number; nft: number; ntf: number; ntt: number } {
  const n = u.length;
  let nff = 0;
  let nft = 0;
  let ntf = 0;
  let ntt = 0;
  if (allBool && w === undefined) {
    for (let i = 0; i < n; i++) {
      const ub = u[i] !== 0;
      const vb = v[i] !== 0;
      if (ub && vb) ntt += 1;
      else if (ub && !vb) ntf += 1;
      else if (!ub && vb) nft += 1;
      else nff += 1;
    }
    return { nff, nft, ntf, ntt };
  }
  for (let i = 0; i < n; i++) {
    const ui = u[i];
    const vi = v[i];
    const wi = w === undefined ? 1 : w[i];
    const notU = 1 - ui;
    const notV = 1 - vi;
    nff += wi * notU * notV;
    nft += wi * notU * vi;
    ntf += wi * ui * notV;
    ntt += wi * ui * vi;
  }
  return { nff, nft, ntf, ntt };
}

/**
 * Computes the squared Euclidean distance between two 1-D vectors, with optional weights.
 *
 * Matches `scipy.spatial.distance.sqeuclidean(u, v, w=None)`.
 *
 * @param u - First numeric vector
 * @param v - Second numeric vector
 * @param w - Optional non-negative weights of the same length
 * @returns Squared Euclidean distance `sum_i w_i * (u_i - v_i)^2`
 */
export function sqeuclidean(u: DistanceVector, v: DistanceVector, w?: DistanceVector): number {
  const ua = validateNumericVector(u, 'sqeuclidean', 'u');
  const va = validateNumericVector(v, 'sqeuclidean', 'v');
  assertEqualVectorLength(ua.length, va.length, 'sqeuclidean');
  const wa = w !== undefined ? validateWeights(w, ua.length, 'sqeuclidean') : undefined;
  let sum = 0;
  for (let i = 0; i < ua.length; i++) {
    const diff = ua[i] - va[i];
    sum += wa === undefined ? diff * diff : wa[i] * diff * diff;
  }
  return sum;
}

/**
 * Computes the correlation distance between two 1-D real vectors, with optional weights
 * and centering toggle.
 *
 * Matches `scipy.spatial.distance.correlation(u, v, w=None, centered=True)`.
 *
 * @param u - First numeric vector
 * @param v - Second numeric vector
 * @param w - Optional non-negative weights
 * @param centered - Whether to subtract the (weighted) mean from `u` and `v` (default `true`)
 * @returns Correlation distance in `[0, 2]`, or `NaN` if either vector has zero norm/variance
 */
export function correlation(
  u: DistanceVector,
  v: DistanceVector,
  w?: DistanceVector,
  centered = true
): number {
  const ua = validateNumericVector(u, 'correlation', 'u');
  const va = validateNumericVector(v, 'correlation', 'v');
  assertEqualVectorLength(ua.length, va.length, 'correlation');
  const n = ua.length;
  let wn: number[] | undefined;
  if (w !== undefined) {
    const wa = validateWeights(w, n, 'correlation');
    let wSum = 0;
    for (let i = 0; i < n; i++) wSum += wa[i];
    wn = new Array<number>(n);
    for (let i = 0; i < n; i++) wn[i] = wa[i] / wSum;
  }

  let uMean = 0;
  let vMean = 0;
  if (centered) {
    if (wn !== undefined) {
      for (let i = 0; i < n; i++) {
        uMean += ua[i] * wn[i];
        vMean += va[i] * wn[i];
      }
    } else if (n > 0) {
      for (let i = 0; i < n; i++) {
        uMean += ua[i];
        vMean += va[i];
      }
      uMean /= n;
      vMean /= n;
    } else {
      return NaN;
    }
  }

  let uv = 0;
  let uu = 0;
  let vv = 0;
  for (let i = 0; i < n; i++) {
    const ui = centered ? ua[i] - uMean : ua[i];
    const vi = centered ? va[i] - vMean : va[i];
    const weight = wn === undefined ? 1 : wn[i];
    uv += ui * vi * weight;
    uu += ui * ui * weight;
    vv += vi * vi * weight;
  }
  const denom = Math.sqrt(uu * vv);
  const dist = 1 - uv / denom;
  if (Number.isNaN(dist)) return NaN;
  return dist < 0 ? 0 : dist > 2 ? 2 : dist;
}

/**
 * Computes the cosine distance `1 - (u · v) / (||u|| ||v||)` between two 1-D vectors.
 *
 * Matches `scipy.spatial.distance.cosine(u, v, w=None)`.
 *
 * @param u - First numeric vector
 * @param v - Second numeric vector
 * @param w - Optional non-negative weights
 * @returns Cosine distance in `[0, 2]`, or `NaN` when either vector is zero
 */
export function cosine(u: DistanceVector, v: DistanceVector, w?: DistanceVector): number {
  return correlation(u, v, w, false);
}

/**
 * Computes the Hamming distance (proportion of disagreeing coordinates) between two 1-D vectors.
 *
 * Matches `scipy.spatial.distance.hamming(u, v, w=None)`.
 *
 * @param u - First vector (numeric or boolean)
 * @param v - Second vector (numeric or boolean)
 * @param w - Optional non-negative weights
 * @returns Weighted proportion of positions where `u[i] !== v[i]`
 */
export function hamming(
  u: BooleanOrNumericVector,
  v: BooleanOrNumericVector,
  w?: DistanceVector
): number {
  const { values: ua } = validateBoolOrNumVector(u, 'hamming', 'u');
  const { values: va } = validateBoolOrNumVector(v, 'hamming', 'v');
  assertEqualVectorLength(ua.length, va.length, 'hamming');
  const n = ua.length;
  if (w !== undefined) {
    const wa = validateWeights(w, n, 'hamming');
    let wSum = 0;
    let diffSum = 0;
    for (let i = 0; i < n; i++) {
      wSum += wa[i];
      if (ua[i] !== va[i]) diffSum += wa[i];
    }
    return diffSum / wSum;
  }
  if (n === 0) return NaN;
  let diffs = 0;
  for (let i = 0; i < n; i++) {
    if (ua[i] !== va[i]) diffs += 1;
  }
  return diffs / n;
}

/**
 * Computes the Jaccard-Needham dissimilarity between two boolean (or non-zero truthy) vectors.
 *
 * Matches `scipy.spatial.distance.jaccard(u, v, w=None)` (SciPy 1.18.1): numeric inputs are
 * converted to booleans (`x !== 0`), and all-zero vectors return `0`.
 *
 * @param u - First boolean or numeric vector
 * @param v - Second boolean or numeric vector
 * @param w - Optional non-negative weights
 * @returns Jaccard dissimilarity in `[0, 1]`
 */
export function jaccard(
  u: BooleanOrNumericVector,
  v: BooleanOrNumericVector,
  w?: DistanceVector
): number {
  const { values: ua } = validateBoolOrNumVector(u, 'jaccard', 'u');
  const { values: va } = validateBoolOrNumVector(v, 'jaccard', 'v');
  assertEqualVectorLength(ua.length, va.length, 'jaccard');
  const n = ua.length;
  const wa = w !== undefined ? validateWeights(w, n, 'jaccard') : undefined;
  let num = 0;
  let den = 0;
  for (let i = 0; i < n; i++) {
    const ub = ua[i] !== 0;
    const vb = va[i] !== 0;
    const wi = wa === undefined ? 1 : wa[i];
    if (ub !== vb) num += wi;
    if (ub || vb) den += wi;
  }
  return den === 0 ? 0 : num / den;
}

/**
 * Computes the Bray-Curtis dissimilarity `sum(|u - v|) / sum(|u + v|)`.
 *
 * Matches `scipy.spatial.distance.braycurtis(u, v, w=None)`.
 *
 * @param u - First numeric vector
 * @param v - Second numeric vector
 * @param w - Optional non-negative weights
 * @returns Bray-Curtis dissimilarity (`NaN` when denominator is zero)
 */
export function braycurtis(u: DistanceVector, v: DistanceVector, w?: DistanceVector): number {
  const ua = validateNumericVector(u, 'braycurtis', 'u');
  const va = validateNumericVector(v, 'braycurtis', 'v');
  assertEqualVectorLength(ua.length, va.length, 'braycurtis');
  const wa = w !== undefined ? validateWeights(w, ua.length, 'braycurtis') : undefined;
  let num = 0;
  let den = 0;
  for (let i = 0; i < ua.length; i++) {
    const wi = wa === undefined ? 1 : wa[i];
    num += wi * Math.abs(ua[i] - va[i]);
    den += wi * Math.abs(ua[i] + va[i]);
  }
  return num / den;
}

/**
 * Computes the Canberra distance `sum_i w_i * |u_i - v_i| / (|u_i| + |v_i|)`,
 * treating `0 / 0` terms as `0`.
 *
 * Matches `scipy.spatial.distance.canberra(u, v, w=None)`.
 *
 * @param u - First numeric vector
 * @param v - Second numeric vector
 * @param w - Optional non-negative weights
 * @returns Canberra distance
 */
export function canberra(u: DistanceVector, v: DistanceVector, w?: DistanceVector): number {
  const ua = validateNumericVector(u, 'canberra', 'u');
  const va = validateNumericVector(v, 'canberra', 'v');
  assertEqualVectorLength(ua.length, va.length, 'canberra');
  const wa = w !== undefined ? validateWeights(w, ua.length, 'canberra') : undefined;
  let total = 0;
  for (let i = 0; i < ua.length; i++) {
    const num = Math.abs(ua[i] - va[i]);
    const den = Math.abs(ua[i]) + Math.abs(va[i]);
    const term = num / den;
    if (!Number.isNaN(term)) {
      total += wa === undefined ? term : wa[i] * term;
    }
  }
  return total;
}

/**
 * Computes the Dice dissimilarity `(c_TF + c_FT) / (2 * c_TT + c_TF + c_FT)`.
 *
 * Matches `scipy.spatial.distance.dice(u, v, w=None)`.
 *
 * @param u - First boolean or numeric vector
 * @param v - Second boolean or numeric vector
 * @param w - Optional non-negative weights
 * @returns Dice dissimilarity (`NaN` when both vectors are all zero)
 */
export function dice(
  u: BooleanOrNumericVector,
  v: BooleanOrNumericVector,
  w?: DistanceVector
): number {
  const uRes = validateBoolOrNumVector(u, 'dice', 'u');
  const vRes = validateBoolOrNumVector(v, 'dice', 'v');
  assertEqualVectorLength(uRes.values.length, vRes.values.length, 'dice');
  const wa = w !== undefined ? validateWeights(w, uRes.values.length, 'dice') : undefined;
  const { nft, ntf, ntt } = boolContingency(
    uRes.values,
    vRes.values,
    uRes.allBool && vRes.allBool,
    wa
  );
  return (ntf + nft) / (2 * ntt + ntf + nft);
}

/**
 * Computes the Rogers-Tanimoto dissimilarity `2 * (c_TF + c_FT) / (c_TT + c_FF + 2 * (c_TF + c_FT))`.
 *
 * Matches `scipy.spatial.distance.rogerstanimoto(u, v, w=None)`.
 *
 * @param u - First boolean or numeric vector
 * @param v - Second boolean or numeric vector
 * @param w - Optional non-negative weights
 * @returns Rogers-Tanimoto dissimilarity
 */
export function rogerstanimoto(
  u: BooleanOrNumericVector,
  v: BooleanOrNumericVector,
  w?: DistanceVector
): number {
  const uRes = validateBoolOrNumVector(u, 'rogerstanimoto', 'u');
  const vRes = validateBoolOrNumVector(v, 'rogerstanimoto', 'v');
  assertEqualVectorLength(uRes.values.length, vRes.values.length, 'rogerstanimoto');
  const wa = w !== undefined ? validateWeights(w, uRes.values.length, 'rogerstanimoto') : undefined;
  const { nff, nft, ntf, ntt } = boolContingency(
    uRes.values,
    vRes.values,
    uRes.allBool && vRes.allBool,
    wa
  );
  const r = 2 * (ntf + nft);
  return r / (ntt + nff + r);
}

/**
 * Computes the Russell-Rao dissimilarity `(n - c_TT) / n`.
 *
 * Matches `scipy.spatial.distance.russellrao(u, v, w=None)`.
 *
 * @param u - First boolean or numeric vector
 * @param v - Second boolean or numeric vector
 * @param w - Optional non-negative weights
 * @returns Russell-Rao dissimilarity
 */
export function russellrao(
  u: BooleanOrNumericVector,
  v: BooleanOrNumericVector,
  w?: DistanceVector
): number {
  const uRes = validateBoolOrNumVector(u, 'russellrao', 'u');
  const vRes = validateBoolOrNumVector(v, 'russellrao', 'v');
  assertEqualVectorLength(uRes.values.length, vRes.values.length, 'russellrao');
  const n = uRes.values.length;
  const wa = w !== undefined ? validateWeights(w, n, 'russellrao') : undefined;
  let ntt = 0;
  let total = 0;
  if (wa === undefined) {
    total = n;
    if (uRes.allBool && vRes.allBool) {
      for (let i = 0; i < n; i++) {
        if (uRes.values[i] !== 0 && vRes.values[i] !== 0) ntt += 1;
      }
    } else {
      for (let i = 0; i < n; i++) ntt += uRes.values[i] * vRes.values[i];
    }
  } else {
    for (let i = 0; i < n; i++) {
      total += wa[i];
      ntt += uRes.values[i] * vRes.values[i] * wa[i];
    }
  }
  return (total - ntt) / total;
}

/**
 * Computes the standardized Euclidean distance `sqrt(sum_i (u_i - v_i)^2 / V_i)`.
 *
 * Matches `scipy.spatial.distance.seuclidean(u, v, V)`.
 *
 * @param u - First numeric vector
 * @param v - Second numeric vector
 * @param V - Positive feature variance vector of the same length as `u` and `v`
 * @returns Standardized Euclidean distance
 */
export function seuclidean(u: DistanceVector, v: DistanceVector, V: DistanceVector): number {
  const ua = validateNumericVector(u, 'seuclidean', 'u');
  const va = validateNumericVector(v, 'seuclidean', 'v');
  const varVec = validateNumericVector(V, 'seuclidean', 'V');
  if (varVec.length !== ua.length || ua.length !== va.length) {
    throw new TypeError('seuclidean: V must be a 1-D array of the same dimension as u and v');
  }
  let sum = 0;
  for (let i = 0; i < ua.length; i++) {
    const diff = ua[i] - va[i];
    sum += (diff * diff) / varVec[i];
  }
  return Math.sqrt(sum);
}

/**
 * Computes the Sokal-Sneath dissimilarity `2 * (c_TF + c_FT) / (c_TT + 2 * (c_TF + c_FT))`.
 *
 * Matches `scipy.spatial.distance.sokalsneath(u, v, w=None)`. Throws a `RangeError`
 * when both vectors are entirely false/zero.
 *
 * @param u - First boolean or numeric vector
 * @param v - Second boolean or numeric vector
 * @param w - Optional non-negative weights
 * @returns Sokal-Sneath dissimilarity
 */
export function sokalsneath(
  u: BooleanOrNumericVector,
  v: BooleanOrNumericVector,
  w?: DistanceVector
): number {
  const uRes = validateBoolOrNumVector(u, 'sokalsneath', 'u');
  const vRes = validateBoolOrNumVector(v, 'sokalsneath', 'v');
  assertEqualVectorLength(uRes.values.length, vRes.values.length, 'sokalsneath');
  const wa = w !== undefined ? validateWeights(w, uRes.values.length, 'sokalsneath') : undefined;
  const { nft, ntf, ntt } = boolContingency(
    uRes.values,
    vRes.values,
    uRes.allBool && vRes.allBool,
    wa
  );
  const r = 2 * (ntf + nft);
  const denom = ntt + r;
  if (denom === 0) {
    throw new RangeError(
      'sokalsneath: Sokal-Sneath dissimilarity is not defined for vectors that are entirely false'
    );
  }
  return r / denom;
}

/**
 * Computes the Yule dissimilarity `2 * c_TF * c_FT / (c_TT * c_FF + c_TF * c_FT)`.
 *
 * Matches `scipy.spatial.distance.yule(u, v, w=None)`. Returns `0` when `c_TF * c_FT == 0`.
 *
 * @param u - First boolean or numeric vector
 * @param v - Second boolean or numeric vector
 * @param w - Optional non-negative weights
 * @returns Yule dissimilarity in `[0, 2]`
 */
export function yule(
  u: BooleanOrNumericVector,
  v: BooleanOrNumericVector,
  w?: DistanceVector
): number {
  const uRes = validateBoolOrNumVector(u, 'yule', 'u');
  const vRes = validateBoolOrNumVector(v, 'yule', 'v');
  assertEqualVectorLength(uRes.values.length, vRes.values.length, 'yule');
  const wa = w !== undefined ? validateWeights(w, uRes.values.length, 'yule') : undefined;
  const { nff, nft, ntf, ntt } = boolContingency(
    uRes.values,
    vRes.values,
    uRes.allBool && vRes.allBool,
    wa
  );
  const halfR = ntf * nft;
  if (halfR === 0) return 0;
  return (2 * halfR) / (ntt * nff + halfR);
}

/** Computes weighted Euclidean distance between equal-length arrays. */
function euclideanWeighted(
  u: readonly number[],
  v: readonly number[],
  w?: readonly number[]
): number {
  let sum = 0;
  for (let i = 0; i < u.length; i++) {
    const diff = u[i] - v[i];
    sum += w === undefined ? diff * diff : w[i] * diff * diff;
  }
  return Math.sqrt(sum);
}

/** Computes weighted cityblock (L1) distance, reusing `manhattanDistance` when unweighted. */
function cityblockWeighted(u: number[], v: number[], w?: readonly number[]): number {
  if (w === undefined) return manhattanDistance(u, v);
  let sum = 0;
  for (let i = 0; i < u.length; i++) sum += w[i] * Math.abs(u[i] - v[i]);
  return sum;
}

/** Computes weighted Chebyshev (L-inf) distance, reusing `chebyshevDistance` when unweighted. */
function chebyshevWeighted(u: number[], v: number[], w?: readonly number[]): number {
  if (w === undefined) return chebyshevDistance(u, v);
  let best = 0;
  for (let i = 0; i < u.length; i++) {
    if (w[i] === 0) continue;
    const d = Math.abs(u[i] - v[i]);
    if (Number.isNaN(d)) return NaN;
    if (d > best) best = d;
  }
  return best;
}

/** Computes weighted Minkowski distance, reusing `minkowskiDistance` when unweighted and `p >= 1`. */
function minkowskiWeighted(u: number[], v: number[], p: number, w?: readonly number[]): number {
  if (!(p > 0) && p !== Infinity) {
    throw new RangeError('minkowski: p must be positive');
  }
  if (p === Infinity) return chebyshevWeighted(u, v, w);
  if (w === undefined && p >= 1) return minkowskiDistance(u, v, p);
  let sum = 0;
  for (let i = 0; i < u.length; i++) {
    const d = Math.pow(Math.abs(u[i] - v[i]), p);
    sum += w === undefined ? d : w[i] * d;
  }
  return Math.pow(sum, 1 / p);
}

/** Computes Jensen-Shannon distance `sqrt((KL(p||m) + KL(q||m)) / 2)` on non-negative vectors. */
function jensenShannonDist(u: readonly number[], v: readonly number[]): number {
  let sumU = 0;
  let sumV = 0;
  for (let i = 0; i < u.length; i++) {
    sumU += u[i];
    sumV += v[i];
  }
  if (sumU <= 0 || sumV <= 0) return NaN;
  let left = 0;
  let right = 0;
  for (let i = 0; i < u.length; i++) {
    const pi = u[i] / sumU;
    const qi = v[i] / sumV;
    const mi = 0.5 * (pi + qi);
    if (pi > 0) left += pi * Math.log(pi / mi);
    if (qi > 0) right += qi * Math.log(qi / mi);
  }
  const js = 0.5 * (left + right);
  return js <= 0 ? 0 : Math.sqrt(js);
}

/** Computes average ranks (1-based) for MATLAB `'spearman'` pairwise distance. */
function averageRanks(x: readonly number[]): number[] {
  const n = x.length;
  const order = Array.from({ length: n }, (_, i) => i).sort((a, b) => x[a] - x[b]);
  const ranks = new Array<number>(n);
  let i = 0;
  while (i < n) {
    let j = i;
    while (j + 1 < n && x[order[j + 1]] === x[order[i]]) j++;
    const avg = (i + j) / 2 + 1;
    for (let k = i; k <= j; k++) ranks[order[k]] = avg;
    i = j + 1;
  }
  return ranks;
}

/**
 * Resolves a metric name or custom callback into a fast pairwise distance function.
 *
 * @param metric - Metric name or custom function
 * @param referenceData - Data rows used to compute default `V` (`seuclidean`) or `VI` (`mahalanobis`)
 * @param opts - Optional metric parameters (`p`, `w`, `V`, `VI`)
 * @param fnName - Calling function name for error messages
 * @returns Pairwise distance function `(u, v) => number`
 */
export function resolveDistanceMetric(
  metric: DistanceMetric,
  referenceData: readonly (readonly number[])[],
  opts: PairwiseDistanceOptions = {},
  fnName = 'pdist'
): (u: number[], v: number[]) => number {
  if (typeof metric === 'function') {
    return (u, v) => {
      const val = metric(u, v);
      if (typeof val !== 'number') {
        throw new TypeError(`${fnName}: custom metric must return a number`);
      }
      return val;
    };
  }
  if (typeof metric !== 'string') {
    throw new TypeError(`${fnName}: metric must be a metric name or function`);
  }
  const d = referenceData.length > 0 ? referenceData[0].length : 0;
  const w = opts.w !== undefined ? validateWeights(opts.w, d, fnName) : undefined;
  const key = metric.toLowerCase();
  switch (key) {
    case 'euclidean':
      return (u, v) => euclideanWeighted(u, v, w);
    case 'sqeuclidean':
      return (u, v) => sqeuclidean(u, v, w);
    case 'cityblock':
    case 'manhattan':
      return (u, v) => cityblockWeighted(u, v, w);
    case 'chebyshev':
    case 'chebychev':
      return (u, v) => chebyshevWeighted(u, v, w);
    case 'minkowski': {
      const p = opts.p ?? 2;
      if (typeof p !== 'number' || Number.isNaN(p) || p <= 0) {
        throw new RangeError(`${fnName}: minkowski p must be a positive number`);
      }
      return (u, v) => minkowskiWeighted(u, v, p, w);
    }
    case 'cosine':
      return (u, v) => cosine(u, v, w);
    case 'correlation':
      return (u, v) => correlation(u, v, w, true);
    case 'hamming':
      return (u, v) => hamming(u, v, w);
    case 'jaccard':
      return (u, v) => jaccard(u, v, w);
    case 'braycurtis':
      return (u, v) => braycurtis(u, v, w);
    case 'canberra':
      return (u, v) => canberra(u, v, w);
    case 'dice':
      return (u, v) => dice(u, v, w);
    case 'rogerstanimoto':
      return (u, v) => rogerstanimoto(u, v, w);
    case 'russellrao':
      return (u, v) => russellrao(u, v, w);
    case 'sokalsneath':
      return (u, v) => sokalsneath(u, v, w);
    case 'yule':
      return (u, v) => yule(u, v, w);
    case 'jensenshannon':
      return (u, v) => jensenShannonDist(u, v);
    case 'kulczynski1':
      return (u, v) => {
        const { nft, ntf, ntt } = boolContingency(u, v, false, w);
        return ntt / (ntf + nft);
      };
    case 'sokalmichener':
      return (u, v) => {
        const { nff, nft, ntf, ntt } = boolContingency(u, v, false, w);
        const r = 2 * (ntf + nft);
        return r / (ntt + nff + r);
      };
    case 'spearman':
      return (u, v) => correlation(averageRanks(u), averageRanks(v), w, true);
    case 'seuclidean': {
      const V =
        opts.V !== undefined
          ? validateNumericVector(opts.V, fnName, 'V')
          : columnVariances(referenceData, 1);
      if (V.length !== d) {
        throw new RangeError(`${fnName}: V must have length ${d} (got ${V.length})`);
      }
      return (u, v) => seuclidean(u, v, V);
    }
    case 'mahalanobis': {
      let vi: number[][];
      if (opts.VI !== undefined) {
        vi = validateSpatialMatrix(opts.VI, fnName, 'VI');
        if (vi.length !== d || vi[0].length !== d) {
          throw new RangeError(`${fnName}: VI must be a ${d}x${d} matrix`);
        }
      } else {
        if (referenceData.length <= d) {
          throw new RangeError(
            `${fnName}: mahalanobis requires more observations (${referenceData.length}) than dimensions (${d}) when VI is not supplied`
          );
        }
        vi = invertClusterSquareMatrix(sampleCovarianceMatrix(referenceData, 1), fnName);
      }
      return (u, v) => {
        const diff = new Array<number>(d);
        for (let i = 0; i < d; i++) diff[i] = u[i] - v[i];
        const q = quadForm(diff, vi);
        return q < 0 && q > -1e-14 ? 0 : Math.sqrt(q);
      };
    }
    default:
      throw new RangeError(`${fnName}: unknown distance metric '${metric}'`);
  }
}

/**
 * Computes pairwise distances between observations in an `m × n` matrix `X` and returns
 * them as a condensed 1-D vector of length `m * (m - 1) / 2` in row-major upper-triangular order.
 *
 * Matches `scipy.spatial.distance.pdist(X, metric='euclidean', **kwargs)` and MATLAB `pdist`.
 *
 * @param X - Observation matrix (`m × d`) where each row is an observation
 * @param metric - Metric name (default `'euclidean'`) or custom distance callback
 * @param opts - Optional metric parameters (`p`, `w`, `V`, `VI`)
 * @returns Condensed distance vector of length `m * (m - 1) / 2`
 */
export function pdist(
  X: readonly (readonly number[])[],
  metric: DistanceMetric = 'euclidean',
  opts: PairwiseDistanceOptions = {}
): number[] {
  const rows = validateSpatialMatrix(X, 'pdist', 'X');
  const m = rows.length;
  if (m < 2) return [];
  const distFn = resolveDistanceMetric(metric, rows, opts, 'pdist');
  const total = (m * (m - 1)) / 2;
  const out = new Array<number>(total);
  let k = 0;
  for (let i = 0; i < m - 1; i++) {
    const ui = rows[i];
    for (let j = i + 1; j < m; j++) {
      out[k++] = distFn(ui, rows[j]);
    }
  }
  return out;
}

/**
 * Computes pairwise distances between every row of `XA` (`mA × d`) and every row of `XB` (`mB × d`).
 *
 * Matches `scipy.spatial.distance.cdist(XA, XB, metric='euclidean', **kwargs)`.
 *
 * @param XA - First observation matrix (`mA × d`)
 * @param XB - Second observation matrix (`mB × d`)
 * @param metric - Metric name (default `'euclidean'`) or custom distance callback
 * @param opts - Optional metric parameters (`p`, `w`, `V`, `VI`)
 * @returns `mA × mB` distance matrix where entry `[i][j]` is `dist(XA[i], XB[j])`
 */
export function cdist(
  XA: readonly (readonly number[])[],
  XB: readonly (readonly number[])[],
  metric: DistanceMetric = 'euclidean',
  opts: PairwiseDistanceOptions = {}
): number[][] {
  const rowsA = validateSpatialMatrix(XA, 'cdist', 'XA');
  const rowsB = validateSpatialMatrix(XB, 'cdist', 'XB');
  const dA = rowsA[0].length;
  const dB = rowsB[0].length;
  if (dA !== dB) {
    throw new RangeError(`cdist: XA and XB must have the same number of columns (${dA} vs ${dB})`);
  }
  const combined =
    typeof metric === 'string' &&
    (metric.toLowerCase() === 'seuclidean' || metric.toLowerCase() === 'mahalanobis') &&
    opts.V === undefined &&
    opts.VI === undefined
      ? [...rowsA, ...rowsB]
      : rowsA;
  const distFn = resolveDistanceMetric(metric, combined, opts, 'cdist');
  const mA = rowsA.length;
  const mB = rowsB.length;
  const out = new Array<number[]>(mA);
  for (let i = 0; i < mA; i++) {
    const row = new Array<number>(mB);
    const ui = rowsA[i];
    for (let j = 0; j < mB; j++) {
      row[j] = distFn(ui, rowsB[j]);
    }
    out[i] = row;
  }
  return out;
}

/**
 * Validates whether `D` is a valid symmetric square distance matrix with zero diagonal.
 *
 * Matches `scipy.spatial.distance.is_valid_dm(D, tol=0.0, throw=False, name='D')`.
 *
 * @param D - Candidate square distance matrix
 * @param tol - Symmetry and diagonal tolerance (default `0`)
 * @param throwOnInvalid - If `true`, throw an error instead of returning `false`
 * @param name - Optional variable name used in error messages (default `'D'`)
 * @returns `true` if `D` is a valid distance matrix, otherwise `false`
 */
export function isValidDm(
  D: unknown,
  tol = 0,
  throwOnInvalid = false,
  name: string | null = 'D'
): boolean {
  const label = name ? `'${name}' ` : '';
  try {
    if (!Array.isArray(D)) {
      throw new RangeError(`Distance matrix ${label}must have shape=2 (i.e. be two-dimensional).`);
    }
    const n = D.length;
    if (n === 0) {
      return true;
    }
    const rows = new Array<number[]>(n);
    for (let i = 0; i < n; i++) {
      const raw: unknown = D[i];
      if (!isArrayLike1D(raw)) {
        throw new RangeError(
          `Distance matrix ${label}must have shape=2 (i.e. be two-dimensional).`
        );
      }
      if (raw.length !== n) {
        throw new RangeError(`Distance matrix ${label}must be square (n by n).`);
      }
      const row = new Array<number>(n);
      for (let j = 0; j < n; j++) {
        const val = raw[j];
        if (typeof val !== 'number') {
          throw new TypeError(`Distance matrix ${label}must contain numeric values.`);
        }
        row[j] = val;
      }
      rows[i] = row;
    }
    if (tol === 0) {
      for (let i = 0; i < n; i++) {
        if (rows[i][i] !== 0) {
          throw new RangeError(`Distance matrix ${label}diagonal must be zero.`);
        }
        for (let j = i + 1; j < n; j++) {
          if (rows[i][j] !== rows[j][i]) {
            throw new RangeError(`Distance matrix ${label}must be symmetric.`);
          }
        }
      }
    } else if (tol !== Infinity) {
      for (let i = 0; i < n; i++) {
        if (!(Math.abs(rows[i][i]) <= tol)) {
          throw new RangeError(
            `Distance matrix ${label}diagonal must be close to zero within tolerance ${tol}.`
          );
        }
        for (let j = i + 1; j < n; j++) {
          if (!(Math.abs(rows[i][j] - rows[j][i]) <= tol)) {
            throw new RangeError(
              `Distance matrix ${label}must be symmetric within tolerance ${tol}.`
            );
          }
        }
      }
    }
  } catch (err) {
    if (throwOnInvalid) throw err;
    return false;
  }
  return true;
}

/**
 * Validates whether `y` is a valid 1-D condensed distance vector of length `n * (n - 1) / 2`.
 *
 * Matches `scipy.spatial.distance.is_valid_y(y, warning=False, throw=False, name=None)`.
 *
 * @param y - Candidate condensed distance vector
 * @param throwOnInvalid - If `true`, throw an error instead of returning `false`
 * @param name - Optional variable name used in error messages
 * @returns `true` if `y` has valid condensed distance shape, otherwise `false`
 */
export function isValidY(y: unknown, throwOnInvalid = false, name?: string | null): boolean {
  const label = name ? `'${name}' ` : '';
  try {
    if (!isArrayLike1D(y)) {
      throw new RangeError(
        `Condensed distance matrix ${label}must have shape=1 (i.e. be one-dimensional).`
      );
    }
    const len = y.length;
    for (let i = 0; i < len; i++) {
      if (typeof y[i] !== 'number') {
        throw new TypeError(`Condensed distance matrix ${label}must contain numeric values.`);
      }
    }
    const d = Math.ceil(Math.sqrt(len * 2));
    if ((d * (d - 1)) / 2 !== len) {
      throw new RangeError(
        `Length ${len} of condensed distance matrix ${label}must be a binomial coefficient n*(n-1)/2.`
      );
    }
  } catch (err) {
    if (throwOnInvalid) throw err;
    return false;
  }
  return true;
}

/**
 * Returns the number of original observations represented by a square distance matrix `D`.
 *
 * Matches `scipy.spatial.distance.num_obs_dm(d)`.
 *
 * @param D - Square distance matrix (`n × n`)
 * @returns Number of observations `n`
 */
export function numObsDm(D: readonly (readonly number[])[]): number {
  isValidDm(D, Infinity, true, 'D');
  return D.length;
}

/**
 * Returns the number of original observations represented by a condensed distance vector `y`.
 *
 * Matches `scipy.spatial.distance.num_obs_y(Y)`.
 *
 * @param y - Non-empty condensed distance vector of length `n * (n - 1) / 2`
 * @returns Number of observations `n` (`n >= 2`)
 */
export function numObsY(y: DistanceVector): number {
  isValidY(y, true, 'Y');
  const k = y.length;
  if (k === 0) {
    throw new RangeError(
      'numObsY: the number of observations cannot be determined on an empty distance matrix'
    );
  }
  return Math.ceil(Math.sqrt(k * 2));
}

/**
 * Converts a condensed distance vector into a redundant square symmetric distance matrix,
 * or converts a square symmetric distance matrix into a condensed distance vector.
 *
 * Matches `scipy.spatial.distance.squareform(X, force='no', checks=True)` and MATLAB `squareform`.
 *
 * @param X - 1-D condensed distance vector or 2-D square distance matrix
 * @param force - Optional direction enforcement: `'no'` (default), `'tomatrix'`, or `'tovector'`
 * @param checks - Whether to validate symmetry and zero diagonal on 2-D inputs (default `true`)
 * @returns Square `n × n` matrix when `X` is 1-D, or condensed vector of length `n*(n-1)/2` when `X` is 2-D
 */
export function squareform(
  X: DistanceVector,
  force?: 'no' | 'tomatrix',
  checks?: boolean
): number[][];
export function squareform(
  X: readonly (readonly number[])[],
  force?: 'no' | 'tovector',
  checks?: boolean
): number[];
export function squareform(
  X: DistanceVector | readonly (readonly number[])[],
  force?: SquareformForce,
  checks?: boolean
): number[] | number[][];
export function squareform(
  X: DistanceVector | readonly (readonly number[])[],
  force: SquareformForce = 'no',
  checks = true
): number[] | number[][] {
  if (typeof force !== 'string') {
    throw new TypeError('squareform: force must be a string');
  }
  const mode = force.toLowerCase();
  if (mode !== 'no' && mode !== 'tomatrix' && mode !== 'tovector') {
    throw new RangeError(`squareform: force must be 'no', 'tomatrix', or 'tovector'`);
  }
  if (!isArrayLike1D(X)) {
    throw new TypeError('squareform: X must be a 1-D distance vector or 2-D distance matrix');
  }

  const is2D = Array.isArray(X) && X.length > 0 && isArrayLike1D(X[0]);

  if (mode === 'tomatrix' && is2D) {
    throw new RangeError("squareform: forcing 'tomatrix' but input X is not a distance vector");
  }
  if (mode === 'tovector' && !is2D) {
    throw new RangeError("squareform: forcing 'tovector' but input X is not a distance matrix");
  }

  if (!is2D) {
    const vec = validateNumericVector(X, 'squareform', 'X');
    const len = vec.length;
    if (len === 0) return [[0]];
    const d = Math.ceil(Math.sqrt(len * 2));
    if (d * (d - 1) !== len * 2) {
      throw new RangeError(
        'squareform: incompatible vector size; length must be n*(n-1)/2 for some integer n >= 2'
      );
    }
    const mat = Array.from({ length: d }, () => new Array<number>(d).fill(0));
    let k = 0;
    for (let i = 0; i < d - 1; i++) {
      for (let j = i + 1; j < d; j++) {
        const val = vec[k++];
        mat[i][j] = val;
        mat[j][i] = val;
      }
    }
    return mat;
  }

  const mat = validateSpatialMatrix(X, 'squareform', 'X');
  const d = mat.length;
  if (d > 0 && mat[0].length !== d) {
    throw new RangeError('squareform: the matrix argument must be square');
  }
  if (checks) {
    isValidDm(mat, 0, true, 'X');
  }
  if (d <= 1) return [];
  const out = new Array<number>((d * (d - 1)) / 2);
  let k = 0;
  for (let i = 0; i < d - 1; i++) {
    for (let j = i + 1; j < d; j++) {
      out[k++] = mat[i][j];
    }
  }
  return out;
}

/**
 * Computes the directed Hausdorff distance between two N-dimensional finite point sets `u` and `v`,
 * returning both the distance and the realizing row indices `(index1, index2)`.
 *
 * Uses the exact early-break algorithm of Taha & Hanbury (2015), matching
 * `scipy.spatial.distance.directed_hausdorff(u, v, seed=0)`.
 *
 * @param u - First point cloud (`M × D`)
 * @param v - Second point cloud (`N × D`)
 * @param seed - Optional random seed for point-order shuffling (`0` by default; `null` disables shuffling)
 * @returns Object `{ distance, index1, index2 }`
 */
export function directedHausdorff(
  u: readonly (readonly number[])[],
  v: readonly (readonly number[])[],
  seed: SpatialSeed | null = 0
): DirectedHausdorffResult {
  const uRows = validateSpatialMatrix(u, 'directedHausdorff', 'u');
  const vRows = validateSpatialMatrix(v, 'directedHausdorff', 'v');
  assertFiniteMatrix(uRows, 'directedHausdorff', 'u');
  assertFiniteMatrix(vRows, 'directedHausdorff', 'v');
  const d = uRows[0].length;
  if (vRows[0].length !== d) {
    throw new RangeError('directedHausdorff: u and v need to have the same number of columns');
  }

  const m = uRows.length;
  const n = vRows.length;
  const uOrder = Array.from({ length: m }, (_, i) => i);
  const vOrder = Array.from({ length: n }, (_, j) => j);
  if (seed !== null) {
    const rng = makeSpatialRng(seed);
    shuffleInPlace(uOrder, rng);
    shuffleInPlace(vOrder, rng);
  }

  let cmax = 0;
  let bestI = uOrder[0];
  let bestJ = vOrder[0];
  let initialized = false;

  for (let oi = 0; oi < m; oi++) {
    const i = uOrder[oi];
    const ui = uRows[i];
    let cmin = Infinity;
    let minJ = vOrder[0];
    let brokeEarly = false;

    for (let oj = 0; oj < n; oj++) {
      const j = vOrder[oj];
      const vj = vRows[j];
      let d2 = 0;
      for (let k = 0; k < d; k++) {
        const diff = ui[k] - vj[k];
        d2 += diff * diff;
      }
      if (initialized && d2 < cmax) {
        brokeEarly = true;
        break;
      }
      if (d2 < cmin) {
        cmin = d2;
        minJ = j;
      }
    }

    if (!brokeEarly && (!initialized || cmin > cmax)) {
      cmax = cmin;
      bestI = i;
      bestJ = minJ;
      initialized = true;
    }
  }

  return {
    distance: Math.sqrt(cmax),
    index1: bestI,
    index2: bestJ,
  };
}
