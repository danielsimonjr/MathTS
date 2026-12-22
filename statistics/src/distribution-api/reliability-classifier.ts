import { type f64 } from '../families/types.js';
import { logSumExpArray } from '../families/family-core/tail-math.js';

/** Coherent reliability system descriptor for {@link birnbaumImportance}. */
export type ReliabilitySystem =
  | ((reliabilities: readonly f64[]) => f64)
  | { readonly type: 'series' }
  | { readonly type: 'parallel' }
  | { readonly type: 'kOutOfN'; readonly k: number };

/** Compute exact reliability of a k-out-of-n system via dynamic programming in O(n * k). */
function kOutOfNReliability(probs: readonly f64[], k: number): f64 {
  const n = probs.length;
  if (k <= 0) return 1;
  if (k > n) return 0;
  // dp[j] = probability that at least j components work
  const dp = new Float64Array(k + 1);
  dp[0] = 1;
  for (let i = 0; i < n; i++) {
    const p = probs[i];
    const q = 1 - p;
    for (let j = Math.min(i + 1, k); j >= 1; j--) {
      dp[j] = dp[j] * q + dp[j - 1] * p;
    }
  }
  return dp[k];
}

function evalSystemReliability(system: ReliabilitySystem, probs: readonly f64[]): f64 {
  if (typeof system === 'function') return system(probs);
  switch (system.type) {
    case 'series': {
      let r = 1;
      for (let i = 0; i < probs.length; i++) r *= probs[i];
      return r;
    }
    case 'parallel': {
      let fail = 1;
      for (let i = 0; i < probs.length; i++) fail *= 1 - probs[i];
      return 1 - fail;
    }
    case 'kOutOfN':
      return kOutOfNReliability(probs, system.k);
    default: {
      const exhaustive: never = system;
      throw new TypeError(`birnbaumImportance: unknown system type "${String(exhaustive)}"`);
    }
  }
}

/**
 * Compute Birnbaum reliability importance `I_B(i) = R(1_i, p_{-i}) - R(0_i, p_{-i})` for a
 * coherent system (Wolfram `BirnbaumImportance`).
 *
 * Accepts either a custom system reliability function `R(p)` or a built-in structure descriptor
 * (`{ type: 'series' }`, `{ type: 'parallel' }`, `{ type: 'kOutOfN', k }`).
 *
 * @param system - Reliability function `R(p)` or built-in system descriptor
 * @param reliabilities - Component reliabilities `p_i in [0, 1]`
 * @param componentIndex - Optional 0-based component index (returns single number if provided, else all components)
 */
export function birnbaumImportance(
  system: ReliabilitySystem,
  reliabilities: readonly f64[],
  componentIndex: number
): f64;
export function birnbaumImportance(system: ReliabilitySystem, reliabilities: readonly f64[]): f64[];
export function birnbaumImportance(
  system: ReliabilitySystem,
  reliabilities: readonly f64[],
  componentIndex?: number
): f64 | f64[] {
  if (!Array.isArray(reliabilities) || reliabilities.length === 0) {
    throw new RangeError('birnbaumImportance: reliabilities must be a non-empty array');
  }
  const m = reliabilities.length;
  for (let i = 0; i < m; i++) {
    const p = reliabilities[i];
    if (typeof p !== 'number' || Number.isNaN(p) || p < 0 || p > 1) {
      throw new RangeError(`birnbaumImportance: reliabilities[${i}] must be in [0, 1] (got ${p})`);
    }
  }

  const importanceAt = (idx: number): f64 => {
    const up = reliabilities.slice();
    const down = reliabilities.slice();
    up[idx] = 1;
    down[idx] = 0;
    return evalSystemReliability(system, up) - evalSystemReliability(system, down);
  };

  if (componentIndex !== undefined) {
    if (!Number.isInteger(componentIndex) || componentIndex < 0 || componentIndex >= m) {
      throw new RangeError(
        `birnbaumImportance: componentIndex must be an integer in [0, ${m - 1}] (got ${componentIndex})`
      );
    }
    return importanceAt(componentIndex);
  }
  return Array.from({ length: m }, (_, i) => importanceAt(i));
}

/** Classification algorithm supported by {@link trainClassifier} / {@link ClassifierFunction}. */
export type ClassifierMethod = 'naiveBayes' | 'lda' | 'knn';

/** Training options for {@link trainClassifier}. */
export interface TrainClassifierOptions {
  /** Classifier model: `'naiveBayes'` (default), `'lda'`, or `'knn'`. */
  method?: ClassifierMethod;
  /** Number of neighbors for `'knn'` (default `5`). */
  k?: number;
  /** Variance smoothing / diagonal regularization (default `1e-9`). */
  regularization?: f64;
}

interface InternalClassifierModel {
  readonly method: ClassifierMethod;
  readonly classes: readonly string[];
  readonly featureCount: number;
  logScoreVector: (x: readonly f64[]) => f64[];
}

/**
 * Trained statistical classifier object (Wolfram `ClassifierFunction`), supporting point
 * predictions, posterior class probabilities, log-probabilities, top-k predictions, and accuracy.
 */
export class ClassifierFunction {
  /** Classifier family name. */
  readonly method: ClassifierMethod;
  /** Distinct class labels in deterministic order. */
  readonly classes: readonly string[];
  /** Number of input features expected per observation. */
  readonly featureCount: number;
  private readonly _logScoreVector: (x: readonly f64[]) => f64[];

  constructor(model: InternalClassifierModel) {
    this.method = model.method;
    this.classes = model.classes;
    this.featureCount = model.featureCount;
    this._logScoreVector = model.logScoreVector;
  }

  private _checkFeature(x: readonly f64[]): void {
    if (!Array.isArray(x) || x.length !== this.featureCount) {
      throw new RangeError(
        `ClassifierFunction: expected feature vector of length ${this.featureCount}`
      );
    }
    for (let i = 0; i < x.length; i++) {
      if (typeof x[i] !== 'number' || !Number.isFinite(x[i])) {
        throw new RangeError(`ClassifierFunction: feature[${i}] must be a finite number`);
      }
    }
  }

  /** Return log posterior probabilities `ln P(Y = c | x)` for every class `c`. */
  logProbabilities(x: readonly f64[]): Record<string, f64> {
    this._checkFeature(x);
    const raw = this._logScoreVector(x);
    const lse = logSumExpArray(raw);
    const out: Record<string, f64> = {};
    for (let i = 0; i < this.classes.length; i++) {
      out[this.classes[i]] = raw[i] - lse;
    }
    return out;
  }

  /** Return posterior probabilities `P(Y = c | x)` summing to 1 for every class `c`. */
  probabilities(x: readonly f64[]): Record<string, f64> {
    const logProbs = this.logProbabilities(x);
    const out: Record<string, f64> = {};
    for (let i = 0; i < this.classes.length; i++) {
      const c = this.classes[i];
      out[c] = Math.exp(logProbs[c]);
    }
    return out;
  }

  /** Predict the maximum-a-posteriori class label for feature vector `x`. */
  predict(x: readonly f64[]): string {
    this._checkFeature(x);
    const scores = this._logScoreVector(x);
    let bestIdx = 0;
    let bestVal = scores[0];
    for (let i = 1; i < scores.length; i++) {
      if (scores[i] > bestVal) {
        bestVal = scores[i];
        bestIdx = i;
      }
    }
    return this.classes[bestIdx];
  }

  /** Return the top `k` `(label, probability)` pairs sorted descending by posterior probability. */
  topProbabilities(x: readonly f64[], k = 3): Array<{ label: string; probability: f64 }> {
    const probs = this.probabilities(x);
    return this.classes
      .map((label) => ({ label, probability: probs[label] }))
      .sort((a, b) => b.probability - a.probability)
      .slice(0, Math.max(0, Math.min(k, this.classes.length)));
  }

  /** Evaluate classification accuracy on a labeled test set. */
  accuracy(features: readonly (readonly f64[])[], labels: readonly (string | number)[]): f64 {
    if (features.length === 0 || features.length !== labels.length) {
      throw new RangeError(
        'ClassifierFunction.accuracy: features and labels must be non-empty and equal length'
      );
    }
    let correct = 0;
    for (let i = 0; i < features.length; i++) {
      if (this.predict(features[i]) === String(labels[i])) correct++;
    }
    return correct / features.length;
  }
}

/** Invert a small symmetric positive-definite matrix via Gauss-Jordan elimination. */
function invertSPD(mat: f64[][]): f64[][] {
  const d = mat.length;
  const aug: f64[][] = Array.from({ length: d }, (_, i) => [
    ...mat[i],
    ...Array.from({ length: d }, (__, j) => (i === j ? 1 : 0)),
  ]);
  for (let col = 0; col < d; col++) {
    let pivotRow = col;
    let pivotAbs = Math.abs(aug[col][col]);
    for (let r = col + 1; r < d; r++) {
      const a = Math.abs(aug[r][col]);
      if (a > pivotAbs) {
        pivotAbs = a;
        pivotRow = r;
      }
    }
    if (pivotRow !== col) {
      const tmp = aug[col];
      aug[col] = aug[pivotRow];
      aug[pivotRow] = tmp;
    }
    const diag = aug[col][col];
    for (let j = col; j < 2 * d; j++) aug[col][j] /= diag;
    for (let r = 0; r < d; r++) {
      if (r === col) continue;
      const f = aug[r][col];
      for (let j = col; j < 2 * d; j++) aug[r][j] -= f * aug[col][j];
    }
  }
  return aug.map((row) => row.slice(d));
}

/**
 * Train a statistical {@link ClassifierFunction} from labeled feature vectors (Wolfram `Classify` /
 * `ClassifierFunction`), supporting Gaussian Naive Bayes, Linear Discriminant Analysis (LDA),
 * and k-Nearest Neighbors (kNN).
 *
 * @param features - Training feature matrix (`n x d`)
 * @param labels - Class labels (length `n`)
 * @param opts - Optional `{ method: 'naiveBayes' | 'lda' | 'knn', k, regularization }`
 * @returns Trained {@link ClassifierFunction}
 */
export function trainClassifier(
  features: readonly (readonly f64[])[],
  labels: readonly (string | number)[],
  opts: TrainClassifierOptions = {}
): ClassifierFunction {
  if (!Array.isArray(features) || features.length === 0) {
    throw new RangeError('trainClassifier: features must be a non-empty 2-D array');
  }
  if (!Array.isArray(labels) || labels.length !== features.length) {
    throw new RangeError('trainClassifier: features and labels must have the same length');
  }
  const n = features.length;
  const d = features[0].length;
  if (!Array.isArray(features[0]) || d === 0) {
    throw new RangeError('trainClassifier: feature vectors must be non-empty');
  }
  for (let i = 0; i < n; i++) {
    if (!Array.isArray(features[i]) || features[i].length !== d) {
      throw new RangeError(`trainClassifier: features[${i}] must have length ${d}`);
    }
    for (let j = 0; j < d; j++) {
      if (typeof features[i][j] !== 'number' || !Number.isFinite(features[i][j])) {
        throw new RangeError(`trainClassifier: features[${i}][${j}] must be a finite number`);
      }
    }
  }

  const method = opts.method ?? 'naiveBayes';
  const reg = opts.regularization ?? 1e-9;
  const strLabels = labels.map((l) => String(l));
  const classIndices = new Map<string, number[]>();
  for (let i = 0; i < n; i++) {
    const lbl = strLabels[i];
    const bucket = classIndices.get(lbl);
    if (bucket) bucket.push(i);
    else classIndices.set(lbl, [i]);
  }
  const classes = Array.from(classIndices.keys()).sort();
  const numClasses = classes.length;

  if (method === 'naiveBayes') {
    const logPriors = new Float64Array(numClasses);
    const means: f64[][] = [];
    const vars: f64[][] = [];
    for (let c = 0; c < numClasses; c++) {
      const idxs = classIndices.get(classes[c])!;
      logPriors[c] = Math.log(idxs.length / n);
      const mu = new Array<f64>(d).fill(0);
      for (const idx of idxs) {
        for (let j = 0; j < d; j++) mu[j] += features[idx][j];
      }
      for (let j = 0; j < d; j++) mu[j] /= idxs.length;
      const v = new Array<f64>(d).fill(0);
      for (const idx of idxs) {
        for (let j = 0; j < d; j++) {
          const diff = features[idx][j] - mu[j];
          v[j] += diff * diff;
        }
      }
      for (let j = 0; j < d; j++) v[j] = v[j] / idxs.length + reg;
      means.push(mu);
      vars.push(v);
    }

    return new ClassifierFunction({
      method,
      classes,
      featureCount: d,
      logScoreVector: (x) =>
        classes.map((_, c) => {
          let s = logPriors[c];
          for (let j = 0; j < d; j++) {
            const diff = x[j] - means[c][j];
            s -= 0.5 * (Math.log(2 * Math.PI * vars[c][j]) + (diff * diff) / vars[c][j]);
          }
          return s;
        }),
    });
  }

  if (method === 'lda') {
    const logPriors = new Float64Array(numClasses);
    const means: f64[][] = [];
    const pooled: f64[][] = Array.from({ length: d }, () => new Array<f64>(d).fill(0));
    for (let c = 0; c < numClasses; c++) {
      const idxs = classIndices.get(classes[c])!;
      logPriors[c] = Math.log(idxs.length / n);
      const mu = new Array<f64>(d).fill(0);
      for (const idx of idxs) {
        for (let j = 0; j < d; j++) mu[j] += features[idx][j];
      }
      for (let j = 0; j < d; j++) mu[j] /= idxs.length;
      means.push(mu);
      for (const idx of idxs) {
        for (let a = 0; a < d; a++) {
          const da = features[idx][a] - mu[a];
          for (let b = 0; b < d; b++) {
            pooled[a][b] += da * (features[idx][b] - mu[b]);
          }
        }
      }
    }
    const denom = Math.max(1, n - numClasses);
    for (let a = 0; a < d; a++) {
      for (let b = 0; b < d; b++) pooled[a][b] /= denom;
      pooled[a][a] += reg;
    }
    const prec = invertSPD(pooled);

    // Precompute linear weights w_c = prec * mu_c and intercepts b_c = -0.5 * mu_c^T w_c + log prior
    const weights: f64[][] = [];
    const intercepts = new Float64Array(numClasses);
    for (let c = 0; c < numClasses; c++) {
      const w = new Array<f64>(d).fill(0);
      let quad = 0;
      for (let a = 0; a < d; a++) {
        let s = 0;
        for (let b = 0; b < d; b++) s += prec[a][b] * means[c][b];
        w[a] = s;
        quad += means[c][a] * s;
      }
      weights.push(w);
      intercepts[c] = logPriors[c] - 0.5 * quad;
    }

    return new ClassifierFunction({
      method,
      classes,
      featureCount: d,
      logScoreVector: (x) =>
        classes.map((_, c) => {
          let s = intercepts[c];
          for (let j = 0; j < d; j++) s += weights[c][j] * x[j];
          return s;
        }),
    });
  }

  if (method === 'knn') {
    const k = opts.k ?? Math.min(5, n);
    if (!Number.isInteger(k) || k < 1 || k > n) {
      throw new RangeError(`trainClassifier: k must be an integer in [1, ${n}] (got ${k})`);
    }
    const trainX = features.map((row) => row.slice());
    const classToIdx = new Map<string, number>();
    classes.forEach((c, idx) => classToIdx.set(c, idx));
    const trainY = strLabels.map((lbl) => classToIdx.get(lbl)!);

    return new ClassifierFunction({
      method,
      classes,
      featureCount: d,
      logScoreVector: (x) => {
        const dists = trainX.map((row, idx) => {
          let sq = 0;
          for (let j = 0; j < d; j++) {
            const diff = x[j] - row[j];
            sq += diff * diff;
          }
          return { sq, c: trainY[idx] };
        });
        dists.sort((a, b) => a.sq - b.sq);
        const counts = new Float64Array(numClasses);
        for (let i = 0; i < k; i++) counts[dists[i].c] += 1;
        return Array.from(counts, (cnt) => (cnt > 0 ? Math.log(cnt / k) : -Infinity));
      },
    });
  }

  throw new TypeError(`trainClassifier: unknown method "${String(method)}"`);
}
