/**
 * Inverse partial-fraction expansion (`invres`, `invresz`), grouping of nearly equal roots
 * (`uniqueRoots`) and transfer-function normalization (`normalizeTransferFunction`), matching
 * `scipy.signal.invres`, `invresz`, `unique_roots` and `normalize`.
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';
import {
  cAdd,
  cMul,
  toComplexRoot,
  type ComplexRootInput,
  type RealVec,
} from '../filters/filter-transforms.js';

/** How a group of nearly equal roots is reduced to one root (SciPy `rtype`). */
export type RootReduction = 'max' | 'maximum' | 'min' | 'minimum' | 'avg' | 'mean';

/** Options for {@link uniqueRoots}, {@link invres} and {@link invresz}. */
export interface RootGroupOptions {
  /** Largest distance between two roots that count as equal (default `1e-3`). */
  tol?: number;
  /** Reduction of a group to one root (`'min'` for `uniqueRoots`, `'avg'` for `invres`/`invresz`). */
  rtype?: RootReduction;
}

/** Result of {@link uniqueRoots}. */
export interface UniqueRootsResult {
  /** One representative per group of roots. */
  unique: Complex[];
  /** Number of roots in each group. */
  multiplicity: number[];
}

/** Transfer function returned by {@link invres} and {@link invresz}. */
export interface InvresResult {
  /** Numerator coefficients (`number[]` when real, otherwise `Complex[]`). */
  b: number[] | Complex[];
  /** Denominator coefficients (`number[]` when real, otherwise `Complex[]`). */
  a: number[] | Complex[];
}

const ONE = new Complex(1, 0);

function readRoots(fn: string, name: string, x: unknown): Complex[] {
  if (!Array.isArray(x) && !(x instanceof Float64Array)) {
    throw new TypeError(`${fn}: ${name} must be an array of real or complex numbers`);
  }
  return Array.from(x as ArrayLike<unknown>, (v) => {
    const c = toComplexRoot(v, fn);
    if (!Number.isFinite(c.re) || !Number.isFinite(c.im)) {
      throw new RangeError(`${fn}: ${name} must contain finite values`);
    }
    return c;
  });
}

function checkTol(fn: string, tol: unknown): number {
  if (typeof tol !== 'number') {
    throw new TypeError(`${fn}: tol must be a number (got ${typeof tol})`);
  }
  if (!Number.isFinite(tol) || tol < 0) {
    throw new RangeError(`${fn}: tol must be a non-negative finite number (got ${tol})`);
  }
  return tol;
}

/** NumPy order of complex numbers: by real part, then by imaginary part. */
function lexCompare(a: Complex, b: Complex): number {
  return a.re - b.re || a.im - b.im;
}

function resolveReduction(fn: string, rtype: unknown): (group: readonly Complex[]) => Complex {
  switch (rtype) {
    case 'max':
    case 'maximum':
      return (g) => g.reduce((m, r) => (lexCompare(r, m) > 0 ? r : m));
    case 'min':
    case 'minimum':
      return (g) => g.reduce((m, r) => (lexCompare(r, m) < 0 ? r : m));
    case 'avg':
    case 'mean':
      // Differences from the first root keep a group of equal roots exact.
      return (g) => {
        let re = 0;
        let im = 0;
        for (const r of g) {
          re += r.re - g[0].re;
          im += r.im - g[0].im;
        }
        return new Complex(g[0].re + re / g.length, g[0].im + im / g.length);
      };
    default:
      throw new RangeError(
        `${fn}: rtype must be 'max', 'maximum', 'min', 'minimum', 'avg' or 'mean' (got ${String(rtype)})`
      );
  }
}

/**
 * Group the roots `p` that lie within `tol` of each other and give each group's representative
 * and multiplicity, matching `scipy.signal.unique_roots(p, tol=0.001, rtype='min')`.
 *
 * The groups follow the input order: the first root that no group has taken starts a group, and
 * every free root within `tol` of it (Euclidean distance) joins. Complex roots compare by real
 * part, then by imaginary part.
 *
 * @param p - Roots (numbers, `Complex`, or `{ re, im }`)
 * @param tol - Largest distance inside a group (default `1e-3`)
 * @param rtype - `'min'` (default), `'max'`, or `'avg'` (and the long names)
 * @returns `{ unique, multiplicity }`
 * @example
 * uniqueRoots([0, 1.3, 1.31, 2.8, 1.25, 2.2, 10.3], 0.02);
 * // unique 0, 1.3, 2.8, 1.25, 2.2, 10.3 with multiplicity 1, 2, 1, 1, 1, 1
 */
export function uniqueRoots(
  p: readonly ComplexRootInput[] | Float64Array,
  tol: number = 1e-3,
  rtype: RootReduction = 'min'
): UniqueRootsResult {
  const roots = readRoots('uniqueRoots', 'roots p', p);
  const t = checkTol('uniqueRoots', tol);
  const reduce = resolveReduction('uniqueRoots', rtype);
  const used = new Array<boolean>(roots.length).fill(false);
  const unique: Complex[] = [];
  const multiplicity: number[] = [];
  for (let i = 0; i < roots.length; i++) {
    if (used[i]) continue;
    const group: Complex[] = [];
    for (let j = i; j < roots.length; j++) {
      if (used[j]) continue;
      if (Math.hypot(roots[j].re - roots[i].re, roots[j].im - roots[i].im) <= t) {
        group.push(roots[j]);
        used[j] = true;
      }
    }
    unique.push(reduce(group));
    multiplicity.push(group.length);
  }
  return { unique, multiplicity };
}

/** Group consecutive poles, as `residue` and `residuez` list them. */
function groupPoles(
  poles: readonly Complex[],
  tol: number,
  reduce: (g: readonly Complex[]) => Complex
): { roots: Complex[]; mult: number[] } {
  const roots: Complex[] = [];
  const mult: number[] = [];
  let block: Complex[] = [];
  for (const p of poles) {
    if (block.length > 0 && Math.hypot(p.re - block[0].re, p.im - block[0].im) > tol) {
      roots.push(reduce(block));
      mult.push(block.length);
      block = [];
    }
    block.push(p);
  }
  if (block.length > 0) {
    roots.push(reduce(block));
    mult.push(block.length);
  }
  return { roots, mult };
}

function cPolyMul(p: readonly Complex[], q: readonly Complex[]): Complex[] {
  const out = Array.from({ length: p.length + q.length - 1 }, () => new Complex(0, 0));
  for (let i = 0; i < p.length; i++) {
    for (let j = 0; j < q.length; j++) out[i + j] = cAdd(out[i + j], cMul(p[i], q[j]));
  }
  return out;
}

/** Add two polynomials that are aligned at the first coefficient. */
function cPolyAddHead(p: readonly Complex[], q: readonly Complex[]): Complex[] {
  const [long, short] = p.length >= q.length ? [p, q] : [q, p];
  return long.map((v, i) => (i < short.length ? cAdd(v, short[i]) : v));
}

/** Add two descending polynomials that are aligned at the constant term. */
function cPolyAddTail(p: readonly Complex[], q: readonly Complex[]): Complex[] {
  const rev = (v: readonly Complex[]): Complex[] => v.slice().reverse();
  return rev(cPolyAddHead(rev(p), rev(q)));
}

/** The denominator divided by `(x - p_i)^j` for each residue, and the denominator itself. */
function computeFactors(
  roots: readonly Complex[],
  mult: readonly number[]
): { factors: Complex[][]; denominator: Complex[] } {
  const monomials = roots.map((r) => [ONE, r.negate()]);
  const suffixes: Complex[][] = new Array<Complex[]>(roots.length);
  let suffix: Complex[] = [ONE];
  for (let i = roots.length - 1; i >= 0; i--) {
    suffixes[i] = suffix;
    for (let m = 0; m < mult[i]; m++) suffix = cPolyMul(suffix, monomials[i]);
  }
  const factors: Complex[][] = [];
  let current: Complex[] = [ONE];
  for (let i = 0; i < roots.length; i++) {
    const block: Complex[][] = [];
    for (let m = 0; m < mult[i]; m++) {
      block.push(cPolyMul(current, suffixes[i]));
      current = cPolyMul(current, monomials[i]);
    }
    factors.push(...block.reverse());
  }
  return { factors, denominator: current };
}

/**
 * Drop imaginary parts that are only rounding of a conjugate-symmetric expansion. SciPy keeps a
 * complex array in that case; a set with a true imaginary part stays `Complex[]` here too.
 */
function realIfClose(c: readonly Complex[]): number[] | Complex[] {
  let scale = 0;
  for (const v of c) scale = Math.max(scale, Math.hypot(v.re, v.im));
  const tol = 1e-12 * scale;
  return c.every((v) => Math.abs(v.im) <= tol) ? c.map((v) => v.re) : c.slice();
}

function parseGroupArgs(
  fn: string,
  tolOrOpts: number | RootGroupOptions | undefined,
  rtypeArg: RootReduction | undefined
): { tol: number; reduce: (g: readonly Complex[]) => Complex } {
  const opts: RootGroupOptions =
    typeof tolOrOpts === 'object' && tolOrOpts !== null
      ? tolOrOpts
      : { tol: tolOrOpts, rtype: rtypeArg };
  return {
    tol: checkTol(fn, opts.tol ?? 1e-3),
    reduce: resolveReduction(fn, opts.rtype ?? 'avg'),
  };
}

function trimZeros(c: readonly Complex[], end: 'front' | 'back'): Complex[] {
  let lo = 0;
  let hi = c.length;
  const isZero = (v: Complex): boolean => v.re === 0 && v.im === 0;
  if (end === 'front') while (lo < hi && isZero(c[lo])) lo++;
  else while (hi > lo && isZero(c[hi - 1])) hi--;
  return c.slice(lo, hi);
}

function readExpansion(
  fn: string,
  r: readonly ComplexRootInput[] | Float64Array,
  p: readonly ComplexRootInput[] | Float64Array
): { residues: Complex[]; poles: Complex[] } {
  const residues = readRoots(fn, 'residues r', r);
  const poles = readRoots(fn, 'poles p', p);
  if (residues.length !== poles.length) {
    throw new RangeError(
      `${fn}: residues r and poles p must have the same length (got ${residues.length} and ${poles.length})`
    );
  }
  return { residues, poles };
}

/**
 * Compute `b(s)` and `a(s)` from a partial-fraction expansion in positive powers of `s`,
 * matching `scipy.signal.invres(r, p, k, tol=0.001, rtype='avg')` (the inverse of `residue`).
 *
 * ```
 *   b(s)     r[0]        r[1]              r[i]          r[i+1]
 *   ---- = -------- + -------- + ... + ----------- + ------------- + ... + k(s)
 *   a(s)   (s-p[0])   (s-p[1])          (s-p[i])      (s-p[i])^2
 * ```
 *
 * Consecutive poles within `tol` count as one repeated pole, and `rtype` selects the pole that
 * stands for them. SciPy 1.18.1 always takes the first pole of the group (it never applies
 * `rtype`), so the two agree for equal poles only.
 *
 * @param r - Residues, in the order of `p`
 * @param p - Poles; equal poles must be adjacent, in ascending powers
 * @param k - Coefficients of the direct polynomial term, highest power first
 * @param tolOrOpts - Grouping tolerance, or `{ tol?, rtype? }`
 * @param rtype - Representative of a pole group (default `'avg'`)
 * @returns `{ b, a }`, highest power first
 * @example
 * invres([3, -1], [-1, -2], []); // { b: [2, 5], a: [1, 3, 2] }
 */
export function invres(
  r: readonly ComplexRootInput[] | Float64Array,
  p: readonly ComplexRootInput[] | Float64Array,
  k: readonly ComplexRootInput[] | Float64Array = [],
  tolOrOpts?: number | RootGroupOptions,
  rtype?: RootReduction
): InvresResult {
  const { residues, poles } = readExpansion('invres', r, p);
  const direct = trimZeros(readRoots('invres', 'direct term k', k), 'front');
  const { tol, reduce } = parseGroupArgs('invres', tolOrOpts, rtype);
  const { roots, mult } = groupPoles(poles, tol, reduce);
  const { factors, denominator } = computeFactors(roots, mult);
  let num = direct.length === 0 ? [new Complex(0, 0)] : cPolyMul(direct, denominator);
  for (let i = 0; i < residues.length; i++) {
    num = cPolyAddTail(
      num,
      factors[i].map((v) => cMul(v, residues[i]))
    );
  }
  return { b: realIfClose(num), a: realIfClose(denominator) };
}

/**
 * Compute `b(z)` and `a(z)` from a partial-fraction expansion in powers of `z^-1`, matching
 * `scipy.signal.invresz(r, p, k, tol=0.001, rtype='avg')` (the inverse of {@link residuez}).
 *
 * ```
 *   b(z)        r[0]                 r[i]             r[i+1]
 *   ---- = -------------- + ... + ------------- + ----------------- + ... + k[0] + k[1] z^-1 + ...
 *   a(z)   1 - p[0] z^-1          1 - p[i] z^-1   (1 - p[i] z^-1)^2
 * ```
 *
 * @param r - Residues, in the order of `p`
 * @param p - Poles; equal poles must be adjacent, in ascending powers
 * @param k - Coefficients of the direct term in ascending powers of `z^-1`
 * @param tolOrOpts - Grouping tolerance, or `{ tol?, rtype? }`
 * @param rtype - Representative of a pole group (default `'avg'`)
 * @returns `{ b, a }` in ascending powers of `z^-1`
 * @example
 * invresz([2, -1], [0.5, 0.25], []); // { b: [1, 0], a: [1, -0.75, 0.125] }
 */
export function invresz(
  r: readonly ComplexRootInput[] | Float64Array,
  p: readonly ComplexRootInput[] | Float64Array,
  k: readonly ComplexRootInput[] | Float64Array = [],
  tolOrOpts?: number | RootGroupOptions,
  rtype?: RootReduction
): InvresResult {
  const { residues, poles } = readExpansion('invresz', r, p);
  const direct = trimZeros(readRoots('invresz', 'direct term k', k), 'back');
  const { tol, reduce } = parseGroupArgs('invresz', tolOrOpts, rtype);
  const { roots, mult } = groupPoles(poles, tol, reduce);
  const { factors, denominator } = computeFactors(roots, mult);
  let num = direct.length === 0 ? [new Complex(0, 0)] : cPolyMul(direct, denominator);
  for (let i = 0; i < residues.length; i++) {
    num = cPolyAddHead(
      num,
      factors[i].map((v) => cMul(v, residues[i]))
    );
  }
  return { b: realIfClose(num), a: realIfClose(denominator) };
}

/** Transfer function with one numerator, returned by {@link normalizeTransferFunction}. */
export interface NormalizedTransferFunction<B extends number[] | number[][] = number[]> {
  /** Numerator divided by the leading denominator coefficient. */
  b: B;
  /** Monic denominator. */
  a: number[];
}

/**
 * Normalize a transfer function so that the denominator is monic, matching
 * `scipy.signal.normalize(b, a)`. (The name `normalize` is the vector normalization of the
 * statistics domain.)
 *
 * Leading zeros of `a` are removed first. Leading numerator coefficients whose normalized
 * magnitude is at most `1e-14` are removed too, in every row of a 2-D numerator, and at least one
 * coefficient stays. SciPy warns (`BadCoefficients`) in that last case; this function does not.
 *
 * @param b - Numerator, or one numerator per row (highest power first)
 * @param a - Denominator (highest power first)
 * @returns `{ b, a }` with `a[0] === 1`
 * @example
 * normalizeTransferFunction([4, 2], [0, 2, 6]); // { b: [2, 1], a: [1, 3] }
 */
export function normalizeTransferFunction(
  b: RealVec,
  a: RealVec
): NormalizedTransferFunction<number[]>;
export function normalizeTransferFunction(
  b: readonly (readonly number[])[],
  a: RealVec
): NormalizedTransferFunction<number[][]>;
export function normalizeTransferFunction(
  b: RealVec | readonly (readonly number[])[],
  a: RealVec
): NormalizedTransferFunction<number[]> | NormalizedTransferFunction<number[][]> {
  const fn = 'normalizeTransferFunction';
  const nested = Array.isArray(b) && b.some((row) => Array.isArray(row));
  const source: readonly unknown[] = nested ? (b as readonly unknown[]) : [b];
  const rows = source.map((row) => numberVector(fn, row));
  const den = numberVector(fn, a);
  for (const v of [...rows.flat(), ...den]) {
    if (!Number.isFinite(v)) {
      throw new RangeError(`${fn}: coefficients must be finite (got ${v})`);
    }
  }
  const width = rows[0].length;
  if (width === 0 || rows.some((row) => row.length !== width)) {
    throw new RangeError(`${fn}: numerator b must be a non-empty rectangular array`);
  }
  const lead = den.findIndex((v) => v !== 0);
  if (lead < 0) {
    throw new RangeError(`${fn}: denominator a must have at least one nonzero element`);
  }
  const a0 = den[lead];
  const num = rows.map((row) => row.map((v) => v / a0));
  let skip = 0;
  while (skip < width - 1 && num.every((row) => Math.abs(row[skip]) <= 1e-14)) skip++;
  const trimmed = num.map((row) => row.slice(skip));
  const aOut = den.slice(lead).map((v) => v / a0);
  return nested ? { b: trimmed, a: aOut } : { b: trimmed[0], a: aOut };
}
