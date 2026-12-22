/**
 * Factorial, fractional factorial, Plackett-Burman screening, foldover, and blocking
 * experimental design generators (MATLAB & Mathcad DOE parity).
 *
 * Implements:
 * - {@link fullfact}, {@link fullFactorialDOE}, {@link ff2n}
 * - {@link fracfact}, {@link fractfact}, {@link fracfactgen}, {@link fractionalFactorialDOE},
 *   {@link fractionalFactorialTypes}, {@link fractalias}, {@link fractresol}, {@link fractruns}
 * - {@link plackettburman}, {@link quickscreen}, {@link foldover}, {@link doeBlock}
 */
import {
  assertDoeNonNegativeInt,
  assertDoePositiveInt,
  assertFiniteMatrix2D,
  makeInternalRng,
  type DoeSeed,
} from './helpers.js';

const MAX_FULLFACT_RUNS = 1_000_000;
const MAX_2LEVEL_FACTORS = 20;

/** Options for {@link fullfact}. */
export interface FullFactOptions {
  /**
   * When `true`, map each factor's levels linearly onto `[-1, 1]` (or `[0]` for a 1-level factor).
   * Defaults to `false` (MATLAB 1-based integer levels `1..n_i`).
   */
  coded?: boolean;
}

/**
 * Generate a full factorial design matrix with the specified number of levels per factor
 * (MATLAB `fullfact` convention: 1-based levels with the first factor varying fastest).
 *
 * @param levels - Positive integer level counts `[n_1, n_2, ..., n_k]`
 * @param opts - Optional `{ coded }` flag (`false` by default for MATLAB 1-based levels)
 * @returns Design matrix of shape `(n_1 * ... * n_k) x k`
 * @throws TypeError if `levels` is not an array of integers
 * @throws RangeError if `levels` is empty, contains values `< 1`, or exceeds `1,000,000` runs
 */
export function fullfact(levels: readonly number[], opts?: FullFactOptions): number[][] {
  if (!Array.isArray(levels)) {
    throw new TypeError('fullfact: levels must be an array of positive integers');
  }
  const k = levels.length;
  if (k === 0) {
    throw new RangeError('fullfact: levels must be non-empty');
  }
  const nLevels = new Array<number>(k);
  let totalRuns = 1;
  for (let j = 0; j < k; j++) {
    const lv = assertDoePositiveInt('fullfact', `levels[${j}]`, levels[j]);
    nLevels[j] = lv;
    totalRuns *= lv;
    if (totalRuns > MAX_FULLFACT_RUNS) {
      throw new RangeError(`fullfact: total run count exceeds limit (${MAX_FULLFACT_RUNS})`);
    }
  }

  const coded = opts?.coded === true;
  const design: number[][] = Array.from({ length: totalRuns }, () => new Array<number>(k));

  // MATLAB convention: factor 0 varies fastest (stride 1), factor j has stride prod_{m<j} n_m.
  let stride = 1;
  for (let j = 0; j < k; j++) {
    const lv = nLevels[j];
    for (let r = 0; r < totalRuns; r++) {
      const idx = Math.floor(r / stride) % lv;
      if (coded) {
        design[r][j] = lv === 1 ? 0 : -1 + (2 * idx) / (lv - 1);
      } else {
        design[r][j] = idx + 1;
      }
    }
    stride *= lv;
  }

  return design;
}

/** Options for {@link fullFactorialDOE}. */
export interface FullFactorialDOEOptions {
  /** Factor display names (defaults to `['X1', 'X2', ...]`). */
  factorNames?: readonly string[];
  /** Custom numeric level values per factor (length must match `levels[j]`). */
  levelValues?: readonly (readonly number[])[];
  /** Number of replicates of the full factorial design (default `1`). */
  replicates?: number;
  /** Number of center points (all 0 in coded space / midpoint in natural space) to append (default `0`). */
  centerPoints?: number;
  /** Randomize run order (default `false`). */
  randomize?: boolean;
  /** Seed for deterministic randomization. */
  seed?: DoeSeed;
}

/** Structured full factorial DOE result returned by {@link fullFactorialDOE}. */
export interface FullFactorialDOEResult {
  /** Design matrix in natural/level units (`levelValues` if provided, otherwise 1-based levels). */
  design: number[][];
  /** Coded design matrix in `[-1, 1]`. */
  codedDesign: number[][];
  /** Factor names. */
  factorNames: string[];
  /** Number of levels per factor. */
  levels: number[];
  /** Total number of runs. */
  numRuns: number;
  /** Number of factors. */
  numFactors: number;
  /** 1-based run order mapping to the unrandomized standard order. */
  standardOrder: number[];
}

/**
 * Construct a full factorial Design of Experiments object with optional level values,
 * replicates, center points, and randomization (MATLAB `fullFactorialDOE`).
 *
 * @param levels - Array of positive integer level counts per factor
 * @param opts - Optional factor names, level values, replicates, center points, and randomization
 * @returns Full factorial DOE object
 */
export function fullFactorialDOE(
  levels: readonly number[],
  opts?: FullFactorialDOEOptions
): FullFactorialDOEResult {
  const baseIdx = fullfact(levels, { coded: false });
  const baseCoded = fullfact(levels, { coded: true });
  const k = levels.length;
  const factorNames =
    opts?.factorNames !== undefined
      ? [...opts.factorNames]
      : Array.from({ length: k }, (_, j) => `X${j + 1}`);
  if (factorNames.length !== k) {
    throw new RangeError(
      `fullFactorialDOE: factorNames length (${factorNames.length}) must equal ${k}`
    );
  }

  let levelValues: number[][] | null = null;
  if (opts?.levelValues !== undefined) {
    if (!Array.isArray(opts.levelValues) || opts.levelValues.length !== k) {
      throw new RangeError(`fullFactorialDOE: levelValues must have length ${k}`);
    }
    levelValues = opts.levelValues.map((vals, j) => {
      if (!Array.isArray(vals) || vals.length !== levels[j]) {
        throw new RangeError(`fullFactorialDOE: levelValues[${j}] must have length ${levels[j]}`);
      }
      return vals.map((v) => {
        if (typeof v !== 'number' || !Number.isFinite(v)) {
          throw new RangeError(`fullFactorialDOE: levelValues[${j}] must contain finite numbers`);
        }
        return v;
      });
    });
  }

  const replicates =
    opts?.replicates === undefined
      ? 1
      : assertDoePositiveInt('fullFactorialDOE', 'replicates', opts.replicates);
  const centerPoints =
    opts?.centerPoints === undefined
      ? 0
      : assertDoeNonNegativeInt('fullFactorialDOE', 'centerPoints', opts.centerPoints);

  const design: number[][] = [];
  const codedDesign: number[][] = [];

  for (let rep = 0; rep < replicates; rep++) {
    for (let r = 0; r < baseIdx.length; r++) {
      const idxRow = baseIdx[r];
      const codedRow = baseCoded[r].slice();
      const natRow = levelValues ? idxRow.map((lv, j) => levelValues![j][lv - 1]) : idxRow.slice();
      design.push(natRow);
      codedDesign.push(codedRow);
    }
  }

  if (centerPoints > 0) {
    const natCenter = levelValues
      ? levelValues.map((vals) => 0.5 * (Math.min(...vals) + Math.max(...vals)))
      : levels.map((lv) => (lv + 1) / 2);
    const codedCenter = new Array<number>(k).fill(0);
    for (let c = 0; c < centerPoints; c++) {
      design.push(natCenter.slice());
      codedDesign.push(codedCenter.slice());
    }
  }

  const n = design.length;
  const standardOrder = Array.from({ length: n }, (_, i) => i + 1);

  if (opts?.randomize) {
    const rng = makeInternalRng('fullFactorialDOE', opts.seed);
    for (let i = n - 1; i > 0; i--) {
      const j = rng.nextInt(i + 1);
      [design[i], design[j]] = [design[j], design[i]];
      [codedDesign[i], codedDesign[j]] = [codedDesign[j], codedDesign[i]];
      [standardOrder[i], standardOrder[j]] = [standardOrder[j], standardOrder[i]];
    }
  }

  return {
    design,
    codedDesign,
    factorNames,
    levels: [...levels],
    numRuns: n,
    numFactors: k,
    standardOrder,
  };
}

/** Options for {@link ff2n}. */
export interface Ff2nOptions {
  /** When `true`, return `-1/+1` coded levels instead of MATLAB `0/1` levels (default `false`). */
  coded?: boolean;
}

/**
 * Generate a 2-level full factorial design for `n` factors (`2^n x n`), matching MATLAB `ff2n`.
 *
 * Rows follow standard binary counting order `0 .. 2^n - 1` (first column is the most significant
 * bit, last column varies fastest). Values are `0` and `1` by default, or `-1` and `+1` when
 * `{ coded: true }` is specified.
 *
 * @param n - Number of factors (positive integer `1..20`)
 * @param opts - Optional `{ coded }` flag
 * @returns `2^n x n` design matrix
 */
export function ff2n(n: number, opts?: Ff2nOptions): number[][] {
  const k = assertDoePositiveInt('ff2n', 'n', n, MAX_2LEVEL_FACTORS);
  const rows = 1 << k;
  const coded = opts?.coded === true;
  const out: number[][] = new Array(rows);
  for (let r = 0; r < rows; r++) {
    const row = new Array<number>(k);
    for (let j = 0; j < k; j++) {
      const bit = (r >> (k - 1 - j)) & 1;
      row[j] = coded ? (bit === 1 ? 1 : -1) : bit;
    }
    out[r] = row;
  }
  return out;
}

// =============================================================================
// GF(2) fractional factorial algebra & generator engine
// =============================================================================

interface ParsedGeneratorTerm {
  sign: 1 | -1;
  letters: string[];
  mask: number;
  raw: string;
}

function popcount32(x: number): number {
  let v = x >>> 0;
  let c = 0;
  while (v !== 0) {
    v &= v - 1;
    c++;
  }
  return c;
}

function factorLetter(index: number): string {
  if (index < 26) return String.fromCharCode(97 + index);
  return `x${index + 1}`;
}

function maskToWord(mask: number, names?: readonly string[]): string {
  if (mask === 0) return 'I';
  let out = '';
  for (let i = 0; i < 30; i++) {
    if ((mask & (1 << i)) !== 0) {
      out += names ? names[i] : String.fromCharCode(65 + i);
    }
  }
  return out;
}

/** Parse a generator string `'a b c abc'` or string array `['a', 'b', 'c', 'abc']`. */
function parseGenerators(
  fn: string,
  gen: string | readonly string[]
): {
  terms: ParsedGeneratorTerm[];
  baseLetters: string[];
  k: number;
  n: number;
} {
  let parts: string[];
  if (typeof gen === 'string') {
    parts = gen
      .trim()
      .split(/[\s,]+/)
      .filter((s) => s.length > 0);
  } else if (Array.isArray(gen)) {
    parts = [];
    for (let i = 0; i < gen.length; i++) {
      if (typeof gen[i] !== 'string' || gen[i].trim().length === 0) {
        throw new TypeError(`${fn}: generator[${i}] must be a non-empty string`);
      }
      parts.push(gen[i].trim());
    }
  } else {
    throw new TypeError(`${fn}: generators must be a string or string array`);
  }

  if (parts.length === 0) {
    throw new RangeError(`${fn}: generators must not be empty`);
  }

  const baseOrder: string[] = [];
  const baseIndex = new Map<string, number>();

  const parsedRaw = parts.map((raw) => {
    let s = raw;
    let sign: 1 | -1 = 1;
    if (s.startsWith('-')) {
      sign = -1;
      s = s.slice(1);
    } else if (s.startsWith('+')) {
      s = s.slice(1);
    }
    if (!/^[A-Za-z]+$/.test(s)) {
      throw new SyntaxError(`${fn}: invalid generator term '${raw}'`);
    }
    const letters = s.toLowerCase().split('');
    for (const ch of letters) {
      if (!baseIndex.has(ch)) {
        baseIndex.set(ch, baseOrder.length);
        baseOrder.push(ch);
      }
    }
    return { sign, letters, raw };
  });

  const k = baseOrder.length;
  if (k > MAX_2LEVEL_FACTORS) {
    throw new RangeError(`${fn}: too many base factors (${k} > ${MAX_2LEVEL_FACTORS})`);
  }

  const terms: ParsedGeneratorTerm[] = parsedRaw.map(({ sign, letters, raw }) => {
    let mask = 0;
    for (const ch of letters) {
      const bit = baseIndex.get(ch)!;
      mask ^= 1 << bit;
    }
    if (mask === 0) {
      throw new RangeError(`${fn}: generator term '${raw}' cancels to identity`);
    }
    return { sign, letters, mask, raw };
  });

  return { terms, baseLetters: baseOrder, k, n: terms.length };
}

/**
 * Build the defining relation group `G` (over all `n` factor bits) from parsed generators.
 * Each entry has `{ mask, sign }` where `mask` is an `n`-bit word over factors `0..n-1`.
 */
function buildDefiningGroup(
  terms: readonly ParsedGeneratorTerm[],
  k: number
): Array<{ mask: number; sign: 1 | -1 }> {
  const n = terms.length;
  // Identify which columns are the k basic columns (single base letters) vs generated columns.
  // More generally, express each column as a linear combination of the k base bits;
  // find a basis of size k (pivoting in GF(2)) so even reordered generators work cleanly!
  const colMasks = terms.map((t) => t.mask);
  const colSigns = terms.map((t) => t.sign);

  // Build parity-check relations: find a basis of k linearly independent columns,
  // express each remaining column as XOR of basis columns.
  const basisCols: number[] = [];
  const basisReduced: Array<{ vec: number; combo: number; sign: 1 | -1 }> = [];
  const definingWords: Array<{ mask: number; sign: 1 | -1 }> = [];

  for (let col = 0; col < n; col++) {
    let v = colMasks[col];
    let combo = 1 << col;
    let sign: 1 | -1 = colSigns[col];
    for (const b of basisReduced) {
      const leadBit = 31 - Math.clz32(b.vec);
      if ((v & (1 << leadBit)) !== 0) {
        v ^= b.vec;
        combo ^= b.combo;
        sign = sign === b.sign ? 1 : -1;
      }
    }
    if (v !== 0) {
      basisCols.push(col);
      basisReduced.push({ vec: v, combo, sign });
    } else {
      definingWords.push({ mask: combo, sign });
    }
  }

  // Suppress unused warning on k (rank may be <= k if not all base letters appear as singletons).
  void k;
  void basisCols;

  // Generate the full abelian group of size 2^(definingWords.length).
  const group: Array<{ mask: number; sign: 1 | -1 }> = [{ mask: 0, sign: 1 }];
  for (const w of definingWords) {
    const curLen = group.length;
    for (let i = 0; i < curLen; i++) {
      group.push({
        mask: group[i].mask ^ w.mask,
        sign: group[i].sign === w.sign ? 1 : -1,
      });
    }
  }
  return group;
}

/**
 * Generate a 2-level fractional factorial design from a generator string or array of generator
 * terms (MATLAB `fracfact`).
 *
 * Example: `fracfact('a b c abc')` generates an `8 x 4` Resolution IV half-fraction `2^(4-1)`
 * with values in `{-1, +1}`.
 *
 * @param generators - Space-separated generator string (e.g. `'a b c abc'`) or array of terms
 * @returns Coded design matrix (`2^k x n`) with entries in `{-1, +1}`
 */
export function fracfact(generators: string | readonly string[]): number[][] {
  const { terms, k } = parseGenerators('fracfact', generators);
  const base = ff2n(k, { coded: true });
  const nRuns = base.length;
  const nCols = terms.length;
  const out: number[][] = Array.from({ length: nRuns }, () => new Array<number>(nCols));

  for (let r = 0; r < nRuns; r++) {
    const baseRow = base[r];
    for (let c = 0; c < nCols; c++) {
      const term = terms[c];
      let val: number = term.sign;
      let m = term.mask;
      for (let b = 0; b < k && m !== 0; b++, m >>= 1) {
        if ((m & 1) !== 0) val *= baseRow[b];
      }
      out[r][c] = val;
    }
  }
  return out;
}

/** Standard minimum-aberration 2^(n - p) fractional factorial catalog (Box, Hunter & Hunter). */
export interface FractionalFactorialTypeInfo {
  /** Canonical design identifier (e.g. `'2^(4-1)_IV'`). */
  type: string;
  /** Number of factors `n`. */
  numFactors: number;
  /** Number of runs `2^k`. */
  numRuns: number;
  /** Fraction denominator `2^(n - k)` (e.g. `2` for half-fraction, `4` for quarter-fraction). */
  fraction: number;
  /** Design resolution (e.g. `3`, `4`, `5`, `6`, `7`). */
  resolution: number;
  /** Generator strings (length `numFactors`), directly usable with {@link fracfact}. */
  generators: string[];
  /** Defining relation words (excluding identity `I`). */
  definingRelations: string[];
}

interface CatalogSeed {
  n: number;
  k: number;
  extra: string[];
}

const FRACT_CATALOG_SEEDS: readonly CatalogSeed[] = [
  { n: 3, k: 2, extra: ['ab'] },
  { n: 4, k: 3, extra: ['abc'] },
  { n: 5, k: 3, extra: ['ab', 'ac'] },
  { n: 6, k: 3, extra: ['ab', 'ac', 'bc'] },
  { n: 7, k: 3, extra: ['ab', 'ac', 'bc', 'abc'] },
  { n: 5, k: 4, extra: ['abcd'] },
  { n: 6, k: 4, extra: ['abc', 'bcd'] },
  { n: 7, k: 4, extra: ['abc', 'bcd', 'acd'] },
  { n: 8, k: 4, extra: ['bcd', 'acd', 'abd', 'abc'] },
  { n: 9, k: 4, extra: ['abc', 'bcd', 'acd', 'abd', 'abcd'] },
  { n: 10, k: 4, extra: ['abc', 'bcd', 'acd', 'abd', 'abcd', 'ab'] },
  { n: 11, k: 4, extra: ['abc', 'bcd', 'acd', 'abd', 'abcd', 'ab', 'ac'] },
  { n: 12, k: 4, extra: ['abc', 'bcd', 'acd', 'abd', 'abcd', 'ab', 'ac', 'ad'] },
  { n: 13, k: 4, extra: ['abc', 'bcd', 'acd', 'abd', 'abcd', 'ab', 'ac', 'ad', 'bc'] },
  { n: 14, k: 4, extra: ['abc', 'bcd', 'acd', 'abd', 'abcd', 'ab', 'ac', 'ad', 'bc', 'bd'] },
  { n: 15, k: 4, extra: ['abc', 'bcd', 'acd', 'abd', 'abcd', 'ab', 'ac', 'ad', 'bc', 'bd', 'cd'] },
  { n: 6, k: 5, extra: ['abcde'] },
  { n: 7, k: 5, extra: ['abcd', 'abde'] },
  { n: 8, k: 5, extra: ['abc', 'abd', 'bcde'] },
  { n: 9, k: 5, extra: ['abc', 'abd', 'ace', 'bcde'] },
  { n: 10, k: 5, extra: ['abc', 'abd', 'ace', 'ade', 'bcde'] },
  { n: 11, k: 5, extra: ['abc', 'abd', 'ace', 'ade', 'bce', 'bcde'] },
  { n: 12, k: 5, extra: ['abc', 'abd', 'ace', 'ade', 'bce', 'bde', 'bcde'] },
  { n: 13, k: 5, extra: ['abc', 'abd', 'ace', 'ade', 'bce', 'bde', 'cde', 'bcde'] },
  { n: 14, k: 5, extra: ['abc', 'abd', 'ace', 'ade', 'bce', 'bde', 'cde', 'bcd', 'abcde'] },
  { n: 15, k: 5, extra: ['abc', 'abd', 'ace', 'ade', 'bce', 'bde', 'cde', 'bcd', 'acd', 'abcde'] },
  {
    n: 16,
    k: 5,
    extra: ['abc', 'abd', 'ace', 'ade', 'bce', 'bde', 'cde', 'bcd', 'acd', 'abe', 'abcde'],
  },
  { n: 7, k: 6, extra: ['abcdef'] },
  { n: 8, k: 6, extra: ['abcd', 'abef'] },
  { n: 9, k: 6, extra: ['abcd', 'abef', 'acef'] },
  { n: 10, k: 6, extra: ['abcd', 'abef', 'acef', 'adef'] },
  { n: 8, k: 7, extra: ['abcdefg'] },
  { n: 9, k: 7, extra: ['abcde', 'abcfg'] },
  { n: 10, k: 7, extra: ['abcd', 'abef', 'aceg'] },
  { n: 11, k: 7, extra: ['abcd', 'abef', 'aceg', 'bcfg'] },
];

const ROMAN_RES: Record<number, string> = {
  3: 'III',
  4: 'IV',
  5: 'V',
  6: 'VI',
  7: 'VII',
  8: 'VIII',
};

function buildCatalogEntry(seed: CatalogSeed): FractionalFactorialTypeInfo {
  const base = Array.from({ length: seed.k }, (_, i) => factorLetter(i));
  const generators = [...base, ...seed.extra];
  const parsed = parseGenerators('fractionalFactorialTypes', generators);
  const group = buildDefiningGroup(parsed.terms, parsed.k);
  let res = Infinity;
  const definingRelations: string[] = [];
  for (const w of group) {
    if (w.mask === 0) continue;
    const len = popcount32(w.mask);
    if (len < res) res = len;
    definingRelations.push(`${w.sign < 0 ? '-' : ''}${maskToWord(w.mask)}`);
  }
  const p = seed.n - seed.k;
  const roman = ROMAN_RES[res] ?? String(res);
  return {
    type: `2^(${seed.n}-${p})_${roman}`,
    numFactors: seed.n,
    numRuns: 1 << seed.k,
    fraction: 1 << p,
    resolution: res,
    generators,
    definingRelations,
  };
}

let cachedFractCatalog: FractionalFactorialTypeInfo[] | null = null;
function getFractCatalog(): FractionalFactorialTypeInfo[] {
  if (cachedFractCatalog === null) {
    cachedFractCatalog = FRACT_CATALOG_SEEDS.map(buildCatalogEntry);
  }
  return cachedFractCatalog;
}

/** Filter options for {@link fractionalFactorialTypes}. */
export interface FractionalFactorialTypesFilter {
  /** Filter by exact number of factors. */
  numFactors?: number;
  /** Filter by minimum design resolution (e.g. `4` for Resolution IV+). */
  minResolution?: number;
  /** Filter by maximum run count. */
  maxRuns?: number;
}

/**
 * List standard 2-level fractional factorial designs with their generators, resolutions,
 * and defining relations (MATLAB `fractionalFactorialTypes`).
 *
 * @param filter - Optional filter by `numFactors`, `minResolution`, and/or `maxRuns`
 * @returns Array of matching fractional factorial design descriptors
 */
export function fractionalFactorialTypes(
  filter?: FractionalFactorialTypesFilter
): FractionalFactorialTypeInfo[] {
  let list = getFractCatalog().map((entry) => ({
    ...entry,
    generators: [...entry.generators],
    definingRelations: [...entry.definingRelations],
  }));
  if (filter?.numFactors !== undefined) {
    const nf = assertDoePositiveInt('fractionalFactorialTypes', 'numFactors', filter.numFactors);
    list = list.filter((e) => e.numFactors === nf);
  }
  if (filter?.minResolution !== undefined) {
    const mr = assertDoePositiveInt(
      'fractionalFactorialTypes',
      'minResolution',
      filter.minResolution
    );
    list = list.filter((e) => e.resolution >= mr);
  }
  if (filter?.maxRuns !== undefined) {
    const mx = assertDoePositiveInt('fractionalFactorialTypes', 'maxRuns', filter.maxRuns);
    list = list.filter((e) => e.numRuns <= mx);
  }
  return list;
}

/**
 * Find minimum-aberration / estimable 2-level fractional factorial generator strings
 * for a given number of factors or required effects list (MATLAB `fracfactgen`).
 *
 * @param effects - Number of factors `n`, space-separated required effects string (e.g. `'a b c d ab'`),
 *   or array of required effect terms
 * @param k - Optional number of basic factors (number of runs is `2^k`). If omitted, selects the
 *   smallest `k` achieving the requested resolution and estimability
 * @param res - Minimum required design resolution (default `3`)
 * @returns Array of `n` generator strings (suitable for `fracfact(gens)`)
 */
export function fracfactgen(
  effects: number | string | readonly string[],
  k?: number,
  res = 3
): string[] {
  const minRes = assertDoePositiveInt('fracfactgen', 'res', res);

  let nFactors: number;
  let requiredMasks: number[] = [];

  if (typeof effects === 'number') {
    nFactors = assertDoePositiveInt('fracfactgen', 'effects', effects, MAX_2LEVEL_FACTORS);
    for (let i = 0; i < nFactors; i++) requiredMasks.push(1 << i);
  } else {
    const tokens =
      typeof effects === 'string'
        ? effects
            .trim()
            .split(/[\s,]+/)
            .filter((s) => s.length > 0)
        : Array.isArray(effects)
          ? [...effects]
          : (() => {
              throw new TypeError('fracfactgen: effects must be a number, string, or string array');
            })();
    if (tokens.length === 0) {
      throw new RangeError('fracfactgen: effects must not be empty');
    }
    const letterIndex = new Map<string, number>();
    for (const tok of tokens) {
      if (typeof tok !== 'string' || !/^[A-Za-z]+$/.test(tok)) {
        throw new SyntaxError(`fracfactgen: invalid effect term '${String(tok)}'`);
      }
      let mask = 0;
      for (const ch of tok.toLowerCase()) {
        let idx = letterIndex.get(ch);
        if (idx === undefined) {
          idx = letterIndex.size;
          letterIndex.set(ch, idx);
        }
        mask ^= 1 << idx;
      }
      if (mask !== 0 && !requiredMasks.includes(mask)) requiredMasks.push(mask);
    }
    nFactors = letterIndex.size;
    // Always ensure main effects are included as required.
    for (let i = 0; i < nFactors; i++) {
      const m = 1 << i;
      if (!requiredMasks.includes(m)) requiredMasks.push(m);
    }
  }

  const hasCustomInteractions = requiredMasks.some((m) => popcount32(m) >= 2);

  if (k !== undefined) {
    assertDoePositiveInt('fracfactgen', 'k', k, MAX_2LEVEL_FACTORS);
    if (k > nFactors) {
      throw new RangeError(`fracfactgen: k (${k}) cannot exceed number of factors (${nFactors})`);
    }
  }

  const candidateKs: number[] =
    k !== undefined ? [k] : Array.from({ length: nFactors }, (_, i) => i + 1);

  for (const candK of candidateKs) {
    if (candK === nFactors) {
      return Array.from({ length: nFactors }, (_, i) => factorLetter(i));
    }
    if ((1 << candK) - 1 < nFactors) continue;
    if (minRes >= 4 && 1 << (candK - 1) < nFactors) continue;

    // Fast path: check catalog when no custom interaction requirements override it.
    if (!hasCustomInteractions) {
      const hit = getFractCatalog().find(
        (e) => e.numFactors === nFactors && e.numRuns === 1 << candK && e.resolution >= minRes
      );
      if (hit) return [...hit.generators];
    }

    // General GF(2) search over candidate columns of weight >= minRes - 1.
    const found = searchGeneratorsGF2(nFactors, candK, minRes, requiredMasks);
    if (found !== null) return found;
  }

  throw new RangeError(
    `fracfactgen: no 2-level design found for ${nFactors} factors` +
      (k !== undefined ? ` in 2^${k} runs` : '') +
      ` with resolution >= ${minRes}`
  );
}

/** Backtracking GF(2) generator search for `n` factors in `2^k` runs. */
function searchGeneratorsGF2(
  n: number,
  k: number,
  minRes: number,
  requiredMasks: readonly number[]
): string[] | null {
  const p = n - k;
  const maxMask = (1 << k) - 1;
  // Candidate generator columns: prefer odd-weight columns for res >= 4, and higher weights first.
  const candidates: number[] = [];
  for (let m = 1; m <= maxMask; m++) {
    const w = popcount32(m);
    if (w < 2) continue;
    if (minRes >= 4 && (w & 1) === 0) continue;
    if (w < minRes - 1) continue;
    candidates.push(m);
  }
  // Sort higher-weight words first so we find maximum resolution quickly.
  candidates.sort((a, b) => popcount32(b) - popcount32(a) || a - b);

  // Column map for factors 0..n-1 in GF(2)^k: first k factors are unit vectors 1<<0 .. 1<<(k-1).
  const cols = new Array<number>(n).fill(0);
  for (let i = 0; i < k; i++) cols[i] = 1 << i;

  // Check if current partial assignment of cols[0..assigned-1] satisfies all constraints.
  function satisfiesResolution(assigned: number): boolean {
    if (minRes <= 3) return true;
    // Check defining words of length < minRes cannot vanish.
    const newest = cols[assigned - 1];
    if (minRes >= 4) {
      // No pair of previous columns can XOR to newest (would give a 3-word relation).
      for (let i = 0; i < assigned - 1; i++) {
        for (let j = i + 1; j < assigned - 1; j++) {
          if ((cols[i] ^ cols[j]) === newest) return false;
        }
      }
    }
    if (minRes >= 5) {
      // No triple of previous columns can XOR to newest (would give a 4-word relation).
      for (let i = 0; i < assigned - 1; i++) {
        for (let j = i + 1; j < assigned - 1; j++) {
          const ij = cols[i] ^ cols[j];
          for (let l = j + 1; l < assigned - 1; l++) {
            if ((ij ^ cols[l]) === newest) return false;
          }
        }
      }
    }
    if (minRes >= 6) {
      // Full group check for higher resolutions.
      const terms = cols.slice(0, assigned).map((mask, idx) => ({
        sign: 1 as const,
        letters: [],
        mask,
        raw: String(idx),
      }));
      const grp = buildDefiningGroup(terms, k);
      for (const w of grp) {
        if (w.mask !== 0 && popcount32(w.mask) < minRes) return false;
      }
    }
    return true;
  }

  function satisfiesRequiredEffects(): boolean {
    const seen = new Set<number>([0]);
    for (const req of requiredMasks) {
      let colVal = 0;
      for (let f = 0; f < n; f++) {
        if ((req & (1 << f)) !== 0) colVal ^= cols[f];
      }
      if (seen.has(colVal)) return false;
      seen.add(colVal);
    }
    return true;
  }

  let nodesVisited = 0;
  const MAX_NODES = 100_000;

  function backtrack(slot: number, startIdx: number): boolean {
    if (slot === p) {
      return satisfiesRequiredEffects();
    }
    if (++nodesVisited > MAX_NODES) return false;
    const colIdx = k + slot;
    for (let i = startIdx; i < candidates.length; i++) {
      cols[colIdx] = candidates[i];
      if (!satisfiesResolution(colIdx + 1)) continue;
      if (backtrack(slot + 1, i + 1)) return true;
    }
    return false;
  }

  if (!backtrack(0, 0)) return null;

  return cols.map((mask) => {
    let s = '';
    for (let b = 0; b < k; b++) {
      if ((mask & (1 << b)) !== 0) s += factorLetter(b);
    }
    return s;
  });
}

/** Alias chain entry returned by {@link fractalias}. */
export interface AliasEntry {
  /** Effect label (e.g. `'A'`, `'AB'`). */
  effect: string;
  /** Words confounded with `effect` (prefixed with `'-'` when negatively aliased). */
  aliasedWith: string[];
}

/** Alias structure returned by {@link fractalias}. */
export interface FractAliasResult {
  /** Normalized generator strings. */
  generators: string[];
  /** Defining relation words (excluding identity `I`). */
  definingRelations: string[];
  /** Design resolution (`Infinity` for a full factorial). */
  resolution: number;
  /** Alias chains for all effects up to `maxOrder`. */
  aliases: AliasEntry[];
}

/** Options for {@link fractalias}. */
export interface FractAliasOptions {
  /** Maximum effect order to list (default `2`: main effects + two-factor interactions). */
  maxOrder?: number;
  /** Optional custom factor labels (defaults to `'A'`, `'B'`, `'C'`, ...). */
  factorNames?: readonly string[];
}

/**
 * Compute the defining relation, resolution, and alias (confounding) chains of a 2-level
 * fractional factorial design (Mathcad `fractalias`).
 *
 * Accepts either a generator string/array (e.g. `'a b c abc'`) or `(numFactors, numRuns)`.
 *
 * @param generatorsOrFactors - Generator string/array or number of factors
 * @param numRunsOrOpts - Number of runs (power of 2) when first arg is a number, or options
 * @param opts - Options `{ maxOrder?, factorNames? }` when `(numFactors, numRuns)` form is used
 * @returns `{ generators, definingRelations, resolution, aliases }`
 */
export function fractalias(
  generatorsOrFactors: string | readonly string[] | number,
  numRunsOrOpts?: number | FractAliasOptions,
  opts?: FractAliasOptions
): FractAliasResult {
  let gens: string[];
  let options: FractAliasOptions | undefined;

  if (typeof generatorsOrFactors === 'number') {
    const n = assertDoePositiveInt(
      'fractalias',
      'numFactors',
      generatorsOrFactors,
      MAX_2LEVEL_FACTORS
    );
    if (typeof numRunsOrOpts !== 'number') {
      throw new TypeError(
        'fractalias: numRuns must be a power-of-2 integer when numFactors is given'
      );
    }
    const k = powerOfTwoExponent('fractalias', 'numRuns', numRunsOrOpts);
    gens = fracfactgen(n, k, 3);
    options = opts;
  } else {
    const parsed = parseGenerators('fractalias', generatorsOrFactors);
    gens = parsed.terms.map((t) => t.raw);
    options = typeof numRunsOrOpts === 'object' ? numRunsOrOpts : opts;
  }

  const parsed = parseGenerators('fractalias', gens);
  const n = parsed.n;
  const maxOrder =
    options?.maxOrder === undefined
      ? Math.min(2, n)
      : assertDoePositiveInt('fractalias', 'maxOrder', options.maxOrder, n);
  const factorNames =
    options?.factorNames !== undefined
      ? [...options.factorNames]
      : Array.from({ length: n }, (_, i) => String.fromCharCode(65 + i));
  if (factorNames.length !== n) {
    throw new RangeError(`fractalias: factorNames length (${factorNames.length}) must equal ${n}`);
  }

  const group = buildDefiningGroup(parsed.terms, parsed.k);
  let resolution = Infinity;
  const definingRelations: string[] = [];
  for (const w of group) {
    if (w.mask === 0) continue;
    const len = popcount32(w.mask);
    if (len < resolution) resolution = len;
    definingRelations.push(`${w.sign < 0 ? '-' : ''}${maskToWord(w.mask, factorNames)}`);
  }
  definingRelations.sort(
    (a, b) => a.replace('-', '').length - b.replace('-', '').length || a.localeCompare(b)
  );

  // Enumerate all effect masks of weight 1..maxOrder.
  const effectMasks: number[] = [];
  for (let order = 1; order <= maxOrder; order++) {
    enumerateCombinations(n, order, 0, 0, effectMasks);
  }

  const aliases: AliasEntry[] = effectMasks.map((em) => {
    const aliased: Array<{ word: string; len: number; sign: 1 | -1 }> = [];
    for (const w of group) {
      if (w.mask === 0) continue;
      const prod = em ^ w.mask;
      if (prod === 0) {
        aliased.push({ word: 'I', len: 0, sign: w.sign });
      } else {
        aliased.push({
          word: maskToWord(prod, factorNames),
          len: popcount32(prod),
          sign: w.sign,
        });
      }
    }
    aliased.sort((a, b) => a.len - b.len || a.word.localeCompare(b.word));
    return {
      effect: maskToWord(em, factorNames),
      aliasedWith: aliased.map((a) => `${a.sign < 0 ? '-' : ''}${a.word}`),
    };
  });

  return {
    generators: gens,
    definingRelations,
    resolution,
    aliases,
  };
}

function enumerateCombinations(
  n: number,
  k: number,
  start: number,
  currentMask: number,
  out: number[]
): void {
  if (k === 0) {
    out.push(currentMask);
    return;
  }
  for (let i = start; i <= n - k; i++) {
    enumerateCombinations(n, k - 1, i + 1, currentMask | (1 << i), out);
  }
}

function powerOfTwoExponent(fn: string, name: string, value: number): number {
  const n = assertDoePositiveInt(fn, name, value);
  if ((n & (n - 1)) !== 0) {
    throw new RangeError(`${fn}: ${name} (${n}) must be a power of 2`);
  }
  return Math.round(Math.log2(n));
}

/**
 * Compute the exact resolution of a 2-level fractional factorial design (Mathcad `fractresol`).
 *
 * Resolution is the length of the shortest word in the defining relation group (`Infinity` for
 * an unfractionated full factorial).
 *
 * @param generatorsOrFactors - Generator string/array or number of factors
 * @param numRuns - Number of runs (power of 2) when first argument is `numFactors`
 * @returns Integer resolution (`>= 3`) or `Infinity`
 */
export function fractresol(
  generatorsOrFactors: string | readonly string[] | number,
  numRuns?: number
): number {
  if (typeof generatorsOrFactors === 'number') {
    const n = assertDoePositiveInt(
      'fractresol',
      'numFactors',
      generatorsOrFactors,
      MAX_2LEVEL_FACTORS
    );
    if (numRuns === undefined) {
      throw new TypeError('fractresol: numRuns is required when numFactors is given');
    }
    const k = powerOfTwoExponent('fractresol', 'numRuns', numRuns);
    if (k >= n) return Infinity;
    const gens = fracfactgen(n, k, 3);
    return fractalias(gens, { maxOrder: 1 }).resolution;
  }
  return fractalias(generatorsOrFactors, { maxOrder: 1 }).resolution;
}

/**
 * Determine the minimum power-of-2 run count required for a 2-level fractional factorial design
 * with `numFactors` factors and at least the target `resolution` (Mathcad `fractruns`).
 *
 * @param numFactors - Number of factors (positive integer)
 * @param resolution - Target minimum resolution (default `3`; integers `>= 3`)
 * @returns Minimum power-of-2 number of runs (`2^k`)
 */
export function fractruns(numFactors: number, resolution = 3): number {
  const n = assertDoePositiveInt('fractruns', 'numFactors', numFactors, MAX_2LEVEL_FACTORS);
  const res = assertDoePositiveInt('fractruns', 'resolution', resolution);
  if (res < 3) {
    throw new RangeError('fractruns: resolution must be at least 3');
  }
  if (res > n) return 1 << n;
  // Try increasing k until a design of resolution >= res exists.
  const minK =
    res === 3
      ? Math.max(1, Math.ceil(Math.log2(n + 1)))
      : res === 4
        ? Math.max(2, Math.ceil(Math.log2(n)) + 1)
        : Math.max(2, Math.ceil(Math.log2(1 + n + (n * (n - 1)) / 2)));

  for (let k = minK; k <= n; k++) {
    if (k === n) return 1 << n;
    try {
      fracfactgen(n, k, res);
      return 1 << k;
    } catch {
      // Try next power of two.
    }
  }
  return 1 << n;
}

/** Options for {@link fractfact}. */
export interface FractFactOptions {
  /** Minimum target resolution when `numRuns` is omitted (default `3`). */
  resolution?: number;
  /** Number of replicates (default `1`). */
  replicates?: number;
  /** Randomize run order (default `false`). */
  randomize?: boolean;
  /** Seed for deterministic randomization. */
  seed?: DoeSeed;
}

/**
 * Generate a 2-level fractional factorial design (Mathcad `fractfact`).
 *
 * Accepts either:
 * - `(generators: string | string[])` (delegates directly to {@link fracfact}), or
 * - `(numFactors: number, numRuns?: number, opts?: FractFactOptions)` selecting a
 *   minimum-aberration design with `numRuns` runs (defaults to `fractruns(numFactors, resolution)`).
 *
 * @param nFactorsOrGen - Number of factors or generator string/array
 * @param numRunsOrOpts - Power-of-2 run count (or options)
 * @param opts - Optional replicate/randomization options
 * @returns Coded `{-1, +1}` design matrix
 */
export function fractfact(
  nFactorsOrGen: number | string | readonly string[],
  numRunsOrOpts?: number | FractFactOptions,
  opts?: FractFactOptions
): number[][] {
  let baseDesign: number[][];
  let options: FractFactOptions | undefined;

  if (typeof nFactorsOrGen === 'number') {
    const n = assertDoePositiveInt('fractfact', 'numFactors', nFactorsOrGen, MAX_2LEVEL_FACTORS);
    options = typeof numRunsOrOpts === 'object' ? numRunsOrOpts : opts;
    const targetRes = options?.resolution ?? 3;
    const runs = typeof numRunsOrOpts === 'number' ? numRunsOrOpts : fractruns(n, targetRes);
    const k = powerOfTwoExponent('fractfact', 'numRuns', runs);
    if (k > n) {
      throw new RangeError(
        `fractfact: numRuns (${runs}) exceeds full factorial 2^${n} (${1 << n})`
      );
    }
    const gens =
      k === n ? Array.from({ length: n }, (_, i) => factorLetter(i)) : fracfactgen(n, k, 3);
    baseDesign = fracfact(gens);
  } else {
    options = typeof numRunsOrOpts === 'object' ? numRunsOrOpts : opts;
    baseDesign = fracfact(nFactorsOrGen);
  }

  const reps =
    options?.replicates === undefined
      ? 1
      : assertDoePositiveInt('fractfact', 'replicates', options.replicates);
  const out: number[][] = [];
  for (let rep = 0; rep < reps; rep++) {
    for (const row of baseDesign) out.push(row.slice());
  }

  if (options?.randomize) {
    const rng = makeInternalRng('fractfact', options.seed);
    for (let i = out.length - 1; i > 0; i--) {
      const j = rng.nextInt(i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
  }
  return out;
}

/** Options for {@link fractionalFactorialDOE}. */
export interface FractionalFactorialDOEOptions {
  /** Minimum target resolution when run count is omitted (default `4` if possible, else `3`). */
  resolution?: number;
  /** Factor display names (defaults to `['A', 'B', ...]`). */
  factorNames?: readonly string[];
  /** Maximum alias order to report (default `2`). */
  maxAliasOrder?: number;
  /** Number of center points to append (default `0`). */
  centerPoints?: number;
  /** Number of replicates (default `1`). */
  replicates?: number;
  /** Randomize run order (default `false`). */
  randomize?: boolean;
  /** Seed for deterministic randomization. */
  seed?: DoeSeed;
}

/** Structured fractional factorial DOE result returned by {@link fractionalFactorialDOE}. */
export interface FractionalFactorialDOEResult {
  /** Coded design matrix (`-1/+1`, plus `0` for center points). */
  design: number[][];
  /** Generator strings used to construct the design. */
  generators: string[];
  /** Defining relation words (excluding identity `I`). */
  definingRelations: string[];
  /** Alias table up to `maxAliasOrder`. */
  aliases: AliasEntry[];
  /** Design resolution. */
  resolution: number;
  /** Total number of runs. */
  numRuns: number;
  /** Number of factors. */
  numFactors: number;
  /** Factor display names. */
  factorNames: string[];
}

/**
 * Construct a structured 2-level fractional factorial DOE object (MATLAB `fractionalFactorialDOE`).
 *
 * Accepts a design type string from {@link fractionalFactorialTypes} (e.g. `'2^(5-1)_V'`),
 * a generator string (e.g. `'a b c abc'`), or `(numFactors, numRuns?, opts?)`.
 *
 * @param spec - Number of factors, type name, or generator string
 * @param numRunsOrOpts - Power-of-2 run count or options object
 * @param opts - Additional options when `numRuns` is passed
 * @returns Structured fractional factorial DOE object
 */
export function fractionalFactorialDOE(
  spec: number | string,
  numRunsOrOpts?: number | FractionalFactorialDOEOptions,
  opts?: FractionalFactorialDOEOptions
): FractionalFactorialDOEResult {
  let gens: string[];
  let options: FractionalFactorialDOEOptions | undefined;

  if (typeof spec === 'string') {
    options = typeof numRunsOrOpts === 'object' ? numRunsOrOpts : opts;
    const catHit = getFractCatalog().find((e) => e.type === spec);
    if (catHit) {
      gens = [...catHit.generators];
    } else {
      const parsed = parseGenerators('fractionalFactorialDOE', spec);
      gens = parsed.terms.map((t) => t.raw);
    }
  } else {
    const n = assertDoePositiveInt(
      'fractionalFactorialDOE',
      'numFactors',
      spec,
      MAX_2LEVEL_FACTORS
    );
    options = typeof numRunsOrOpts === 'object' ? numRunsOrOpts : opts;
    if (typeof numRunsOrOpts === 'number') {
      const k = powerOfTwoExponent('fractionalFactorialDOE', 'numRuns', numRunsOrOpts);
      gens = k === n ? Array.from({ length: n }, (_, i) => factorLetter(i)) : fracfactgen(n, k, 3);
    } else {
      const targetRes = options?.resolution ?? (n >= 4 ? 4 : 3);
      const runs = fractruns(n, targetRes);
      const k = powerOfTwoExponent('fractionalFactorialDOE', 'numRuns', runs);
      gens =
        k === n
          ? Array.from({ length: n }, (_, i) => factorLetter(i))
          : fracfactgen(n, k, targetRes);
    }
  }

  const base = fracfact(gens);
  const k = base[0].length;
  const factorNames =
    options?.factorNames !== undefined
      ? [...options.factorNames]
      : Array.from({ length: k }, (_, i) => String.fromCharCode(65 + i));
  if (factorNames.length !== k) {
    throw new RangeError(
      `fractionalFactorialDOE: factorNames length (${factorNames.length}) must equal ${k}`
    );
  }

  const aliasInfo = fractalias(gens, {
    maxOrder: options?.maxAliasOrder ?? Math.min(2, k),
    factorNames,
  });

  const reps =
    options?.replicates === undefined
      ? 1
      : assertDoePositiveInt('fractionalFactorialDOE', 'replicates', options.replicates);
  const centers =
    options?.centerPoints === undefined
      ? 0
      : assertDoeNonNegativeInt('fractionalFactorialDOE', 'centerPoints', options.centerPoints);

  const design: number[][] = [];
  for (let r = 0; r < reps; r++) {
    for (const row of base) design.push(row.slice());
  }
  for (let c = 0; c < centers; c++) {
    design.push(new Array<number>(k).fill(0));
  }

  if (options?.randomize) {
    const rng = makeInternalRng('fractionalFactorialDOE', options.seed);
    for (let i = design.length - 1; i > 0; i--) {
      const j = rng.nextInt(i + 1);
      [design[i], design[j]] = [design[j], design[i]];
    }
  }

  return {
    design,
    generators: gens,
    definingRelations: aliasInfo.definingRelations,
    aliases: aliasInfo.aliases,
    resolution: aliasInfo.resolution,
    numRuns: design.length,
    numFactors: k,
    factorNames,
  };
}

// =============================================================================
// Plackett-Burman screening designs (Paley I, Paley II, and Sylvester doubling)
// =============================================================================

function isPrime(n: number): boolean {
  if (n < 2) return false;
  if (n === 2 || n === 3) return true;
  if (n % 2 === 0 || n % 3 === 0) return false;
  for (let i = 5; i * i <= n; i += 6) {
    if (n % i === 0 || n % (i + 2) === 0) return false;
  }
  return true;
}

/** Construct a normalized Hadamard matrix of order `N` (first row and col all `+1`) using Paley Type I/II and Sylvester doubling. */
function buildHadamardMatrix(N: number): number[][] | null {
  if (N === 1) return [[1]];
  if (N === 2) {
    return [
      [1, 1],
      [1, -1],
    ];
  }
  if (N % 4 !== 0) return null;

  // Paley Type I: N = p + 1 where p is a prime with p === 3 (mod 4).
  const p = N - 1;
  if (p % 4 === 3 && isPrime(p)) {
    const qrs = new Set<number>();
    for (let x = 1; x < p; x++) qrs.add((x * x) % p);
    const g = new Array<number>(p);
    g[0] = 1;
    for (let j = 1; j < p; j++) g[j] = qrs.has(j) ? 1 : -1;

    // Build PB matrix (p+1 x p) and prepend +1 column -> normalized Hadamard?
    // Actually return the exact classic PB rows: cyclic shifts of g + all -1s row, with +1 first col.
    const H: number[][] = Array.from({ length: N }, () => new Array<number>(N));
    for (let i = 0; i < p; i++) {
      H[i][0] = 1;
      for (let j = 0; j < p; j++) {
        H[i][j + 1] = g[(j - i + p) % p];
      }
    }
    H[p][0] = 1;
    for (let j = 1; j < N; j++) H[p][j] = -1;
    return H;
  }

  // Paley Type II: N = 2*(q + 1) where q is prime with q === 1 (mod 4).
  if (N % 2 === 0) {
    const q = N / 2 - 1;
    if (q % 4 === 1 && isPrime(q)) {
      const qrs = new Set<number>();
      for (let x = 1; x < q; x++) qrs.add((x * x) % q);
      const chi = (x: number): number => {
        const r = ((x % q) + q) % q;
        if (r === 0) return 0;
        return qrs.has(r) ? 1 : -1;
      };
      const m = q + 1;
      const Q: number[][] = Array.from({ length: m }, () => new Array<number>(m).fill(0));
      for (let i = 1; i < m; i++) {
        Q[0][i] = 1;
        Q[i][0] = 1;
      }
      for (let i = 0; i < q; i++) {
        for (let j = 0; j < q; j++) Q[i + 1][j + 1] = chi(i - j);
      }
      const H: number[][] = Array.from({ length: N }, () => new Array<number>(N).fill(0));
      for (let i = 0; i < m; i++) {
        for (let j = 0; j < m; j++) {
          const qij = Q[i][j];
          const diag = i === j ? 1 : 0;
          H[2 * i][2 * j] = qij + diag;
          H[2 * i][2 * j + 1] = qij - diag;
          H[2 * i + 1][2 * j] = qij - diag;
          H[2 * i + 1][2 * j + 1] = -qij - diag;
        }
      }
      // Normalize first column to +1 so every other column sums to 0 and is orthogonal.
      for (let i = 0; i < N; i++) {
        if (H[i][0] === -1) {
          for (let j = 0; j < N; j++) H[i][j] = -H[i][j];
        }
      }
      return H;
    }
  }

  // Sylvester doubling: if N/2 has a Hadamard matrix, H_N = [[H, H], [H, -H]].
  if (N % 2 === 0) {
    const half = buildHadamardMatrix(N / 2);
    if (half !== null) {
      const m = N / 2;
      const H: number[][] = Array.from({ length: N }, () => new Array<number>(N));
      for (let i = 0; i < m; i++) {
        for (let j = 0; j < m; j++) {
          const v = half[i][j];
          H[i][j] = v;
          H[i][j + m] = v;
          H[i + m][j] = v;
          H[i + m][j + m] = -v;
        }
      }
      return H;
    }
  }

  return null;
}

/**
 * Generate a 2-level orthogonal Plackett-Burman screening design for `numFactors` factors
 * (Mathcad `plackettburman`).
 *
 * Returns an `N x numFactors` matrix with entries in `{-1, +1}` where `N` is the smallest
 * available Hadamard/Plackett-Burman multiple of 4 strictly greater than `numFactors`
 * (exact `N = 4 * floor(numFactors / 4) + 4` for all `numFactors <= 47`, and every Paley /
 * Sylvester order beyond). Every column sums to `0` and all pairs of columns are strictly
 * orthogonal (`X^T X = N * I`).
 *
 * @param numFactors - Number of screening factors (`1..127`)
 * @returns Orthogonal `N x numFactors` screening matrix in `{-1, +1}`
 */
export function plackettburman(numFactors: number): number[][] {
  const k = assertDoePositiveInt('plackettburman', 'numFactors', numFactors, 127);
  let N = Math.floor(k / 4) * 4 + 4;
  let H: number[][] | null = null;
  while (H === null) {
    H = buildHadamardMatrix(N);
    if (H === null) N += 4;
  }
  // Drop column 0 (all +1) and keep the first `k` orthogonal columns.
  return H.map((row) => row.slice(1, k + 1));
}

/** Options for {@link quickscreen}. */
export interface QuickScreenOptions {
  /** Number of replicates of the screening design (default `1`). */
  replicates?: number;
  /** Number of center points (all zeros) to append (default `0`). */
  centerPoints?: number;
  /** Randomize run order (default `false`). */
  randomize?: boolean;
  /** Seed for deterministic randomization. */
  seed?: DoeSeed;
  /** Optional `[low, high]` bounds per factor to decode `{-1, +1}` into natural units. */
  bounds?: readonly [number, number][];
}

/**
 * Generate a minimal-run 2-level Plackett-Burman screening design with optional replicates,
 * center points, natural bounds, and randomization (Mathcad `quickscreen`).
 *
 * @param numFactors - Number of factors (`1..127`)
 * @param opts - Optional replicates, center points, natural bounds, and randomization
 * @returns Screening design matrix
 */
export function quickscreen(numFactors: number, opts?: QuickScreenOptions): number[][] {
  const base = plackettburman(numFactors);
  const k = base[0].length;
  const reps =
    opts?.replicates === undefined
      ? 1
      : assertDoePositiveInt('quickscreen', 'replicates', opts.replicates);
  const centers =
    opts?.centerPoints === undefined
      ? 0
      : assertDoeNonNegativeInt('quickscreen', 'centerPoints', opts.centerPoints);

  let bounds: Array<[number, number]> | null = null;
  if (opts?.bounds !== undefined) {
    if (!Array.isArray(opts.bounds) || opts.bounds.length !== k) {
      throw new RangeError(`quickscreen: bounds must have length ${k}`);
    }
    bounds = opts.bounds.map((pair, j) => {
      if (
        !Array.isArray(pair) ||
        pair.length !== 2 ||
        typeof pair[0] !== 'number' ||
        typeof pair[1] !== 'number' ||
        !Number.isFinite(pair[0]) ||
        !Number.isFinite(pair[1])
      ) {
        throw new RangeError(
          `quickscreen: bounds[${j}] must be a [low, high] pair of finite numbers`
        );
      }
      return [pair[0], pair[1]];
    });
  }

  const out: number[][] = [];
  for (let rep = 0; rep < reps; rep++) {
    for (const row of base) out.push(row.slice());
  }
  for (let c = 0; c < centers; c++) {
    out.push(new Array<number>(k).fill(0));
  }

  if (bounds !== null) {
    for (let i = 0; i < out.length; i++) {
      for (let j = 0; j < k; j++) {
        const [lo, hi] = bounds[j];
        out[i][j] = 0.5 * (lo + hi) + 0.5 * (hi - lo) * out[i][j];
      }
    }
  }

  if (opts?.randomize) {
    const rng = makeInternalRng('quickscreen', opts.seed);
    for (let i = out.length - 1; i > 0; i--) {
      const j = rng.nextInt(i + 1);
      [out[i], out[j]] = [out[j], out[i]];
    }
  }

  return out;
}

/** Options for {@link foldover}. */
export interface FoldoverOptions {
  /**
   * Columns whose signs are reversed in the appended foldover block:
   * - `'all'` (default): full foldover reversing all columns (raises Resolution III to Resolution IV)
   * - `number` or `number[]`: 0-based column index(es) to reverse (single/subset factor foldover)
   */
  columns?: 'all' | number | readonly number[];
  /** When `true`, append a block indicator column (`-1` original runs, `+1` foldover runs). Defaults to `false`. */
  addBlockColumn?: boolean;
}

/**
 * Augment a 2-level coded design matrix via full or partial foldover to resolve confounding
 * (Mathcad `foldover`).
 *
 * A full foldover (`columns: 'all'`) reverses the signs of all columns in the appended mirror
 * half, promoting a Resolution III design to Resolution IV. A single-factor foldover
 * (`columns: j`) de-aliases all two-factor interactions involving factor `j`.
 *
 * @param design - Coded 2-level design matrix (`N x k`)
 * @param opts - Optional `{ columns, addBlockColumn }`
 * @returns Augmented `2N x k` (or `2N x (k + 1)` with block column) design matrix
 */
export function foldover(
  design: readonly (readonly number[])[],
  opts?: FoldoverOptions
): number[][] {
  const mat = assertFiniteMatrix2D('foldover', 'design', design, 1, 1);
  const k = mat[0].length;
  const flipSet = new Set<number>();

  const colSpec = opts?.columns ?? 'all';
  if (colSpec === 'all') {
    for (let j = 0; j < k; j++) flipSet.add(j);
  } else if (typeof colSpec === 'number') {
    if (!Number.isInteger(colSpec) || colSpec < 0 || colSpec >= k) {
      throw new RangeError(`foldover: column index ${colSpec} out of range [0, ${k - 1}]`);
    }
    flipSet.add(colSpec);
  } else if (Array.isArray(colSpec)) {
    if (colSpec.length === 0) {
      throw new RangeError('foldover: columns array must be non-empty');
    }
    for (const idx of colSpec) {
      if (typeof idx !== 'number' || !Number.isInteger(idx) || idx < 0 || idx >= k) {
        throw new RangeError(`foldover: column index ${String(idx)} out of range [0, ${k - 1}]`);
      }
      flipSet.add(idx);
    }
  } else {
    throw new TypeError("foldover: columns must be 'all', a column index, or an array of indices");
  }

  const addBlock = opts?.addBlockColumn === true;
  const firstHalf = mat.map((row) => (addBlock ? [...row, -1] : row.slice()));
  const secondHalf = mat.map((row) => {
    const flipped = row.map((v, j) => (flipSet.has(j) ? (v === 0 ? 0 : -v) : v));
    return addBlock ? [...flipped, 1] : flipped;
  });

  return [...firstHalf, ...secondHalf];
}

/** Options for {@link doeBlock}. */
export interface DoeBlockOptions {
  /** Factor names used to format confounded block effects (defaults to `'A'`, `'B'`, ...). */
  factorNames?: readonly string[];
}

/** Result of {@link doeBlock} (Mathcad `block`). */
export interface DoeBlockResult {
  /** Input design matrix (copied). */
  design: number[][];
  /** 1-based block index (`1..numBlocks`) assigned to each run. */
  blocks: number[];
  /** Block generator words used to partition runs. */
  generators: string[];
  /** All interaction effects confounded with block differences. */
  confoundedEffects: string[];
  /** Total number of blocks (`2^b`). */
  numBlocks: number;
}

/**
 * Partition a 2-level design matrix into `2^b` blocks by confounding selected high-order
 * interactions with block contrasts (Mathcad `block`, named `doeBlock` in MathTS to avoid
 * colliding with the NumPy-style matrix {@link block} constructor).
 *
 * @param design - 2-level design matrix (`N x k`, coded `-1/+1` or `0/1`)
 * @param numBlocksOrGenerators - Power-of-2 number of blocks (e.g. `2`, `4`) or explicit
 *   block-generator word(s) (e.g. `'abc'` or `['ab', 'cd']`)
 * @param opts - Optional `{ factorNames }`
 * @returns `{ design, blocks, generators, confoundedEffects, numBlocks }`
 */
export function doeBlock(
  design: readonly (readonly number[])[],
  numBlocksOrGenerators: number | string | readonly string[],
  opts?: DoeBlockOptions
): DoeBlockResult {
  const mat = assertFiniteMatrix2D('doeBlock', 'design', design, 2, 1);
  const n = mat.length;
  const k = mat[0].length;
  const factorNames =
    opts?.factorNames !== undefined
      ? [...opts.factorNames]
      : Array.from({ length: k }, (_, i) => String.fromCharCode(65 + i));
  if (factorNames.length !== k) {
    throw new RangeError(`doeBlock: factorNames length (${factorNames.length}) must equal ${k}`);
  }

  // Convert 0/1 designs to -1/+1 internally for contrast evaluation.
  const coded = mat.map((row) =>
    row.map((v) => {
      if (v === 0) return -1;
      return v >= 0 ? 1 : -1;
    })
  );

  let genMasks: number[];
  if (typeof numBlocksOrGenerators === 'number') {
    const b = powerOfTwoExponent('doeBlock', 'numBlocks', numBlocksOrGenerators);
    if (b === 0) {
      return {
        design: mat,
        blocks: new Array<number>(n).fill(1),
        generators: [],
        confoundedEffects: [],
        numBlocks: 1,
      };
    }
    if (1 << b > n) {
      throw new RangeError(`doeBlock: numBlocks (${1 << b}) exceeds number of runs (${n})`);
    }
    genMasks = selectOptimalBlockGenerators(coded, k, b);
  } else {
    const rawList =
      typeof numBlocksOrGenerators === 'string'
        ? numBlocksOrGenerators
            .trim()
            .split(/[\s,]+/)
            .filter((s) => s.length > 0)
        : Array.isArray(numBlocksOrGenerators)
          ? [...numBlocksOrGenerators]
          : (() => {
              throw new TypeError(
                'doeBlock: second argument must be a power-of-2 block count or generator string(s)'
              );
            })();
    if (rawList.length === 0) {
      throw new RangeError('doeBlock: block generators must not be empty');
    }
    genMasks = rawList.map((word) => {
      if (typeof word !== 'string' || !/^[A-Za-z]+$/.test(word)) {
        throw new SyntaxError(`doeBlock: invalid block generator '${String(word)}'`);
      }
      let mask = 0;
      for (const ch of word.toLowerCase()) {
        const idx = ch.charCodeAt(0) - 97;
        if (idx < 0 || idx >= k) {
          throw new RangeError(`doeBlock: factor '${ch}' out of range for ${k} factors`);
        }
        mask ^= 1 << idx;
      }
      if (mask === 0) throw new RangeError(`doeBlock: generator '${word}' cancels to identity`);
      return mask;
    });
  }

  const b = genMasks.length;
  const numBlocks = 1 << b;

  // Assign each run to block 1..2^b via binary encoding of generator contrast signs.
  const blocks = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    let code = 0;
    for (let g = 0; g < b; g++) {
      let sign = 1;
      const m = genMasks[g];
      for (let j = 0; j < k; j++) {
        if ((m & (1 << j)) !== 0) sign *= coded[i][j];
      }
      if (sign > 0) code |= 1 << g;
    }
    blocks[i] = code + 1;
  }

  // Generate all non-identity generalized interactions of the block generators.
  const confoundedMasks: number[] = [0];
  for (const m of genMasks) {
    const cur = confoundedMasks.length;
    for (let i = 0; i < cur; i++) confoundedMasks.push(confoundedMasks[i] ^ m);
  }
  const confoundedEffects = confoundedMasks
    .filter((m) => m !== 0)
    .map((m) => maskToWord(m, factorNames));

  return {
    design: mat,
    blocks,
    generators: genMasks.map((m) => maskToWord(m, factorNames)),
    confoundedEffects,
    numBlocks,
  };
}

/** Choose `b` independent high-order interaction masks that partition `coded` into `2^b` balanced blocks. */
function selectOptimalBlockGenerators(
  coded: readonly (readonly number[])[],
  k: number,
  b: number
): number[] {
  const n = coded.length;
  const maxMask = (1 << Math.min(k, 16)) - 1;
  // Candidate masks sorted by descending order (prefer confounding highest-order interactions).
  const cands: number[] = [];
  for (let m = 1; m <= maxMask; m++) {
    if (popcount32(m) >= 2) cands.push(m);
  }
  // Fallback to single factors only if needed.
  for (let j = 0; j < Math.min(k, 16); j++) cands.push(1 << j);
  cands.sort((a, bMask) => popcount32(bMask) - popcount32(a) || a - bMask);

  const contrastCol = (mask: number): Int8Array => {
    const out = new Int8Array(n);
    for (let i = 0; i < n; i++) {
      let s = 1;
      for (let j = 0; j < k; j++) {
        if ((mask & (1 << j)) !== 0) s *= coded[i][j];
      }
      out[i] = s;
    }
    return out;
  };

  const chosen: number[] = [];
  const chosenCols: Int8Array[] = [];

  for (const cand of cands) {
    if (chosen.length === b) break;
    const col = contrastCol(cand);
    // Must be balanced (sum == 0) and independent of existing chosen block contrasts.
    let sum = 0;
    for (let i = 0; i < n; i++) sum += col[i];
    if (sum !== 0) continue;

    let ok = true;
    const groupSize = 1 << chosen.length;
    for (let g = 1; g < groupSize; g++) {
      let prodSum = 0;
      for (let i = 0; i < n; i++) {
        let p = col[i];
        for (let t = 0; t < chosen.length; t++) {
          if ((g & (1 << t)) !== 0) p *= chosenCols[t][i];
        }
        prodSum += p;
      }
      if (prodSum !== 0) {
        ok = false;
        break;
      }
    }
    if (ok) {
      chosen.push(cand);
      chosenCols.push(col);
    }
  }

  if (chosen.length < b) {
    throw new RangeError(
      `doeBlock: cannot partition design into ${1 << b} balanced orthogonal blocks`
    );
  }
  return chosen;
}
