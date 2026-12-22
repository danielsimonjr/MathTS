/**
 * Experimental design manipulation, labeling, randomization, factorial effects analysis,
 * coefficient confidence intervals, and residual computation
 * (MATLAB `addReplicates`, `addruns`, `coefci`, `randomizeRunOrder`;
 *  Mathcad `doelabel`, `effects`, `effectsgraph`, `randomize`, `Residual`).
 */
import { studentTQuantile } from '../distribution-functions/cdf-quantile.js';
import { _normalQuantileStd } from '../families/scalars.js';
import { LinearModelClass } from '../statistical-models/linear-model.js';
import type { OlsResult } from '../statistical-models/ols.js';
import {
  assertFiniteMatrix2D,
  assertDoeFiniteNumber,
  assertFiniteVector,
  assertDoeNonNegativeInt,
  assertDoePositiveInt,
  makeInternalRng,
  matVecMul,
  type DoeSeed,
} from './helpers.js';

/** Options for {@link addReplicates}. */
export interface AddReplicatesOptions {
  /**
   * When `true`, append a 1-based replicate block column (`1 .. numReplicates + 1`) to each row.
   * Defaults to `false`.
   */
  blockColumn?: boolean;
  /** Randomize run order after replicating (default `false`). */
  randomize?: boolean;
  /** Seed for deterministic randomization. */
  seed?: DoeSeed;
}

/**
 * Append `numReplicates` replicate copies of a design matrix (MATLAB `addReplicates`).
 *
 * With `numReplicates = 1` (default), doubles the design from `N` to `2N` runs; with
 * `numReplicates = 0`, returns a shallow copy of the original `N` runs.
 *
 * @param design - Input design matrix (`N x k`)
 * @param numReplicates - Number of additional replicate copies to append (default `1`)
 * @param opts - Optional `{ blockColumn, randomize, seed }`
 * @returns Replicated design matrix of shape `((numReplicates + 1) * N) x k` (or `k + 1`)
 */
export function addReplicates(
  design: readonly (readonly number[])[],
  numReplicates = 1,
  opts?: AddReplicatesOptions
): number[][] {
  const mat = assertFiniteMatrix2D('addReplicates', 'design', design, 1, 1);
  const extra = assertDoeNonNegativeInt('addReplicates', 'numReplicates', numReplicates);
  const addBlock = opts?.blockColumn === true;
  const out: number[][] = [];
  for (let rep = 0; rep <= extra; rep++) {
    for (const row of mat) {
      out.push(addBlock ? [...row, rep + 1] : row.slice());
    }
  }
  if (opts?.randomize) {
    const rng = makeInternalRng('addReplicates', opts.seed);
    for (let i = out.length - 1; i > 0; i--) {
      const j = rng.nextInt(i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
  }
  return out;
}

/** Options for {@link addruns}. */
export interface AddRunsOptions {
  /** Custom values for each appended center/template run when `runsToAdd` is a count (defaults to zeros). */
  values?: readonly number[];
}

/**
 * Append additional runs (either explicit run rows or `n` center-point runs) to a design matrix
 * (Mathcad / MATLAB `addruns`).
 *
 * @param design - Existing design matrix (`N x k`)
 * @param runsToAdd - Positive integer count of center/template runs to add, or an `m x k` matrix of explicit runs
 * @param opts - Optional template values when `runsToAdd` is an integer count
 * @returns Augmented design matrix
 */
export function addruns(
  design: readonly (readonly number[])[],
  runsToAdd: number | readonly (readonly number[])[],
  opts?: AddRunsOptions
): number[][] {
  const mat = assertFiniteMatrix2D('addruns', 'design', design, 1, 1);
  const k = mat[0].length;
  const out = mat.map((r) => r.slice());

  if (typeof runsToAdd === 'number') {
    const nAdd = assertDoeNonNegativeInt('addruns', 'runsToAdd', runsToAdd);
    let template: number[];
    if (opts?.values !== undefined) {
      template = assertFiniteVector('addruns', 'values', opts.values, k);
      if (template.length !== k) {
        throw new RangeError(`addruns: values length (${template.length}) must equal ${k}`);
      }
    } else {
      template = new Array<number>(k).fill(0);
    }
    for (let i = 0; i < nAdd; i++) out.push(template.slice());
    return out;
  }

  const extra = assertFiniteMatrix2D('addruns', 'runsToAdd', runsToAdd, 1, k);
  if (extra[0].length !== k) {
    throw new RangeError(`addruns: runsToAdd columns (${extra[0].length}) must equal ${k}`);
  }
  for (const row of extra) out.push(row.slice());
  return out;
}

/** Options for {@link randomize} and {@link randomizeRunOrder}. */
export interface RandomizeDesignOptions {
  /** Deterministic seed for reproducible permutations. */
  seed?: DoeSeed;
  /** Optional block labels (length `N`); when provided, runs are randomized within each block. */
  blocks?: readonly (number | string)[];
}

/** Result of {@link randomizeRunOrder}. */
export interface RandomizeRunOrderResult {
  /** Row-permuted design matrix (`N x k`). */
  design: number[][];
  /** 1-based position of each original run in the randomized order. */
  runOrder: number[];
  /** 1-based original standard-order index corresponding to each row of `design`. */
  standardOrder: number[];
  /** Permuted block vector if `blocks` was supplied. */
  blocks?: Array<number | string>;
}

/**
 * Randomly permute the rows of a design matrix (Mathcad `randomize`).
 *
 * When `opts.blocks` is provided, randomization is performed independently within each block
 * while preserving the block grouping order.
 *
 * @param design - Input design matrix (`N x k`)
 * @param opts - Optional `{ seed, blocks }`
 * @returns Row-permuted design matrix (`N x k`)
 */
export function randomize(
  design: readonly (readonly number[])[],
  opts?: RandomizeDesignOptions
): number[][] {
  return randomizeRunOrder(design, opts).design;
}

/**
 * Randomly permute the run order of an experimental design and return both the randomized matrix
 * and the `runOrder` / `standardOrder` index mappings (MATLAB `randomizeRunOrder`).
 *
 * @param design - Input design matrix (`N x k`)
 * @param opts - Optional `{ seed, blocks }`
 * @returns `{ design, runOrder, standardOrder, blocks? }`
 */
export function randomizeRunOrder(
  design: readonly (readonly number[])[],
  opts?: RandomizeDesignOptions
): RandomizeRunOrderResult {
  const mat = assertFiniteMatrix2D('randomizeRunOrder', 'design', design, 1, 1);
  const n = mat.length;
  const rng = makeInternalRng('randomizeRunOrder', opts?.seed);

  let perm: number[];
  if (opts?.blocks !== undefined) {
    if (!Array.isArray(opts.blocks) || opts.blocks.length !== n) {
      throw new RangeError(`randomizeRunOrder: blocks length must equal number of runs (${n})`);
    }
    // Group run indices by block in first-appearance order, shuffle within each block.
    const groups = new Map<number | string, number[]>();
    for (let i = 0; i < n; i++) {
      const b = opts.blocks[i];
      let arr = groups.get(b);
      if (arr === undefined) {
        arr = [];
        groups.set(b, arr);
      }
      arr.push(i);
    }
    perm = [];
    for (const idxs of groups.values()) {
      for (let i = idxs.length - 1; i > 0; i--) {
        const j = rng.nextInt(i + 1);
        [idxs[i], idxs[j]] = [idxs[j], idxs[i]];
      }
      for (const idx of idxs) perm.push(idx);
    }
  } else {
    perm = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) {
      const j = rng.nextInt(i + 1);
      [perm[i], perm[j]] = [perm[j], perm[i]];
    }
  }

  const outDesign = perm.map((origIdx) => mat[origIdx].slice());
  const standardOrder = perm.map((origIdx) => origIdx + 1);
  const runOrder = new Array<number>(n);
  for (let newPos = 0; newPos < n; newPos++) {
    runOrder[perm[newPos]] = newPos + 1;
  }

  const result: RandomizeRunOrderResult = {
    design: outDesign,
    runOrder,
    standardOrder,
  };
  if (opts?.blocks !== undefined) {
    result.blocks = perm.map((origIdx) => opts.blocks![origIdx]);
  }
  return result;
}

/** Options for {@link doelabel}. */
export interface DoeLabelOptions {
  /**
   * Optional `[low, high]` bounds per factor to decode coded `[-1, 1]` values into natural units.
   */
  bounds?: readonly [number, number][];
  /** Optional response vector to include as a labeled column in `rows`. */
  response?: readonly number[];
  /** Response column label when `response` is provided (default `'Y'`). */
  responseName?: string;
  /** Prefix for run labels (default `'Run '`). */
  runPrefix?: string;
}

/** Labeled design table returned by {@link doelabel}. */
export interface DoeLabelResult {
  /** Factor display names. */
  factorNames: string[];
  /** Run display labels (`['Run 1', 'Run 2', ...]`). */
  runLabels: string[];
  /** Original coded design matrix. */
  codedDesign: number[][];
  /** Natural-unit design matrix (equals `codedDesign` when `bounds` is omitted). */
  naturalDesign: number[][];
  /** Array of labeled run objects mapping each factor (and optional response) name to its value. */
  rows: Array<Record<string, number>>;
}

/**
 * Attach factor names, run labels, and optional natural-unit decoding to an experimental
 * design matrix (Mathcad `doelabel`).
 *
 * @param design - Design matrix (`N x k`)
 * @param factorNames - Optional array of `k` factor names (defaults to `['A', 'B', ...]`)
 * @param opts - Optional natural `bounds`, `response`, `responseName`, and `runPrefix`
 * @returns Labeled DOE table object
 */
export function doelabel(
  design: readonly (readonly number[])[],
  factorNames?: readonly string[],
  opts?: DoeLabelOptions
): DoeLabelResult {
  const mat = assertFiniteMatrix2D('doelabel', 'design', design, 1, 1);
  const n = mat.length;
  const k = mat[0].length;
  const names =
    factorNames !== undefined
      ? [...factorNames]
      : Array.from({ length: k }, (_, j) => String.fromCharCode(65 + j));
  if (names.length !== k) {
    throw new RangeError(`doelabel: factorNames length (${names.length}) must equal ${k}`);
  }

  let naturalDesign: number[][];
  if (opts?.bounds !== undefined) {
    if (!Array.isArray(opts.bounds) || opts.bounds.length !== k) {
      throw new RangeError(`doelabel: bounds must have length ${k}`);
    }
    naturalDesign = mat.map((row) =>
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
            `doelabel: bounds[${j}] must be a [low, high] pair of finite numbers`
          );
        }
        return 0.5 * (pair[0] + pair[1]) + 0.5 * (pair[1] - pair[0]) * v;
      })
    );
  } else {
    naturalDesign = mat.map((r) => r.slice());
  }

  let respVec: number[] | null = null;
  if (opts?.response !== undefined) {
    respVec = assertFiniteVector('doelabel', 'response', opts.response, n);
    if (respVec.length !== n) {
      throw new RangeError(`doelabel: response length (${respVec.length}) must equal ${n}`);
    }
  }
  const respName = opts?.responseName ?? 'Y';
  const prefix = opts?.runPrefix ?? 'Run ';
  const runLabels = Array.from({ length: n }, (_, i) => `${prefix}${i + 1}`);

  const rows: Array<Record<string, number>> = naturalDesign.map((row, i) => {
    const rec: Record<string, number> = {};
    for (let j = 0; j < k; j++) rec[names[j]] = row[j];
    if (respVec !== null) rec[respName] = respVec[i];
    return rec;
  });

  return {
    factorNames: names,
    runLabels,
    codedDesign: mat,
    naturalDesign,
    rows,
  };
}

// =============================================================================
// Factorial effects & effectsgraph (Yates / orthogonal contrast + Lenth PSE)
// =============================================================================

/** Options for {@link effects} and {@link effectsgraph}. */
export interface EffectsOptions {
  /** Maximum interaction order to compute (default `Math.min(2, numFactors)`). */
  maxOrder?: number;
  /** Factor display names (defaults to `['A', 'B', ...]`). */
  factorNames?: readonly string[];
}

/** Factorial effects analysis result returned by {@link effects}. */
export interface EffectsResult {
  /** Effect names (main effects followed by interactions up to `maxOrder`). */
  names: string[];
  /** Full 2-level effects `E = mean(y | +1) - mean(y | -1)`. */
  effects: number[];
  /** Half-effects (`E / 2`, equal to OLS coded regression coefficients). */
  halfEffects: number[];
  /** Sum of squares `(N / 4) * E^2` for each effect. */
  sumOfSquares: number[];
  /** Percent contribution of each effect to total effect SS. */
  percentContribution: number[];
  /** Overall response grand mean. */
  grandMean: number;
  /** Lenth's Pseudo Standard Error (PSE) for unreplicated factorial designs. */
  pse: number;
  /** Lenth's Margin of Error (`ME = t_{0.975, m/3} * PSE`). */
  me: number;
  /** Lenth's Simultaneous Margin of Error (`SME = t_{1 - (1 - 0.95^(1/m))/2, m/3} * PSE`). */
  sme: number;
}

/**
 * Compute main effects, interaction effects, sums of squares, percent contributions,
 * and Lenth's PSE / ME / SME significance thresholds for a 2-level factorial design
 * (Mathcad `effects`).
 *
 * Automatically normalizes `0/1` coded columns to `-1/+1`.
 *
 * @param design - 2-level design matrix (`N x k`)
 * @param response - Response vector of length `N`
 * @param opts - Optional `{ maxOrder, factorNames }`
 * @returns Factorial effects summary
 */
export function effects(
  design: readonly (readonly number[])[],
  response: readonly number[] | Float64Array,
  opts?: EffectsOptions
): EffectsResult {
  const mat = assertFiniteMatrix2D('effects', 'design', design, 2, 1);
  const y = assertFiniteVector('effects', 'response', response, 2);
  const n = mat.length;
  const k = mat[0].length;
  if (y.length !== n) {
    throw new RangeError(`effects: response length (${y.length}) must match design rows (${n})`);
  }

  const maxOrder =
    opts?.maxOrder === undefined
      ? Math.min(2, k)
      : assertDoePositiveInt('effects', 'maxOrder', opts.maxOrder, k);
  const factorNames =
    opts?.factorNames !== undefined
      ? [...opts.factorNames]
      : Array.from({ length: k }, (_, j) => String.fromCharCode(65 + j));
  if (factorNames.length !== k) {
    throw new RangeError(`effects: factorNames length (${factorNames.length}) must equal ${k}`);
  }

  // Normalize each column to [-1, +1] via affine map on min/max (handles -1/+1, 0/1, or general 2-level).
  const coded: number[][] = Array.from({ length: n }, () => new Array<number>(k));
  for (let j = 0; j < k; j++) {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < n; i++) {
      if (mat[i][j] < lo) lo = mat[i][j];
      if (mat[i][j] > hi) hi = mat[i][j];
    }
    const span = hi - lo;
    for (let i = 0; i < n; i++) {
      coded[i][j] = span === 0 ? 0 : -1 + (2 * (mat[i][j] - lo)) / span;
    }
  }

  let sumY = 0;
  for (let i = 0; i < n; i++) sumY += y[i];
  const grandMean = sumY / n;

  // Enumerate all factor subsets of sizes 1..maxOrder.
  const subsets: number[][] = [];
  for (let order = 1; order <= maxOrder; order++) {
    const cur: number[] = [];
    const gen = (start: number): void => {
      if (cur.length === order) {
        subsets.push(cur.slice());
        return;
      }
      for (let idx = start; idx <= k - (order - cur.length); idx++) {
        cur.push(idx);
        gen(idx + 1);
        cur.pop();
      }
    };
    gen(0);
  }

  const names: string[] = [];
  const effs: number[] = [];
  const halfEffects: number[] = [];
  const ssList: number[] = [];

  for (const sub of subsets) {
    names.push(sub.map((j) => factorNames[j]).join(':'));
    let sumPos = 0;
    let cntPos = 0;
    let sumNeg = 0;
    let cntNeg = 0;
    for (let i = 0; i < n; i++) {
      let c = 1;
      for (const j of sub) c *= coded[i][j];
      if (c > 0) {
        sumPos += y[i];
        cntPos++;
      } else if (c < 0) {
        sumNeg += y[i];
        cntNeg++;
      }
    }
    const eff = cntPos > 0 && cntNeg > 0 ? sumPos / cntPos - sumNeg / cntNeg : 0;
    effs.push(eff);
    halfEffects.push(eff / 2);
    const nEff = cntPos + cntNeg;
    const ss = nEff > 0 ? ((cntPos * cntNeg) / nEff) * eff * eff : 0;
    ssList.push(ss);
  }

  const totalSS = ssList.reduce((a, b) => a + b, 0);
  const percentContribution = ssList.map((ss) => (totalSS > 0 ? (100 * ss) / totalSS : 0));

  // Lenth (1989) Pseudo Standard Error (PSE), ME, and SME.
  const absEff = effs.map((e) => Math.abs(e));
  const m = absEff.length;
  const s0 = 1.5 * medianSorted(absEff.slice().sort((a, b) => a - b));
  const trimmed = absEff.filter((v) => v < 2.5 * s0).sort((a, b) => a - b);
  const pse = trimmed.length > 0 ? 1.5 * medianSorted(trimmed) : s0;
  const dfLenth = Math.max(1, m / 3);
  const me = pse * studentTQuantile(0.975, dfLenth);
  const gammaSme = 1 - Math.pow(0.95, 1 / Math.max(1, m));
  const sme = pse * studentTQuantile(1 - gammaSme / 2, dfLenth);

  return {
    names,
    effects: effs,
    halfEffects,
    sumOfSquares: ssList,
    percentContribution,
    grandMean,
    pse,
    me,
    sme,
  };
}

function medianSorted(sorted: readonly number[]): number {
  const n = sorted.length;
  if (n === 0) return 0;
  const mid = n >>> 1;
  return (n & 1) === 1 ? sorted[mid] : 0.5 * (sorted[mid - 1] + sorted[mid]);
}

/** Main-effect plot series for one factor returned by {@link effectsgraph}. */
export interface MainEffectSeries {
  /** Factor name. */
  factor: string;
  /** Distinct sorted factor levels. */
  levels: number[];
  /** Mean response at each level. */
  means: number[];
  /** High-minus-low main effect. */
  effect: number;
}

/** Two-factor interaction plot data returned by {@link effectsgraph}. */
export interface InteractionSeries {
  /** First factor name. */
  factorA: string;
  /** Second factor name. */
  factorB: string;
  /** Cell means for every observed `(levelA, levelB)` pair. */
  grid: Array<{ levelA: number; levelB: number; mean: number }>;
  /** Two-factor interaction effect magnitude. */
  effect: number;
}

/** Pareto bar entry returned by {@link effectsgraph}. */
export interface ParetoEffectEntry {
  /** Effect name. */
  name: string;
  /** Signed effect value. */
  effect: number;
  /** Absolute effect magnitude `|effect|`. */
  absEffect: number;
  /** Cumulative percent contribution (0..100). */
  cumulativePercent: number;
}

/** Half-normal probability plot point returned by {@link effectsgraph}. */
export interface HalfNormalEffectPoint {
  /** Effect name. */
  name: string;
  /** Absolute effect magnitude `|effect|`. */
  absEffect: number;
  /** Half-normal theoretical quantile `Phi^{-1}(0.5 + 0.5 * (i - 0.5) / m)`. */
  theoreticalQuantile: number;
}

/** Plot-ready factorial effects data returned by {@link effectsgraph}. */
export interface EffectsGraphResult {
  /** Main-effects plot series for every factor. */
  mainEffects: MainEffectSeries[];
  /** Two-factor interaction plot grids for every factor pair. */
  interactions: InteractionSeries[];
  /** Pareto-sorted effects (largest `|effect|` first) with cumulative percent contribution. */
  pareto: ParetoEffectEntry[];
  /** Half-normal probability plot coordinates (sorted ascending by `|effect|`). */
  halfNormal: HalfNormalEffectPoint[];
  /** Overall grand mean of `response`. */
  grandMean: number;
  /** Lenth's ME and SME reference thresholds. */
  thresholds: { pse: number; me: number; sme: number };
}

/**
 * Compute plot-ready data for Main Effects, Interaction, Pareto, and Half-Normal probability
 * plots of a factorial experiment (Mathcad `effectsgraph`).
 *
 * @param design - Experimental design matrix (`N x k`)
 * @param response - Response vector of length `N`
 * @param opts - Optional `{ maxOrder, factorNames }`
 * @returns Structured plot coordinates and reference thresholds
 */
export function effectsgraph(
  design: readonly (readonly number[])[],
  response: readonly number[] | Float64Array,
  opts?: EffectsOptions
): EffectsGraphResult {
  const mat = assertFiniteMatrix2D('effectsgraph', 'design', design, 2, 1);
  const y = assertFiniteVector('effectsgraph', 'response', response, 2);
  const n = mat.length;
  const k = mat[0].length;
  if (y.length !== n) {
    throw new RangeError(
      `effectsgraph: response length (${y.length}) must match design rows (${n})`
    );
  }

  const effRes = effects(mat, y, opts);
  const factorNames =
    opts?.factorNames !== undefined
      ? [...opts.factorNames]
      : Array.from({ length: k }, (_, j) => String.fromCharCode(65 + j));

  // Main effects series (exact per-level means, works for 2+ levels).
  const mainEffects: MainEffectSeries[] = [];
  for (let j = 0; j < k; j++) {
    const levelMap = new Map<number, { sum: number; count: number }>();
    for (let i = 0; i < n; i++) {
      const lv = mat[i][j];
      const entry = levelMap.get(lv) ?? { sum: 0, count: 0 };
      entry.sum += y[i];
      entry.count++;
      levelMap.set(lv, entry);
    }
    const levels = [...levelMap.keys()].sort((a, b) => a - b);
    const means = levels.map((lv) => {
      const e = levelMap.get(lv)!;
      return e.sum / e.count;
    });
    mainEffects.push({
      factor: factorNames[j],
      levels,
      means,
      effect: means.length >= 2 ? means[means.length - 1] - means[0] : 0,
    });
  }

  // Two-factor interaction grids.
  const interactions: InteractionSeries[] = [];
  const effByName = new Map<string, number>();
  for (let i = 0; i < effRes.names.length; i++) effByName.set(effRes.names[i], effRes.effects[i]);

  for (let a = 0; a < k; a++) {
    for (let b = a + 1; b < k; b++) {
      const cellMap = new Map<string, { la: number; lb: number; sum: number; count: number }>();
      for (let i = 0; i < n; i++) {
        const la = mat[i][a];
        const lb = mat[i][b];
        const key = `${la}\0${lb}`;
        const cell = cellMap.get(key) ?? { la, lb, sum: 0, count: 0 };
        cell.sum += y[i];
        cell.count++;
        cellMap.set(key, cell);
      }
      const grid = [...cellMap.values()]
        .sort((u, v) => u.la - v.la || u.lb - v.lb)
        .map((c) => ({ levelA: c.la, levelB: c.lb, mean: c.sum / c.count }));
      const pairName = `${factorNames[a]}:${factorNames[b]}`;
      interactions.push({
        factorA: factorNames[a],
        factorB: factorNames[b],
        grid,
        effect: effByName.get(pairName) ?? 0,
      });
    }
  }

  // Pareto ordering (descending |effect|).
  const indexed = effRes.names.map((name, i) => ({
    name,
    effect: effRes.effects[i],
    absEffect: Math.abs(effRes.effects[i]),
    pct: effRes.percentContribution[i],
  }));
  const paretoSorted = indexed.slice().sort((a, b) => b.absEffect - a.absEffect);
  let cum = 0;
  const pareto: ParetoEffectEntry[] = paretoSorted.map((item) => {
    cum += item.pct;
    return {
      name: item.name,
      effect: item.effect,
      absEffect: item.absEffect,
      cumulativePercent: Math.min(100, cum),
    };
  });

  // Half-normal plot (ascending |effect| vs half-normal quantile Phi^{-1}(0.5 + 0.5*(r - 0.5)/m)).
  const ascSorted = indexed.slice().sort((a, b) => a.absEffect - b.absEffect);
  const m = ascSorted.length;
  const halfNormal: HalfNormalEffectPoint[] = ascSorted.map((item, idx) => {
    const p = 0.5 + (0.5 * (idx + 0.5)) / m;
    return {
      name: item.name,
      absEffect: item.absEffect,
      theoreticalQuantile: _normalQuantileStd(p),
    };
  });

  return {
    mainEffects,
    interactions,
    pareto,
    halfNormal,
    grandMean: effRes.grandMean,
    thresholds: { pse: effRes.pse, me: effRes.me, sme: effRes.sme },
  };
}

// =============================================================================
// coefci & Residual
// =============================================================================

/** Minimal model-like input accepted by {@link coefci}. */
export interface CoefCiModelLike {
  /** Estimated parameter vector (`estimates` or `coefficients`). */
  readonly estimates?: readonly number[];
  /** Standard errors (`se` or `stderr`). */
  readonly se?: readonly number[];
  /** Error degrees of freedom (defaults to `Infinity` for asymptotic normal CI). */
  readonly dfError?: number;
}

function isNumericSeq(v: unknown): v is readonly number[] | Float64Array {
  return Array.isArray(v) || v instanceof Float64Array;
}

/**
 * Compute two-sided `(1 - alpha)` confidence intervals for regression coefficients
 * (MATLAB `coefci` / `coefCI`).
 *
 * Accepts either:
 * - `coefci(model, alpha?)` for a {@link LinearModel} or any `{ estimates, se, dfError? }` model
 * - `coefci(estimates, se, df?, alpha?)` with explicit coefficient vectors and degrees of freedom
 *
 * @param modelOrEstimates - Fitted model object or coefficient estimate vector
 * @param alphaOrSe - Significance level `alpha` (default `0.05`) when first arg is a model, or `se` vector
 * @param df - Residual degrees of freedom (`Infinity` for normal CI) when passing vectors
 * @param alpha - Significance level in `(0, 1)` (default `0.05`) when passing vectors
 * @returns Array of `[lower, upper]` confidence interval pairs
 */
export function coefci(
  model: LinearModelClass | CoefCiModelLike,
  alpha?: number
): Array<[number, number]>;
export function coefci(
  estimates: readonly number[] | Float64Array,
  se: readonly number[] | Float64Array,
  df?: number,
  alpha?: number
): Array<[number, number]>;
export function coefci(
  modelOrEstimates: LinearModelClass | CoefCiModelLike | readonly number[] | Float64Array,
  alphaOrSe?: number | readonly number[] | Float64Array,
  df: number = Infinity,
  alpha = 0.05
): Array<[number, number]> {
  if (modelOrEstimates instanceof LinearModelClass) {
    const a = alphaOrSe === undefined ? 0.05 : assertDoeFiniteNumber('coefci', 'alpha', alphaOrSe);
    return modelOrEstimates.coefCI(a);
  }

  let estVec: number[];
  let seVec: number[];
  let dof: number;
  let sig: number;

  if (isNumericSeq(modelOrEstimates)) {
    estVec = assertFiniteVector('coefci', 'estimates', modelOrEstimates, 1);
    seVec = assertFiniteVector('coefci', 'se', alphaOrSe, estVec.length);
    if (seVec.length !== estVec.length) {
      throw new RangeError(
        `coefci: se length (${seVec.length}) must match estimates length (${estVec.length})`
      );
    }
    dof = df;
    sig = alpha;
  } else if (modelOrEstimates !== null && typeof modelOrEstimates === 'object') {
    if (modelOrEstimates.estimates === undefined || modelOrEstimates.se === undefined) {
      throw new TypeError('coefci: model object must expose estimates and se arrays');
    }
    estVec = assertFiniteVector('coefci', 'model.estimates', modelOrEstimates.estimates, 1);
    seVec = assertFiniteVector('coefci', 'model.se', modelOrEstimates.se, estVec.length);
    if (seVec.length !== estVec.length) {
      throw new RangeError('coefci: model.se length must match model.estimates length');
    }
    dof = modelOrEstimates.dfError ?? Infinity;
    sig = alphaOrSe === undefined ? 0.05 : assertDoeFiniteNumber('coefci', 'alpha', alphaOrSe);
  } else {
    throw new TypeError(
      'coefci: first argument must be a LinearModel, model object, or estimates vector'
    );
  }

  assertDoeFiniteNumber('coefci', 'alpha', sig);
  if (sig <= 0 || sig >= 1) {
    throw new RangeError('coefci: alpha must lie strictly in (0, 1)');
  }
  if (typeof dof !== 'number' || Number.isNaN(dof) || dof <= 0) {
    throw new RangeError('coefci: df must be positive or Infinity');
  }

  const crit = Number.isFinite(dof)
    ? studentTQuantile(1 - sig / 2, dof)
    : _normalQuantileStd(1 - sig / 2);
  return estVec.map((est, j) => {
    if (seVec[j] < 0) throw new RangeError(`coefci: se[${j}] must be non-negative`);
    const half = crit * seVec[j];
    return [est - half, est + half];
  });
}

/** Residual type selector when extracting residuals from a {@link LinearModel}. */
export type ResidualType = 'raw' | 'pearson' | 'standardized' | 'studentized';

/**
 * Compute regression residuals (Mathcad `Residual`).
 *
 * Supports three calling conventions:
 * 1. `Residual(observed, predicted)` -> `observed[i] - predicted[i]`
 * 2. `Residual(X, y, beta)` -> `y[i] - (X * beta)[i]`
 * 3. `Residual(model, type?)` -> residuals from a {@link LinearModel} or {@link OlsResult}
 *
 * @param first - Observed vector, design matrix `X`, or fitted model
 * @param second - Predicted vector, response vector `y`, or residual type (`'raw' | 'pearson' | 'standardized' | 'studentized'`)
 * @param third - Coefficient vector `beta` when calling `Residual(X, y, beta)`
 * @returns Residual vector `number[]`
 */
export function Residual(
  observed: readonly number[] | Float64Array,
  predicted: readonly number[] | Float64Array
): number[];
export function Residual(
  X: readonly (readonly number[])[],
  y: readonly number[] | Float64Array,
  beta: readonly number[] | Float64Array
): number[];
export function Residual(model: LinearModelClass | OlsResult, type?: ResidualType): number[];
export function Residual(
  first:
    | readonly number[]
    | Float64Array
    | readonly (readonly number[])[]
    | LinearModelClass
    | OlsResult,
  second?: readonly number[] | Float64Array | ResidualType,
  third?: readonly number[] | Float64Array
): number[] {
  if (first instanceof LinearModelClass) {
    const kind = second === undefined ? 'raw' : second;
    if (kind !== 'raw' && kind !== 'pearson' && kind !== 'standardized' && kind !== 'studentized') {
      throw new TypeError(
        "Residual: type must be 'raw', 'pearson', 'standardized', or 'studentized'"
      );
    }
    return first.residuals[kind].slice();
  }

  if (
    first !== null &&
    typeof first === 'object' &&
    !Array.isArray(first) &&
    !(first instanceof Float64Array)
  ) {
    if ('residuals' in first && Array.isArray(first.residuals)) {
      return assertFiniteVector('Residual', 'model.residuals', first.residuals, 1);
    }
    throw new TypeError('Residual: unsupported model object');
  }

  if (third !== undefined) {
    const X = assertFiniteMatrix2D('Residual', 'X', first, 1, 1);
    const y = assertFiniteVector('Residual', 'y', second, X.length);
    const beta = assertFiniteVector('Residual', 'beta', third, X[0].length);
    if (y.length !== X.length) {
      throw new RangeError(`Residual: y length (${y.length}) must match X rows (${X.length})`);
    }
    if (beta.length !== X[0].length) {
      throw new RangeError(
        `Residual: beta length (${beta.length}) must match X columns (${X[0].length})`
      );
    }
    const fitted = matVecMul(X, beta);
    return y.map((yi, i) => yi - fitted[i]);
  }

  const obs = assertFiniteVector('Residual', 'observed', first, 1);
  const pred = assertFiniteVector('Residual', 'predicted', second, obs.length);
  if (obs.length !== pred.length) {
    throw new RangeError(
      `Residual: observed length (${obs.length}) must match predicted length (${pred.length})`
    );
  }
  return obs.map((v, i) => v - pred[i]);
}
