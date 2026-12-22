/**
 * Taguchi orthogonal arrays and robust parameter design (`taguchi`, `taguchiDOE`,
 * `taguchiTypes`, `mtaguchi`) with Signal-to-Noise (S/N) ratio analysis.
 *
 * Includes mathematically verified strength-2 orthogonal arrays:
 * `L4`, `L8`, `L9`, `L12`, `L16`, `L16b`, `L18`, `L25`, `L27`, `L32`.
 */
import { assertFiniteMatrix2D, assertDoePositiveInt } from '../experimental-design/helpers.js';
import { plackettburman } from '../experimental-design/factorial-designs.js';

/** Canonical Taguchi orthogonal array identifier. */
export type TaguchiArrayName =
  'L4' | 'L8' | 'L9' | 'L12' | 'L16' | 'L16b' | 'L18' | 'L25' | 'L27' | 'L32';

/** Descriptor for one Taguchi orthogonal array returned by {@link taguchiTypes}. */
export interface TaguchiTypeInfo {
  /** Array identifier (e.g. `'L4'`, `'L8'`, `'L9'`, `'L12'`, `'L16'`, `'L18'`, `'L27'`). */
  name: TaguchiArrayName;
  /** Number of experimental runs (rows). */
  numRuns: number;
  /** Maximum number of factors (columns). */
  maxFactors: number;
  /** Per-column number of levels (length `maxFactors`). */
  columnLevels: number[];
  /** Distinct level counts present in this array. */
  levels: number[];
  /** Whether the array has mixed level counts across columns (e.g. `L18` is `2^1 x 3^7`). */
  mixed: boolean;
  /** Concise specification string (e.g. `'2^7'`, `'3^4'`, `'2^1 x 3^7'`). */
  description: string;
}

/** Generate Rao-Hamming strength-2 orthogonal array `OA(q^m, (q^m - 1)/(q - 1), q, 2)` for prime `q`. */
function raoHammingPrimeOA(q: number, m: number): number[][] {
  const vecs: number[][] = [];
  const genVec = (prefix: number[]): void => {
    if (prefix.length === m) {
      for (const x of prefix) {
        if (x !== 0) {
          if (x === 1) vecs.push(prefix);
          return;
        }
      }
      return;
    }
    for (let d = 0; d < q; d++) genVec([...prefix, d]);
  };
  genVec([]);

  const rows: number[][] = [];
  const genRow = (prefix: number[]): void => {
    if (prefix.length === m) {
      const row = new Array<number>(vecs.length);
      for (let c = 0; c < vecs.length; c++) {
        let s = 0;
        for (let t = 0; t < m; t++) s += prefix[t] * vecs[c][t];
        row[c] = (s % q) + 1;
      }
      rows.push(row);
      return;
    }
    for (let d = 0; d < q; d++) genRow([...prefix, d]);
  };
  genRow([]);
  return rows;
}

/** Build `L16b` (`4^5`) orthogonal array over `GF(4) = F_2[x]/(x^2 + x + 1)`. */
function buildL16b(): number[][] {
  const add = [
    [0, 1, 2, 3],
    [1, 0, 3, 2],
    [2, 3, 0, 1],
    [3, 2, 1, 0],
  ];
  const mul = [
    [0, 0, 0, 0],
    [0, 1, 2, 3],
    [0, 2, 3, 1],
    [0, 3, 1, 2],
  ];
  const vecs: Array<[number, number]> = [
    [1, 0],
    [0, 1],
    [1, 1],
    [1, 2],
    [1, 3],
  ];
  const rows: number[][] = [];
  for (let a = 0; a < 4; a++) {
    for (let b = 0; b < 4; b++) {
      rows.push(vecs.map(([v0, v1]) => add[mul[a][v0]][mul[b][v1]] + 1));
    }
  }
  return rows;
}

/** Classic Taguchi L18 (`2^1 x 3^7`) mixed-level strength-2 orthogonal array. */
const L18_TABLE: readonly (readonly number[])[] = [
  [1, 1, 1, 1, 1, 1, 1, 1],
  [1, 1, 2, 2, 2, 2, 2, 2],
  [1, 1, 3, 3, 3, 3, 3, 3],
  [1, 2, 1, 1, 2, 2, 3, 3],
  [1, 2, 2, 2, 3, 3, 1, 1],
  [1, 2, 3, 3, 1, 1, 2, 2],
  [1, 3, 1, 2, 1, 3, 2, 3],
  [1, 3, 2, 3, 2, 1, 3, 1],
  [1, 3, 3, 1, 3, 2, 1, 2],
  [2, 1, 1, 3, 3, 2, 2, 1],
  [2, 1, 2, 1, 1, 3, 3, 2],
  [2, 1, 3, 2, 2, 1, 1, 3],
  [2, 2, 1, 2, 3, 1, 3, 2],
  [2, 2, 2, 3, 1, 2, 1, 3],
  [2, 2, 3, 1, 2, 3, 2, 1],
  [2, 3, 1, 3, 2, 3, 1, 2],
  [2, 3, 2, 1, 3, 1, 2, 3],
  [2, 3, 3, 2, 1, 2, 3, 1],
];

const TAGUCHI_CATALOG: readonly TaguchiTypeInfo[] = [
  {
    name: 'L4',
    numRuns: 4,
    maxFactors: 3,
    columnLevels: [2, 2, 2],
    levels: [2],
    mixed: false,
    description: '2^3',
  },
  {
    name: 'L8',
    numRuns: 8,
    maxFactors: 7,
    columnLevels: Array(7).fill(2),
    levels: [2],
    mixed: false,
    description: '2^7',
  },
  {
    name: 'L9',
    numRuns: 9,
    maxFactors: 4,
    columnLevels: [3, 3, 3, 3],
    levels: [3],
    mixed: false,
    description: '3^4',
  },
  {
    name: 'L12',
    numRuns: 12,
    maxFactors: 11,
    columnLevels: Array(11).fill(2),
    levels: [2],
    mixed: false,
    description: '2^11',
  },
  {
    name: 'L16',
    numRuns: 16,
    maxFactors: 15,
    columnLevels: Array(15).fill(2),
    levels: [2],
    mixed: false,
    description: '2^15',
  },
  {
    name: 'L16b',
    numRuns: 16,
    maxFactors: 5,
    columnLevels: [4, 4, 4, 4, 4],
    levels: [4],
    mixed: false,
    description: '4^5',
  },
  {
    name: 'L18',
    numRuns: 18,
    maxFactors: 8,
    columnLevels: [2, 3, 3, 3, 3, 3, 3, 3],
    levels: [2, 3],
    mixed: true,
    description: '2^1 x 3^7',
  },
  {
    name: 'L25',
    numRuns: 25,
    maxFactors: 6,
    columnLevels: [5, 5, 5, 5, 5, 5],
    levels: [5],
    mixed: false,
    description: '5^6',
  },
  {
    name: 'L27',
    numRuns: 27,
    maxFactors: 13,
    columnLevels: Array(13).fill(3),
    levels: [3],
    mixed: false,
    description: '3^13',
  },
  {
    name: 'L32',
    numRuns: 32,
    maxFactors: 31,
    columnLevels: Array(31).fill(2),
    levels: [2],
    mixed: false,
    description: '2^31',
  },
];

function buildTaguchiArray(name: TaguchiArrayName): number[][] {
  switch (name) {
    case 'L4':
      return raoHammingPrimeOA(2, 2);
    case 'L8':
      return raoHammingPrimeOA(2, 3);
    case 'L9':
      return raoHammingPrimeOA(3, 2);
    case 'L12':
      return plackettburman(11).map((row) => row.map((v) => (v < 0 ? 1 : 2)));
    case 'L16':
      return raoHammingPrimeOA(2, 4);
    case 'L16b':
      return buildL16b();
    case 'L18':
      return L18_TABLE.map((row) => [...row]);
    case 'L25':
      return raoHammingPrimeOA(5, 2);
    case 'L27':
      return raoHammingPrimeOA(3, 3);
    case 'L32':
      return raoHammingPrimeOA(2, 5);
  }
}

/** Filter options for {@link taguchiTypes}. */
export interface TaguchiTypesFilter {
  /** Require at least this many factor columns. */
  numFactors?: number;
  /** Require support for this level count (e.g. `2`, `3`, `4`, `5`). */
  levels?: number;
  /** Require at most this many runs. */
  maxRuns?: number;
}

/**
 * List available standard Taguchi orthogonal arrays with run counts, column capacities, and
 * level structures (MATLAB `taguchiTypes`).
 *
 * @param filter - Optional filter by `numFactors`, `levels`, and/or `maxRuns`
 * @returns Array of matching Taguchi orthogonal array descriptors
 */
export function taguchiTypes(filter?: TaguchiTypesFilter): TaguchiTypeInfo[] {
  let list = TAGUCHI_CATALOG.map((info) => ({
    ...info,
    columnLevels: [...info.columnLevels],
    levels: [...info.levels],
  }));
  if (filter?.numFactors !== undefined) {
    const nf = assertDoePositiveInt('taguchiTypes', 'numFactors', filter.numFactors);
    list = list.filter((e) => e.maxFactors >= nf);
  }
  if (filter?.levels !== undefined) {
    const lv = assertDoePositiveInt('taguchiTypes', 'levels', filter.levels);
    list = list.filter((e) => e.levels.includes(lv));
  }
  if (filter?.maxRuns !== undefined) {
    const mx = assertDoePositiveInt('taguchiTypes', 'maxRuns', filter.maxRuns);
    list = list.filter((e) => e.numRuns <= mx);
  }
  return list;
}

/** Select the smallest catalog Taguchi orthogonal array accommodating per-factor level counts. */
function selectTaguchiForLevels(
  fn: string,
  factorLevels: readonly number[]
): {
  info: TaguchiTypeInfo;
  columnMap: number[];
} {
  if (!Array.isArray(factorLevels) || factorLevels.length === 0) {
    throw new RangeError(`${fn}: factorLevels must be a non-empty array of integers >= 2`);
  }
  const req = factorLevels.map((lv, j) => {
    const v = assertDoePositiveInt(fn, `factorLevels[${j}]`, lv);
    if (v < 2) throw new RangeError(`${fn}: factorLevels[${j}] must be at least 2`);
    return v;
  });

  for (const info of TAGUCHI_CATALOG) {
    if (info.maxFactors < req.length) continue;
    const avail = info.columnLevels.map((lv, idx) => ({ lv, idx, used: false }));
    const colMap: number[] = [];
    let ok = true;
    for (const needed of req) {
      const hit = avail.find((c) => !c.used && c.lv === needed);
      if (!hit) {
        ok = false;
        break;
      }
      hit.used = true;
      colMap.push(hit.idx);
    }
    if (ok) return { info, columnMap: colMap };
  }

  throw new RangeError(
    `${fn}: no standard Taguchi orthogonal array accommodates factor levels [${req.join(', ')}]`
  );
}

/** Options for {@link taguchi}. */
export interface TaguchiOptions {
  /** Number of columns to keep when specifying an array by name (defaults to all columns). */
  numFactors?: number;
  /** Number of levels per factor when specifying `arrayNameOrSpec` as a factor count (default `2`). */
  levels?: number;
  /** Optional custom numeric level values per factor to map 1-based level indices into natural units. */
  levelValues?: readonly (readonly number[])[];
}

function resolveTaguchiSpec(
  fn: string,
  spec: TaguchiArrayName | number | readonly number[],
  opts?: TaguchiOptions
): { info: TaguchiTypeInfo; design: number[][]; columnLevels: number[] } {
  let info: TaguchiTypeInfo;
  let colMap: number[];

  if (typeof spec === 'string') {
    const norm = spec.trim();
    const hit = TAGUCHI_CATALOG.find((e) => e.name.toLowerCase() === norm.toLowerCase());
    if (!hit) {
      throw new RangeError(
        `${fn}: unknown Taguchi array '${spec}' (supported: ${TAGUCHI_CATALOG.map((e) => e.name).join(', ')})`
      );
    }
    info = hit;
    const keep =
      opts?.numFactors === undefined
        ? hit.maxFactors
        : assertDoePositiveInt(fn, 'numFactors', opts.numFactors, hit.maxFactors);
    colMap = Array.from({ length: keep }, (_, i) => i);
  } else if (typeof spec === 'number') {
    const k = assertDoePositiveInt(fn, 'numFactors', spec);
    const lv = opts?.levels === undefined ? 2 : assertDoePositiveInt(fn, 'levels', opts.levels);
    const sel = selectTaguchiForLevels(fn, new Array<number>(k).fill(lv));
    info = sel.info;
    colMap = sel.columnMap;
  } else if (Array.isArray(spec)) {
    const sel = selectTaguchiForLevels(fn, spec);
    info = sel.info;
    colMap = sel.columnMap;
  } else {
    throw new TypeError(
      `${fn}: specification must be an array name ('L4'..'L32'), factor count, or level counts array`
    );
  }

  const full = buildTaguchiArray(info.name);
  const columnLevels = colMap.map((c) => info.columnLevels[c]);
  let design = full.map((row) => colMap.map((c) => row[c]));

  if (opts?.levelValues !== undefined) {
    if (!Array.isArray(opts.levelValues) || opts.levelValues.length !== colMap.length) {
      throw new RangeError(`${fn}: levelValues length must equal ${colMap.length}`);
    }
    design = design.map((row) =>
      row.map((lvIdx, j) => {
        const vals = opts.levelValues![j];
        if (!Array.isArray(vals) || vals.length !== columnLevels[j]) {
          throw new RangeError(`${fn}: levelValues[${j}] must have length ${columnLevels[j]}`);
        }
        const v = vals[lvIdx - 1];
        if (typeof v !== 'number' || !Number.isFinite(v)) {
          throw new RangeError(`${fn}: levelValues[${j}] must contain finite numbers`);
        }
        return v;
      })
    );
  }

  return { info, design, columnLevels };
}

/**
 * Generate a Taguchi orthogonal array design matrix (Mathcad `taguchi`).
 *
 * Accepts an array name (`'L4'`, `'L8'`, `'L9'`, `'L12'`, `'L16'`, `'L16b'`, `'L18'`, `'L25'`,
 * `'L27'`, `'L32'`), a factor count `numFactors` (with optional `{ levels }`), or an explicit
 * per-factor level count array such as `[2, 3, 3, 3]`.
 *
 * @param spec - Taguchi array name, factor count, or per-factor level counts
 * @param opts - Optional `{ numFactors, levels, levelValues }`
 * @returns Orthogonal array matrix (`numRuns x numFactors`, 1-based levels by default)
 */
export function taguchi(
  spec: TaguchiArrayName | number | readonly number[],
  opts?: TaguchiOptions
): number[][] {
  return resolveTaguchiSpec('taguchi', spec, opts).design;
}

/** Signal-to-noise (S/N) ratio optimization goal for Taguchi robust design. */
export type TaguchiSNGoal = 'larger-is-better' | 'smaller-is-better' | 'nominal-is-best';

/** Per-factor S/N response table row. */
export interface TaguchiResponseRow {
  /** Factor name. */
  factor: string;
  /** Mean S/N ratio per 1-based factor level. */
  levelMeans: number[];
  /** Range `max(levelMeans) - min(levelMeans)`. */
  delta: number;
  /** Importance rank (`1` = largest delta). */
  rank: number;
  /** Optimal 1-based level index maximizing S/N ratio. */
  optimalLevel: number;
}

/** Signal-to-Noise analysis summary returned by `taguchiDOE().snRatio(...)`. */
export interface TaguchiSNAnalysis {
  /** S/N ratio (in dB) for every inner-array run. */
  snRatios: number[];
  /** Mean response for every inner-array run. */
  runMeans: number[];
  /** Optimization goal used. */
  goal: TaguchiSNGoal;
  /** Factor-level S/N response table with delta and rank. */
  responseTable: TaguchiResponseRow[];
  /** Optimal 1-based level vector maximizing S/N across all factors. */
  optimalLevels: number[];
}

/** Compute Taguchi S/N ratios and factor-level response table. */
function analyzeTaguchiSN(
  design: readonly (readonly number[])[],
  columnLevels: readonly number[],
  factorNames: readonly string[],
  responses: readonly (readonly number[])[],
  goal: TaguchiSNGoal
): TaguchiSNAnalysis {
  const nRuns = design.length;
  const k = design[0].length;
  const respMat = assertFiniteMatrix2D('taguchiDOE.snRatio', 'responses', responses, nRuns, 1);
  if (respMat.length !== nRuns) {
    throw new RangeError(
      `taguchiDOE.snRatio: responses row count (${respMat.length}) must equal design runs (${nRuns})`
    );
  }
  if (goal !== 'larger-is-better' && goal !== 'smaller-is-better' && goal !== 'nominal-is-best') {
    throw new TypeError(
      "taguchiDOE.snRatio: goal must be 'larger-is-better', 'smaller-is-better', or 'nominal-is-best'"
    );
  }

  const snRatios = new Array<number>(nRuns);
  const runMeans = new Array<number>(nRuns);

  for (let i = 0; i < nRuns; i++) {
    const row = respMat[i];
    const m = row.length;
    let sum = 0;
    for (let t = 0; t < m; t++) sum += row[t];
    const mean = sum / m;
    runMeans[i] = mean;

    if (goal === 'larger-is-better') {
      let invSqSum = 0;
      for (let t = 0; t < m; t++) {
        if (row[t] === 0) {
          throw new RangeError(
            `taguchiDOE.snRatio: larger-is-better requires non-zero responses (run ${i})`
          );
        }
        invSqSum += 1 / (row[t] * row[t]);
      }
      snRatios[i] = -10 * Math.log10(invSqSum / m);
    } else if (goal === 'smaller-is-better') {
      let sqSum = 0;
      for (let t = 0; t < m; t++) sqSum += row[t] * row[t];
      snRatios[i] = sqSum === 0 ? Infinity : -10 * Math.log10(sqSum / m);
    } else {
      if (m < 2) {
        throw new RangeError(
          'taguchiDOE.snRatio: nominal-is-best requires at least 2 replicates per run'
        );
      }
      let ss = 0;
      for (let t = 0; t < m; t++) ss += (row[t] - mean) ** 2;
      const variance = ss / (m - 1);
      snRatios[i] = variance === 0 ? Infinity : 10 * Math.log10((mean * mean) / variance);
    }
  }

  // Factor-level S/N mean response table.
  const rawRows: Array<{
    factor: string;
    levelMeans: number[];
    delta: number;
    optimalLevel: number;
  }> = [];
  for (let j = 0; j < k; j++) {
    const nLv = columnLevels[j];
    const sums = new Array<number>(nLv).fill(0);
    const cnts = new Array<number>(nLv).fill(0);
    for (let i = 0; i < nRuns; i++) {
      const lv = design[i][j] - 1;
      if (lv >= 0 && lv < nLv) {
        sums[lv] += snRatios[i];
        cnts[lv]++;
      }
    }
    const levelMeans = sums.map((s, idx) => (cnts[idx] > 0 ? s / cnts[idx] : NaN));
    let minM = Infinity;
    let maxM = -Infinity;
    let optLv = 1;
    for (let idx = 0; idx < nLv; idx++) {
      if (levelMeans[idx] < minM) minM = levelMeans[idx];
      if (levelMeans[idx] > maxM) {
        maxM = levelMeans[idx];
        optLv = idx + 1;
      }
    }
    rawRows.push({
      factor: factorNames[j],
      levelMeans,
      delta: maxM - minM,
      optimalLevel: optLv,
    });
  }

  const order = Array.from({ length: k }, (_, j) => j).sort(
    (a, b) => rawRows[b].delta - rawRows[a].delta
  );
  const ranks = new Array<number>(k);
  for (let r = 0; r < k; r++) ranks[order[r]] = r + 1;

  const responseTable: TaguchiResponseRow[] = rawRows.map((row, j) => ({
    ...row,
    rank: ranks[j],
  }));

  return {
    snRatios,
    runMeans,
    goal,
    responseTable,
    optimalLevels: rawRows.map((r) => r.optimalLevel),
  };
}

/** Options for {@link taguchiDOE}. */
export interface TaguchiDOEOptions extends TaguchiOptions {
  /** Factor display names (defaults to `['A', 'B', ...]`). */
  factorNames?: readonly string[];
}

/** Structured Taguchi DOE object returned by {@link taguchiDOE}. */
export interface TaguchiDOEResult {
  /** Orthogonal array design matrix (`numRuns x numFactors`). */
  design: number[][];
  /** Underlying 1-based level-index orthogonal array. */
  levelDesign: number[][];
  /** Selected Taguchi array name (e.g. `'L9'`, `'L18'`). */
  arrayName: TaguchiArrayName;
  /** Number of experimental runs. */
  numRuns: number;
  /** Number of control factors. */
  numFactors: number;
  /** Level count per factor column. */
  levels: number[];
  /** Factor display names. */
  factorNames: string[];
  /**
   * Compute Taguchi Signal-to-Noise (S/N) ratios (`'larger-is-better'`, `'smaller-is-better'`,
   * `'nominal-is-best'`) and factor-level response table for replicate response matrix `responses`
   * (`numRuns x numReplicates`).
   */
  snRatio: (responses: readonly (readonly number[])[], goal?: TaguchiSNGoal) => TaguchiSNAnalysis;
}

/**
 * Construct a structured Taguchi Design of Experiments object with orthogonal array metadata
 * and built-in Signal-to-Noise (S/N) ratio analysis (MATLAB `taguchiDOE`).
 *
 * @param spec - Taguchi array name (`'L4'`..`'L32'`), factor count, or per-factor level counts
 * @param opts - Optional `{ numFactors, levels, levelValues, factorNames }`
 * @returns Structured Taguchi DOE object
 */
export function taguchiDOE(
  spec: TaguchiArrayName | number | readonly number[],
  opts?: TaguchiDOEOptions
): TaguchiDOEResult {
  const { info, design, columnLevels } = resolveTaguchiSpec('taguchiDOE', spec, opts);
  const { design: levelDesign } = resolveTaguchiSpec('taguchiDOE', spec, {
    numFactors: opts?.numFactors,
    levels: opts?.levels,
  });
  const k = design[0].length;
  const factorNames =
    opts?.factorNames !== undefined
      ? [...opts.factorNames]
      : Array.from({ length: k }, (_, j) => String.fromCharCode(65 + j));
  if (factorNames.length !== k) {
    throw new RangeError(`taguchiDOE: factorNames length (${factorNames.length}) must equal ${k}`);
  }

  return {
    design,
    levelDesign,
    arrayName: info.name,
    numRuns: design.length,
    numFactors: k,
    levels: columnLevels,
    factorNames,
    snRatio: (responses, goal = 'larger-is-better') =>
      analyzeTaguchiSN(levelDesign, columnLevels, factorNames, responses, goal),
  };
}

/** Result returned by {@link mtaguchi} for crossed inner × outer Taguchi robust parameter design. */
export interface MTaguchiResult {
  /** Control-factor inner orthogonal array (`numInnerRuns x numControlFactors`). */
  innerDesign: number[][];
  /** Noise-factor outer orthogonal array (`numOuterRuns x numNoiseFactors`). */
  outerDesign: number[][];
  /** Crossed Cartesian product design (`(numInnerRuns * numOuterRuns) x (kControl + kNoise)`). */
  crossedDesign: number[][];
  /** Selected inner Taguchi array name. */
  innerArrayName: TaguchiArrayName;
  /** Selected outer Taguchi array name. */
  outerArrayName: TaguchiArrayName;
  /** Number of inner-array runs. */
  numInnerRuns: number;
  /** Number of outer-array runs. */
  numOuterRuns: number;
  /** Total crossed runs (`numInnerRuns * numOuterRuns`). */
  totalRuns: number;
  /** Analyze S/N ratios over an `numInnerRuns x numOuterRuns` response matrix. */
  analyzeSN: (responses: readonly (readonly number[])[], goal?: TaguchiSNGoal) => TaguchiSNAnalysis;
}

/**
 * Construct a mixed-level or crossed (inner control array × outer noise array) Taguchi robust
 * parameter design (Mathcad `mtaguchi`).
 *
 * - Single-argument form `mtaguchi(factorLevels)` selects a mixed-level orthogonal array
 *   (e.g. `L18` for `[2, 3, 3, 3]`) and returns its design matrix `number[][]`.
 * - Two-argument form `mtaguchi(innerSpec, outerSpec)` crosses an inner control orthogonal array
 *   with an outer noise orthogonal array, returning `{ innerDesign, outerDesign, crossedDesign, analyzeSN, ... }`.
 *
 * @param innerOrLevels - Per-factor level counts (for mixed-level OA) or inner control array spec
 * @param outerSpec - Optional outer noise array spec (`TaguchiArrayName`, factor count, or level counts)
 * @returns Mixed-level orthogonal array matrix (1-arg) or crossed {@link MTaguchiResult} (2-arg)
 */
export function mtaguchi(factorLevels: readonly number[]): number[][];
export function mtaguchi(
  innerSpec: TaguchiArrayName | number | readonly number[],
  outerSpec: TaguchiArrayName | number | readonly number[]
): MTaguchiResult;
export function mtaguchi(
  innerOrLevels: TaguchiArrayName | number | readonly number[],
  outerSpec?: TaguchiArrayName | number | readonly number[]
): number[][] | MTaguchiResult {
  if (outerSpec === undefined) {
    return resolveTaguchiSpec('mtaguchi', innerOrLevels).design;
  }

  const inner = resolveTaguchiSpec('mtaguchi', innerOrLevels);
  const outer = resolveTaguchiSpec('mtaguchi', outerSpec);
  const nInner = inner.design.length;
  const nOuter = outer.design.length;
  const crossedDesign: number[][] = [];
  for (let i = 0; i < nInner; i++) {
    for (let j = 0; j < nOuter; j++) {
      crossedDesign.push([...inner.design[i], ...outer.design[j]]);
    }
  }
  const factorNames = Array.from({ length: inner.design[0].length }, (_, j) =>
    String.fromCharCode(65 + j)
  );

  return {
    innerDesign: inner.design,
    outerDesign: outer.design,
    crossedDesign,
    innerArrayName: inner.info.name,
    outerArrayName: outer.info.name,
    numInnerRuns: nInner,
    numOuterRuns: nOuter,
    totalRuns: crossedDesign.length,
    analyzeSN: (responses, goal = 'larger-is-better') =>
      analyzeTaguchiSN(inner.design, inner.columnLevels, factorNames, responses, goal),
  };
}
