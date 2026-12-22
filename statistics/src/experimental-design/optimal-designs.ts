/**
 * Optimal experimental designs: candidate generation, row exchange, coordinate exchange,
 * design augmentation, fixed-covariate D-optimal designs, and multi-criterion optimal DOE
 * (MATLAB `candgen`, `candexch`, `rowexch`, `cordexch`, `daugment`, `dcovary`, `optimalDOE`).
 */
import {
  assertFiniteMatrix2D,
  assertDoePositiveInt,
  buildModelMatrix,
  computeXtX,
  evaluateModelRow,
  expandModelTerms,
  logDetSPD,
  matVecMul,
  makeInternalRng,
  tryInvertMatrix,
  type DoeModelSpec,
  type DoeSeed,
} from './helpers.js';
import { ff2n, fullfact } from './factorial-designs.js';
import { ccdesign } from './response-surface.js';

/** Result of {@link candgen}. */
export interface CandGenResult {
  /** Model matrix `X` (`M x p`) evaluated at the candidate points. */
  modelMatrix: number[][];
  /** Candidate factor settings `C` (`M x numFactors`). */
  candidates: number[][];
}

/** Options for {@link candgen}. */
export interface CandGenOptions {
  /** Optional `[low, high]` bounds per factor (defaults to `[-1, 1]` for every factor). */
  bounds?: readonly [number, number][];
  /** Optional number of levels per factor (scalar or length-`numFactors` array). */
  levels?: number | readonly number[];
}

/**
 * Generate a candidate point set `candidates` and corresponding model matrix `modelMatrix`
 * for optimal experimental design (MATLAB `candgen`).
 *
 * @param numFactors - Number of design factors (`>= 1`)
 * @param model - Model specification (`'linear'`, `'interaction'`, `'purequadratic'`,
 *   `'quadratic'`, `'constant'`, or an explicit term-exponent matrix). Defaults to `'linear'`.
 * @param opts - Optional factor `bounds` and grid `levels`
 * @returns `{ modelMatrix, candidates }`
 */
export function candgen(
  numFactors: number,
  model: DoeModelSpec = 'linear',
  opts?: CandGenOptions
): CandGenResult {
  const k = assertDoePositiveInt('candgen', 'numFactors', numFactors, 15);
  const terms = expandModelTerms('candgen', k, model);
  let maxDeg = 1;
  for (const row of terms) {
    for (const e of row) {
      if (e > maxDeg) maxDeg = e;
    }
  }

  let candidates: number[][];
  if (opts?.levels !== undefined) {
    const levelCounts = Array.isArray(opts.levels)
      ? opts.levels.map((lv, j) => assertDoePositiveInt('candgen', `levels[${j}]`, lv))
      : new Array<number>(k).fill(assertDoePositiveInt('candgen', 'levels', opts.levels));
    if (levelCounts.length !== k) {
      throw new RangeError(`candgen: levels array length (${levelCounts.length}) must equal ${k}`);
    }
    candidates = fullfact(levelCounts, { coded: true });
  } else if (maxDeg <= 1) {
    if (k <= 10) {
      candidates = ff2n(k, { coded: true });
    } else {
      // For high k, use a compact vertex + axial candidate pool.
      candidates = ccdesign(k, { type: 'faced', center: 1, fraction: Math.max(0, k - 7) });
    }
  } else if (k <= 5 && maxDeg === 2) {
    candidates = fullfact(new Array<number>(k).fill(3), { coded: true });
  } else if (k <= 4 && maxDeg >= 3) {
    const lv = Math.min(maxDeg + 1, 5);
    candidates = fullfact(new Array<number>(k).fill(lv), { coded: true });
  } else {
    candidates = ccdesign(k, { type: 'faced', center: 1, fraction: Math.max(0, k - 6) });
  }

  if (opts?.bounds !== undefined) {
    if (!Array.isArray(opts.bounds) || opts.bounds.length !== k) {
      throw new RangeError(`candgen: bounds must have length ${k}`);
    }
    candidates = candidates.map((row) =>
      row.map((v, j) => {
        const pair = opts.bounds![j];
        if (
          !Array.isArray(pair) ||
          pair.length !== 2 ||
          typeof pair[0] !== 'number' ||
          typeof pair[1] !== 'number' ||
          !Number.isFinite(pair[0]) ||
          !Number.isFinite(pair[1])
        ) {
          throw new RangeError(
            `candgen: bounds[${j}] must be a [low, high] pair of finite numbers`
          );
        }
        return 0.5 * (pair[0] + pair[1]) + 0.5 * (pair[1] - pair[0]) * v;
      })
    );
  }

  const modelMatrix = candidates.map((row) => evaluateModelRow(row, terms));
  return { modelMatrix, candidates };
}

/** Options for {@link candexch}. */
export interface CandExchOptions {
  /** Number of random starting designs to try (default `5`). */
  tries?: number;
  /** Maximum exchange passes per restart (default `50`). */
  maxIter?: number;
  /** Optional initial 0-based row indices (length `numRuns`). */
  start?: readonly number[];
  /** Deterministic seed for random restarts. */
  seed?: DoeSeed;
}

/** Result of {@link candexch}. */
export interface CandExchResult {
  /** Selected 0-based row indices into `fxcand` (length `numRuns`). */
  rowIndices: number[];
  /** Selected rows of the model matrix (`numRuns x p`). */
  modelMatrix: number[][];
  /** Natural log determinant `log(det(X^T X))` of the selected design. */
  logDet: number;
  /** Normalized D-efficiency `det(X^T X)^(1/p) / numRuns`. */
  dEfficiency: number;
}

/**
 * Select a D-optimal subset of `numRuns` rows (with replacement) from a candidate model matrix
 * `fxcand` via the Fedorov row-exchange algorithm (MATLAB `candexch`).
 *
 * @param fxcand - Candidate model matrix (`M x p`)
 * @param numRuns - Number of runs to select (`>= p`)
 * @param opts - Optional `{ tries, maxIter, start, seed }`
 * @returns `{ rowIndices, modelMatrix, logDet, dEfficiency }`
 */
export function candexch(
  fxcand: readonly (readonly number[])[],
  numRuns: number,
  opts?: CandExchOptions
): CandExchResult {
  const cand = assertFiniteMatrix2D('candexch', 'fxcand', fxcand, 1, 1);
  const M = cand.length;
  const p = cand[0].length;
  const nRuns = assertDoePositiveInt('candexch', 'numRuns', numRuns);
  if (nRuns < p) {
    throw new RangeError(
      `candexch: numRuns (${nRuns}) must be at least the number of model terms (${p})`
    );
  }
  const tries =
    opts?.tries === undefined ? 5 : assertDoePositiveInt('candexch', 'tries', opts.tries);
  const maxIter =
    opts?.maxIter === undefined ? 50 : assertDoePositiveInt('candexch', 'maxIter', opts.maxIter);

  let startRows: number[] | null = null;
  if (opts?.start !== undefined) {
    if (!Array.isArray(opts.start) || opts.start.length !== nRuns) {
      throw new RangeError(`candexch: start must be an array of ${nRuns} candidate indices`);
    }
    startRows = opts.start.map((idx, pos) => {
      if (typeof idx !== 'number' || !Number.isInteger(idx) || idx < 0 || idx >= M) {
        throw new RangeError(`candexch: start[${pos}] = ${String(idx)} out of range [0, ${M - 1}]`);
      }
      return idx;
    });
  }

  const rng = makeInternalRng('candexch', opts?.seed);

  let bestIndices: number[] | null = null;
  let bestLogDet = -Infinity;

  const totalTries = startRows !== null ? Math.max(1, tries) : tries;

  for (let t = 0; t < totalTries; t++) {
    const indices =
      t === 0 && startRows !== null
        ? startRows.slice()
        : Array.from({ length: nRuns }, () => rng.nextInt(M));

    const X = indices.map((idx) => cand[idx]);
    // Regularized start ensures nonsingular M^{-1} even if the random seed happens to be rank-deficient.
    let reg = 1e-6;
    let gram = computeXtX(X);
    let inv = tryInvertMatrix(gram, 1e-12);
    if (inv === null) {
      inv = tryInvertMatrix(addDiag(gram, reg), 1e-14);
    } else {
      reg = 0;
    }
    if (inv === null) continue;

    let swapsSinceRefresh = 0;
    for (let iter = 0; iter < maxIter; iter++) {
      let improved = false;
      for (let i = 0; i < nRuns; i++) {
        const xi = cand[indices[i]];
        const vXi = matVecMul(inv, xi);
        const dI = dot(xi, vXi);

        let bestJ = -1;
        let bestDelta = 1 + 1e-9;

        for (let j = 0; j < M; j++) {
          if (j === indices[i]) continue;
          const fj = cand[j];
          const vFj = matVecMul(inv, fj);
          const dJ = dot(fj, vFj);
          const dIJ = dot(xi, vFj);
          const ratio = (1 + dJ) * (1 - dI) + dIJ * dIJ;
          if (ratio > bestDelta) {
            bestDelta = ratio;
            bestJ = j;
          }
        }

        if (bestJ >= 0) {
          indices[i] = bestJ;
          X[i] = cand[bestJ];
          improved = true;
          swapsSinceRefresh++;
          // Refresh exact inverse periodically or after escaping initial regularization.
          if (swapsSinceRefresh >= 12 || reg > 0) {
            gram = computeXtX(X);
            const exactInv = tryInvertMatrix(gram, 1e-12);
            if (exactInv !== null) {
              inv = exactInv;
              reg = 0;
            } else {
              reg = 1e-6;
              inv = tryInvertMatrix(addDiag(gram, reg), 1e-14) ?? inv;
            }
            swapsSinceRefresh = 0;
          } else {
            // Two rank-1 Sherman-Morrison updates: add fj, then remove xi.
            const fj = cand[bestJ];
            const invAfterAdd = shermanMorrison(inv, fj, 1);
            const invAfterRem = invAfterAdd !== null ? shermanMorrison(invAfterAdd, xi, -1) : null;
            if (invAfterRem !== null) {
              inv = invAfterRem;
            } else {
              gram = computeXtX(X);
              inv =
                tryInvertMatrix(gram, 1e-12) ?? tryInvertMatrix(addDiag(gram, 1e-6), 1e-14) ?? inv;
            }
          }
        }
      }
      if (!improved) break;
    }

    const finalGram = computeXtX(X);
    const ld = logDetSPD(finalGram);
    if (ld > bestLogDet) {
      bestLogDet = ld;
      bestIndices = indices.slice();
    }
  }

  if (bestIndices === null || !Number.isFinite(bestLogDet)) {
    throw new RangeError('candexch: failed to construct a nonsingular design from fxcand');
  }

  const modelMatrix = bestIndices.map((idx) => cand[idx].slice());
  const dEfficiency = Math.exp(bestLogDet / p) / nRuns;
  return {
    rowIndices: bestIndices,
    modelMatrix,
    logDet: bestLogDet,
    dEfficiency,
  };
}

/** Result of {@link rowexch}. */
export interface RowExchResult {
  /** Optimal factor settings (`numRuns x numFactors`). */
  settings: number[][];
  /** Corresponding model matrix (`numRuns x p`). */
  modelMatrix: number[][];
  /** Selected 0-based candidate indices. */
  rowIndices: number[];
  /** Natural log determinant `log(det(X^T X))`. */
  logDet: number;
  /** Normalized D-efficiency `det(X^T X)^(1/p) / numRuns`. */
  dEfficiency: number;
}

/** Options for {@link rowexch}. */
export interface RowExchOptions extends CandGenOptions, CandExchOptions {}

/**
 * Generate a D-optimal experimental design via candidate generation ({@link candgen}) followed
 * by Fedorov row exchange ({@link candexch}) (MATLAB `rowexch`).
 *
 * @param numFactors - Number of design factors (`>= 1`)
 * @param numRuns - Number of experimental runs (`>= p`)
 * @param model - Model specification (default `'linear'`)
 * @param opts - Optional candidate bounds/levels and exchange options (`tries`, `maxIter`, `seed`)
 * @returns `{ settings, modelMatrix, rowIndices, logDet, dEfficiency }`
 */
export function rowexch(
  numFactors: number,
  numRuns: number,
  model: DoeModelSpec = 'linear',
  opts?: RowExchOptions
): RowExchResult {
  const { candidates, modelMatrix: fxcand } = candgen(numFactors, model, opts);
  const exch = candexch(fxcand, numRuns, opts);
  const settings = exch.rowIndices.map((idx) => candidates[idx].slice());
  return {
    settings,
    modelMatrix: exch.modelMatrix,
    rowIndices: exch.rowIndices,
    logDet: exch.logDet,
    dEfficiency: exch.dEfficiency,
  };
}

/** Options for {@link cordexch}. */
export interface CordExchOptions {
  /** Number of random restarts (default `5`). */
  tries?: number;
  /** Maximum full sweeps over `(run, factor)` pairs per restart (default `50`). */
  maxIter?: number;
  /** Optional `[low, high]` bounds per factor (defaults to `[-1, 1]`). */
  bounds?: readonly [number, number][];
  /** Number of evenly spaced candidate levels per factor (scalar or per-factor array). */
  levels?: number | readonly number[];
  /** Optional initial `numRuns x numFactors` design matrix for the first try. */
  initDesign?: readonly (readonly number[])[];
  /** Deterministic seed for random restarts. */
  seed?: DoeSeed;
}

/** Result of {@link cordexch}. */
export interface CordExchResult {
  /** Optimal factor settings (`numRuns x numFactors`). */
  settings: number[][];
  /** Corresponding model matrix (`numRuns x p`). */
  modelMatrix: number[][];
  /** Natural log determinant `log(det(X^T X))`. */
  logDet: number;
  /** Normalized D-efficiency `det(X^T X)^(1/p) / numRuns`. */
  dEfficiency: number;
}

/**
 * Generate a D-optimal experimental design using the Meyer & Nachtsheim (1995)
 * coordinate-exchange algorithm (MATLAB `cordexch`).
 *
 * @param numFactors - Number of design factors (`>= 1`)
 * @param numRuns - Number of experimental runs (`>= p`)
 * @param model - Model specification (default `'linear'`)
 * @param opts - Optional `{ tries, maxIter, bounds, levels, initDesign, seed }`
 * @returns `{ settings, modelMatrix, logDet, dEfficiency }`
 */
export function cordexch(
  numFactors: number,
  numRuns: number,
  model: DoeModelSpec = 'linear',
  opts?: CordExchOptions
): CordExchResult {
  const k = assertDoePositiveInt('cordexch', 'numFactors', numFactors, 20);
  const nRuns = assertDoePositiveInt('cordexch', 'numRuns', numRuns);
  const terms = expandModelTerms('cordexch', k, model);
  const p = terms.length;
  if (nRuns < p) {
    throw new RangeError(
      `cordexch: numRuns (${nRuns}) must be at least the number of model terms (${p})`
    );
  }
  const tries =
    opts?.tries === undefined ? 5 : assertDoePositiveInt('cordexch', 'tries', opts.tries);
  const maxIter =
    opts?.maxIter === undefined ? 50 : assertDoePositiveInt('cordexch', 'maxIter', opts.maxIter);

  const grids = buildFactorGrids('cordexch', k, terms, opts?.bounds, opts?.levels);
  let initDesign: number[][] | null = null;
  if (opts?.initDesign !== undefined) {
    initDesign = assertFiniteMatrix2D('cordexch', 'initDesign', opts.initDesign, nRuns, k);
    if (initDesign.length !== nRuns || initDesign[0].length !== k) {
      throw new RangeError(`cordexch: initDesign must have shape ${nRuns}x${k}`);
    }
  }

  const rng = makeInternalRng('cordexch', opts?.seed);
  const res = runCoordinateExchange({
    nRuns,
    k,
    terms,
    grids,
    fixedPrefixRows: 0,
    fixedCols: null,
    initDesign,
    tries,
    maxIter,
    rng,
  });

  if (res === null) {
    throw new RangeError('cordexch: failed to construct a nonsingular D-optimal design');
  }
  return res;
}

/** Result of {@link daugment}. */
export interface DAugmentResult {
  /** Combined design matrix (`(n0 + numRuns) x k`) with `startDesign` preserved in rows `0..n0-1`. */
  settings: number[][];
  /** Newly added runs (`numRuns x k`). */
  addedSettings: number[][];
  /** Model matrix for the combined design (`(n0 + numRuns) x p`). */
  modelMatrix: number[][];
  /** Natural log determinant `log(det(X^T X))` of the combined design. */
  logDet: number;
  /** Normalized D-efficiency of the combined design. */
  dEfficiency: number;
}

/**
 * Augment an existing design `startDesign` with `numRuns` additional D-optimal runs using
 * coordinate exchange while keeping the original runs fixed (MATLAB `daugment`).
 *
 * @param startDesign - Existing design matrix (`n0 x k`)
 * @param numRuns - Number of additional runs to append (`>= 1`)
 * @param model - Model specification (default `'linear'`)
 * @param opts - Coordinate-exchange options (`tries`, `maxIter`, `bounds`, `levels`, `seed`)
 * @returns `{ settings, addedSettings, modelMatrix, logDet, dEfficiency }`
 */
export function daugment(
  startDesign: readonly (readonly number[])[],
  numRuns: number,
  model: DoeModelSpec = 'linear',
  opts?: Omit<CordExchOptions, 'initDesign'>
): DAugmentResult {
  const start = assertFiniteMatrix2D('daugment', 'startDesign', startDesign, 1, 1);
  const n0 = start.length;
  const k = start[0].length;
  const nAdd = assertDoePositiveInt('daugment', 'numRuns', numRuns);
  const totalRuns = n0 + nAdd;
  const terms = expandModelTerms('daugment', k, model);
  const p = terms.length;
  if (totalRuns < p) {
    throw new RangeError(
      `daugment: combined runs (${totalRuns}) must be at least the number of model terms (${p})`
    );
  }
  const tries =
    opts?.tries === undefined ? 5 : assertDoePositiveInt('daugment', 'tries', opts.tries);
  const maxIter =
    opts?.maxIter === undefined ? 50 : assertDoePositiveInt('daugment', 'maxIter', opts.maxIter);

  const grids = buildFactorGrids('daugment', k, terms, opts?.bounds, opts?.levels);
  const rng = makeInternalRng('daugment', opts?.seed);

  const res = runCoordinateExchange({
    nRuns: totalRuns,
    k,
    terms,
    grids,
    fixedPrefixRows: n0,
    fixedCols: null,
    initDesign: start,
    tries,
    maxIter,
    rng,
  });

  if (res === null) {
    throw new RangeError('daugment: failed to construct a nonsingular augmented design');
  }

  return {
    settings: res.settings,
    addedSettings: res.settings.slice(n0).map((r) => r.slice()),
    modelMatrix: res.modelMatrix,
    logDet: res.logDet,
    dEfficiency: res.dEfficiency,
  };
}

/** Result of {@link dcovary}. */
export interface DCovaryResult {
  /** Optimal controllable factor settings (`nRuns x numFactors`). */
  settings: number[][];
  /** Copy of the fixed covariate matrix (`nRuns x nCov`). */
  covariates: number[][];
  /** Combined design matrix `[settings, covariates]` (`nRuns x (numFactors + nCov)`). */
  fullDesign: number[][];
  /** Model matrix evaluated over `[settings, covariates]`. */
  modelMatrix: number[][];
  /** Natural log determinant `log(det(X^T X))`. */
  logDet: number;
  /** Normalized D-efficiency. */
  dEfficiency: number;
}

/**
 * Generate a D-optimal experimental design for `numFactors` controllable factors in the
 * presence of fixed per-run `covariates` (MATLAB `dcovary`).
 *
 * @param numFactors - Number of controllable factors (`>= 1`)
 * @param covariates - Fixed covariate matrix (`nRuns x nCov`)
 * @param model - Model specification over the combined `numFactors + nCov` variables (default `'linear'`)
 * @param opts - Coordinate-exchange options (`tries`, `maxIter`, `bounds`, `levels`, `seed`)
 * @returns `{ settings, covariates, fullDesign, modelMatrix, logDet, dEfficiency }`
 */
export function dcovary(
  numFactors: number,
  covariates: readonly (readonly number[])[],
  model: DoeModelSpec = 'linear',
  opts?: Omit<CordExchOptions, 'initDesign'>
): DCovaryResult {
  const k = assertDoePositiveInt('dcovary', 'numFactors', numFactors, 20);
  const covMat = assertFiniteMatrix2D('dcovary', 'covariates', covariates, 1, 1);
  const nRuns = covMat.length;
  const nCov = covMat[0].length;
  const totalFactors = k + nCov;
  const terms = expandModelTerms('dcovary', totalFactors, model);
  const p = terms.length;
  if (nRuns < p) {
    throw new RangeError(
      `dcovary: covariate row count (${nRuns}) must be at least the number of model terms (${p})`
    );
  }
  const tries =
    opts?.tries === undefined ? 5 : assertDoePositiveInt('dcovary', 'tries', opts.tries);
  const maxIter =
    opts?.maxIter === undefined ? 50 : assertDoePositiveInt('dcovary', 'maxIter', opts.maxIter);

  const grids = buildFactorGrids(
    'dcovary',
    k,
    terms.map((row) => row.slice(0, k)),
    opts?.bounds,
    opts?.levels
  );
  const rng = makeInternalRng('dcovary', opts?.seed);

  const res = runCoordinateExchange({
    nRuns,
    k,
    terms,
    grids,
    fixedPrefixRows: 0,
    fixedCols: covMat,
    initDesign: null,
    tries,
    maxIter,
    rng,
  });

  if (res === null) {
    throw new RangeError('dcovary: failed to construct a nonsingular design with fixed covariates');
  }

  return {
    settings: res.settings.map((r) => r.slice(0, k)),
    covariates: covMat,
    fullDesign: res.settings,
    modelMatrix: res.modelMatrix,
    logDet: res.logDet,
    dEfficiency: res.dEfficiency,
  };
}

/** Optimality criterion for {@link optimalDOE}. */
export type OptimalDOECriterion = 'D' | 'A' | 'I' | 'G';

/** Options for {@link optimalDOE}. */
export interface OptimalDOEOptions {
  /** Optimality criterion: `'D'` (default), `'A'`, `'I'`, or `'G'`. */
  criterion?: OptimalDOECriterion;
  /** Model specification (default `'linear'`). */
  model?: DoeModelSpec;
  /** Exchange algorithm: `'cordexch'` (default) or `'rowexch'`. */
  algorithm?: 'cordexch' | 'rowexch';
  /** Number of random restarts (default `5`). */
  tries?: number;
  /** Maximum exchange sweeps per restart (default `50`). */
  maxIter?: number;
  /** Optional `[low, high]` bounds per factor. */
  bounds?: readonly [number, number][];
  /** Number of candidate levels per factor. */
  levels?: number | readonly number[];
  /** Factor display names (defaults to `['X1', 'X2', ...]`). */
  factorNames?: readonly string[];
  /** Deterministic seed for random restarts. */
  seed?: DoeSeed;
}

/** Result returned by {@link optimalDOE}. */
export interface OptimalDOEResult {
  /** Optimal design matrix in natural units (or coded `[-1, 1]` when `bounds` omitted). */
  design: number[][];
  /** Coded design matrix in `[-1, 1]`. */
  codedDesign: number[][];
  /** Model matrix evaluated on the coded design. */
  modelMatrix: number[][];
  /** Optimality criterion optimized (`'D'`, `'A'`, `'I'`, or `'G'`). */
  criterion: OptimalDOECriterion;
  /** Objective value achieved (`logDet` for `'D'`, `trace(M^{-1})` for `'A'`, avg/max pred var for `'I'`/`'G'`). */
  criterionValue: number;
  /** Natural log determinant `log(det(X^T X))`. */
  logDet: number;
  /** Normalized D-efficiency `det(X^T X)^(1/p) / numRuns`. */
  dEfficiency: number;
  /** Normalized A-efficiency `p / (numRuns * trace((X^T X)^{-1}))`. */
  aEfficiency: number;
  /** Factor display names. */
  factorNames: string[];
  /** Total number of runs. */
  numRuns: number;
  /** Number of factors. */
  numFactors: number;
}

/**
 * Construct an optimal experimental design under `'D'`, `'A'`, `'I'`, or `'G'` optimality
 * (MATLAB `optimalDOE`).
 *
 * - `'D'`: maximize `det(X^T X)` (minimum generalized parameter variance)
 * - `'A'`: minimize `trace((X^T X)^{-1})` (minimum average parameter variance)
 * - `'I'`: minimize average prediction variance over the candidate design space
 * - `'G'`: minimize maximum prediction variance over the candidate design space
 *
 * @param numFactors - Number of factors (`>= 1`)
 * @param numRuns - Number of experimental runs (`>= p`)
 * @param opts - Optimality criterion, model, algorithm, bounds, levels, and seed
 * @returns Structured optimal DOE result
 */
export function optimalDOE(
  numFactors: number,
  numRuns: number,
  opts?: OptimalDOEOptions
): OptimalDOEResult {
  const k = assertDoePositiveInt('optimalDOE', 'numFactors', numFactors, 20);
  const nRuns = assertDoePositiveInt('optimalDOE', 'numRuns', numRuns);
  const criterion: OptimalDOECriterion = opts?.criterion ?? 'D';
  if (criterion !== 'D' && criterion !== 'A' && criterion !== 'I' && criterion !== 'G') {
    throw new TypeError("optimalDOE: criterion must be 'D', 'A', 'I', or 'G'");
  }
  const model: DoeModelSpec = opts?.model ?? 'linear';
  const algorithm = opts?.algorithm ?? 'cordexch';
  if (algorithm !== 'cordexch' && algorithm !== 'rowexch') {
    throw new TypeError("optimalDOE: algorithm must be 'cordexch' or 'rowexch'");
  }
  const factorNames =
    opts?.factorNames !== undefined
      ? [...opts.factorNames]
      : Array.from({ length: k }, (_, j) => `X${j + 1}`);
  if (factorNames.length !== k) {
    throw new RangeError(`optimalDOE: factorNames length (${factorNames.length}) must equal ${k}`);
  }

  let codedDesign: number[][];
  let modelMatrix: number[][];

  if (criterion === 'D') {
    if (algorithm === 'rowexch') {
      const r = rowexch(k, nRuns, model, {
        tries: opts?.tries,
        maxIter: opts?.maxIter,
        levels: opts?.levels,
        seed: opts?.seed,
      });
      codedDesign = r.settings;
      modelMatrix = r.modelMatrix;
    } else {
      const c = cordexch(k, nRuns, model, {
        tries: opts?.tries,
        maxIter: opts?.maxIter,
        levels: opts?.levels,
        seed: opts?.seed,
      });
      codedDesign = c.settings;
      modelMatrix = c.modelMatrix;
    }
  } else {
    // General row-exchange optimizer over the candidate grid for A / I / G optimality.
    const { candidates, modelMatrix: fxcand } = candgen(k, model, { levels: opts?.levels });
    const M = fxcand.length;
    const p = fxcand[0].length;
    if (nRuns < p) {
      throw new RangeError(
        `optimalDOE: numRuns (${nRuns}) must be at least the number of model terms (${p})`
      );
    }
    const tries =
      opts?.tries === undefined ? 5 : assertDoePositiveInt('optimalDOE', 'tries', opts.tries);
    const maxIter =
      opts?.maxIter === undefined
        ? 30
        : assertDoePositiveInt('optimalDOE', 'maxIter', opts.maxIter);
    const rng = makeInternalRng('optimalDOE', opts?.seed);

    // Precompute moment matrix W = (1/M) * F^T F for I-optimality.
    const W = criterion === 'I' ? computeXtX(fxcand).map((row) => row.map((v) => v / M)) : null;

    const scoreDesign = (X: number[][]): number => {
      const inv = tryInvertMatrix(computeXtX(X), 1e-12);
      if (inv === null) return Infinity;
      if (criterion === 'A') {
        let tr = 0;
        for (let i = 0; i < p; i++) tr += inv[i][i];
        return tr;
      }
      if (criterion === 'I') {
        let tr = 0;
        for (let i = 0; i < p; i++) {
          for (let j = 0; j < p; j++) tr += W![i][j] * inv[j][i];
        }
        return tr;
      }
      // G-optimality: max prediction variance over candidates.
      let maxVar = 0;
      for (let m = 0; m < M; m++) {
        const f = fxcand[m];
        const v = matVecMul(inv, f);
        const q = dot(f, v);
        if (q > maxVar) maxVar = q;
      }
      return maxVar;
    };

    // Seed first try from a D-optimal design so we always start nonsingular!
    const dStart = candexch(fxcand, nRuns, { tries: 2, maxIter: 20, seed: opts?.seed });
    let bestIndices = dStart.rowIndices.slice();
    let bestScore = scoreDesign(dStart.modelMatrix);

    for (let t = 0; t < tries; t++) {
      const indices =
        t === 0
          ? dStart.rowIndices.slice()
          : candexch(fxcand, nRuns, {
              tries: 1,
              maxIter: 15,
              seed: rng.nextInt(0x7fffffff),
            }).rowIndices;
      const X = indices.map((idx) => fxcand[idx]);
      let curScore = scoreDesign(X);

      for (let iter = 0; iter < maxIter; iter++) {
        let improved = false;
        for (let i = 0; i < nRuns; i++) {
          const origIdx = indices[i];
          let bestJ = origIdx;
          for (let j = 0; j < M; j++) {
            if (j === origIdx) continue;
            X[i] = fxcand[j];
            const sc = scoreDesign(X);
            if (sc < curScore - 1e-10) {
              curScore = sc;
              bestJ = j;
              improved = true;
            }
          }
          indices[i] = bestJ;
          X[i] = fxcand[bestJ];
        }
        if (!improved) break;
      }

      if (curScore < bestScore) {
        bestScore = curScore;
        bestIndices = indices.slice();
      }
    }

    codedDesign = bestIndices.map((idx) => candidates[idx].slice());
    modelMatrix = buildModelMatrix('optimalDOE', codedDesign, model);
  }

  const p = modelMatrix[0].length;
  const gram = computeXtX(modelMatrix);
  const logDet = logDetSPD(gram);
  const inv = tryInvertMatrix(gram, 1e-12);
  let traceInv = Infinity;
  if (inv !== null) {
    traceInv = 0;
    for (let i = 0; i < p; i++) traceInv += inv[i][i];
  }
  const dEfficiency = Number.isFinite(logDet) ? Math.exp(logDet / p) / nRuns : 0;
  const aEfficiency = Number.isFinite(traceInv) && traceInv > 0 ? p / (nRuns * traceInv) : 0;

  let criterionValue: number;
  if (criterion === 'D') {
    criterionValue = logDet;
  } else if (criterion === 'A') {
    criterionValue = traceInv;
  } else {
    const { modelMatrix: fxcand } = candgen(k, model, { levels: opts?.levels });
    if (inv === null) {
      criterionValue = Infinity;
    } else if (criterion === 'I') {
      let sumVar = 0;
      for (const f of fxcand) sumVar += dot(f, matVecMul(inv, f));
      criterionValue = sumVar / fxcand.length;
    } else {
      let maxVar = 0;
      for (const f of fxcand) {
        const q = dot(f, matVecMul(inv, f));
        if (q > maxVar) maxVar = q;
      }
      criterionValue = maxVar;
    }
  }

  let design: number[][];
  if (opts?.bounds !== undefined) {
    if (!Array.isArray(opts.bounds) || opts.bounds.length !== k) {
      throw new RangeError(`optimalDOE: bounds must have length ${k}`);
    }
    design = codedDesign.map((row) =>
      row.map((v, j) => {
        const pair = opts.bounds![j];
        return 0.5 * (pair[0] + pair[1]) + 0.5 * (pair[1] - pair[0]) * v;
      })
    );
  } else {
    design = codedDesign.map((r) => r.slice());
  }

  return {
    design,
    codedDesign,
    modelMatrix,
    criterion,
    criterionValue,
    logDet,
    dEfficiency,
    aEfficiency,
    factorNames,
    numRuns: nRuns,
    numFactors: k,
  };
}

// =============================================================================
// Internal exchange engine helpers
// =============================================================================

function dot(a: readonly number[], b: readonly number[]): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

function addDiag(A: readonly (readonly number[])[], eps: number): number[][] {
  return A.map((row, i) => row.map((v, j) => (i === j ? v + eps : v)));
}

/** Rank-1 Sherman-Morrison update `(M + sign * u u^T)^{-1}`. */
function shermanMorrison(
  MInv: readonly (readonly number[])[],
  u: readonly number[],
  sign: 1 | -1
): number[][] | null {
  const p = u.length;
  const v = matVecMul(MInv, u);
  const denom = 1 + sign * dot(u, v);
  if (Math.abs(denom) < 1e-12 || !Number.isFinite(denom)) return null;
  const factor = sign / denom;
  const out: number[][] = Array.from({ length: p }, () => new Array<number>(p));
  for (let i = 0; i < p; i++) {
    const vi = v[i] * factor;
    for (let j = 0; j < p; j++) {
      out[i][j] = MInv[i][j] - vi * v[j];
    }
  }
  return out;
}

function buildFactorGrids(
  fn: string,
  k: number,
  terms: readonly (readonly number[])[],
  bounds?: readonly [number, number][],
  levels?: number | readonly number[]
): number[][] {
  const grids: number[][] = new Array(k);
  for (let j = 0; j < k; j++) {
    let maxDeg = 1;
    for (const t of terms) {
      if (t[j] > maxDeg) maxDeg = t[j];
    }
    let nLv: number;
    if (levels === undefined) {
      nLv = Math.max(2, maxDeg + 1);
    } else if (typeof levels === 'number') {
      nLv = assertDoePositiveInt(fn, 'levels', levels);
    } else if (Array.isArray(levels) && levels.length === k) {
      nLv = assertDoePositiveInt(fn, `levels[${j}]`, levels[j]);
    } else {
      throw new RangeError(`${fn}: levels must be a positive integer or length-${k} array`);
    }
    let lo = -1;
    let hi = 1;
    if (bounds !== undefined) {
      if (!Array.isArray(bounds) || bounds.length !== k) {
        throw new RangeError(`${fn}: bounds must have length ${k}`);
      }
      const pair = bounds[j];
      if (
        !Array.isArray(pair) ||
        pair.length !== 2 ||
        typeof pair[0] !== 'number' ||
        typeof pair[1] !== 'number' ||
        !Number.isFinite(pair[0]) ||
        !Number.isFinite(pair[1])
      ) {
        throw new RangeError(`${fn}: bounds[${j}] must be a [low, high] pair of finite numbers`);
      }
      lo = pair[0];
      hi = pair[1];
    }
    if (nLv === 1) {
      grids[j] = [0.5 * (lo + hi)];
    } else {
      grids[j] = Array.from({ length: nLv }, (_, idx) => lo + ((hi - lo) * idx) / (nLv - 1));
    }
  }
  return grids;
}

interface CoordExchParams {
  nRuns: number;
  k: number;
  terms: readonly (readonly number[])[];
  grids: readonly (readonly number[])[];
  fixedPrefixRows: number;
  fixedCols: number[][] | null;
  initDesign: number[][] | null;
  tries: number;
  maxIter: number;
  rng: ReturnType<typeof makeInternalRng>;
}

function runCoordinateExchange(params: CoordExchParams): CordExchResult | null {
  const { nRuns, k, terms, grids, fixedPrefixRows, fixedCols, initDesign, tries, maxIter, rng } =
    params;
  const p = terms.length;
  const totalCols = fixedCols !== null ? k + fixedCols[0].length : k;

  let bestSettings: number[][] | null = null;
  let bestLogDet = -Infinity;

  for (let t = 0; t < tries; t++) {
    const S: number[][] = Array.from({ length: nRuns }, (_, i) => {
      const row = new Array<number>(totalCols);
      if (i < fixedPrefixRows && initDesign !== null) {
        for (let j = 0; j < k; j++) row[j] = initDesign[i][j];
      } else if (t === 0 && initDesign !== null && fixedPrefixRows === 0) {
        for (let j = 0; j < k; j++) row[j] = initDesign[i][j];
      } else {
        for (let j = 0; j < k; j++) {
          const g = grids[j];
          row[j] = g[rng.nextInt(g.length)];
        }
      }
      if (fixedCols !== null) {
        for (let c = 0; c < fixedCols[0].length; c++) row[k + c] = fixedCols[i][c];
      }
      return row;
    });

    const X: number[][] = S.map((row) => evaluateModelRow(row, terms));
    let reg = 1e-6;
    let gram = computeXtX(X);
    let inv = tryInvertMatrix(gram, 1e-12);
    if (inv === null) {
      inv = tryInvertMatrix(addDiag(gram, reg), 1e-14);
    } else {
      reg = 0;
    }
    if (inv === null) continue;

    let swapsSinceRefresh = 0;
    for (let iter = 0; iter < maxIter; iter++) {
      let improved = false;
      for (let i = fixedPrefixRows; i < nRuns; i++) {
        for (let j = 0; j < k; j++) {
          const xi = X[i];
          const vXi = matVecMul(inv, xi);
          const dI = dot(xi, vXi);

          const origVal = S[i][j];
          let bestVal = origVal;
          let bestRowX = xi;
          let bestRatio = 1 + 1e-9;

          for (const candVal of grids[j]) {
            if (candVal === origVal) continue;
            S[i][j] = candVal;
            const fj = evaluateModelRow(S[i], terms);
            const vFj = matVecMul(inv, fj);
            const dJ = dot(fj, vFj);
            const dIJ = dot(xi, vFj);
            const ratio = (1 + dJ) * (1 - dI) + dIJ * dIJ;
            if (ratio > bestRatio) {
              bestRatio = ratio;
              bestVal = candVal;
              bestRowX = fj;
            }
          }

          S[i][j] = bestVal;
          if (bestVal !== origVal) {
            X[i] = bestRowX;
            improved = true;
            swapsSinceRefresh++;
            if (swapsSinceRefresh >= 12 || reg > 0) {
              gram = computeXtX(X);
              const exactInv = tryInvertMatrix(gram, 1e-12);
              if (exactInv !== null) {
                inv = exactInv;
                reg = 0;
              } else {
                reg = 1e-6;
                inv = tryInvertMatrix(addDiag(gram, reg), 1e-14) ?? inv;
              }
              swapsSinceRefresh = 0;
            } else {
              const inv1 = shermanMorrison(inv, bestRowX, 1);
              const inv2 = inv1 !== null ? shermanMorrison(inv1, xi, -1) : null;
              if (inv2 !== null) {
                inv = inv2;
              } else {
                gram = computeXtX(X);
                inv =
                  tryInvertMatrix(gram, 1e-12) ??
                  tryInvertMatrix(addDiag(gram, 1e-6), 1e-14) ??
                  inv;
              }
            }
          }
        }
      }
      if (!improved) break;
    }

    const ld = logDetSPD(computeXtX(X));
    if (ld > bestLogDet) {
      bestLogDet = ld;
      bestSettings = S.map((r) => r.slice());
    }
  }

  if (bestSettings === null || !Number.isFinite(bestLogDet)) return null;
  const modelMatrix = bestSettings.map((r) => evaluateModelRow(r, terms));
  return {
    settings: bestSettings,
    modelMatrix,
    logDet: bestLogDet,
    dEfficiency: Math.exp(bestLogDet / p) / nRuns,
  };
}
