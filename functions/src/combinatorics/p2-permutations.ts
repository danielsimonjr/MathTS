/**
 * Permutation predicates, accessors, and algebraic operations for `#1664` (`FN-COMB-1-p2`):
 *
 * - `PermutationCyclesQ` (`permutationCyclesQ`)
 * - `PermutationListQ` (`permutationListQ`)
 * - `PermutationList` (`permutationList`)
 * - `PermutationSupport` (`permutationSupport`)
 * - `PermutationLength` (`permutationLength`)
 * - `PermutationMin` (`permutationMin`)
 * - `PermutationMax` (`permutationMax`)
 * - `PermutationOrder` (`permutationOrder`)
 * - `PermutationPower` (`permutationPower`)
 * - `PermutationProduct` (`permutationProduct`)
 * - `PermutationReplace` (`permutationReplace`)
 *
 * Conventions (matching `#1663` and SymPy `sympy.combinatorics`):
 * - Points are 0-based non-negative integers `{0, 1, ..., degree - 1}`.
 * - Permutations act on the right (`i -> p[i]`) with left-to-right composition
 *   `(p * q)[i] = q[p[i]]` (matching Wolfram `PermutationProduct[p, q]` and SymPy `p * q`).
 * - Disjoint-cycle objects have exact shape `{ type: 'Cycles', cycles: readonly (readonly number[])[] }`
 *   with canonical cycles of length `>= 2` (smallest element first in each cycle, sorted ascending
 *   by first element).
 *
 * @packageDocumentation
 */

/** Canonical disjoint-cycle permutation object (structurally identical to `#1663` `CyclesObject`). */
export interface CombP2CyclesObject {
  /** Discriminant tag identifying a disjoint-cycle permutation. */
  readonly type: 'Cycles';
  /** Canonical disjoint cycles of length `>= 2` over 0-based points `{0, 1, ...}`. */
  readonly cycles: readonly (readonly number[])[];
}

/** Input permutation accepted as a 0-based permutation array or a {@link CombP2CyclesObject}. */
export type CombP2PermutationInput = readonly number[] | CombP2CyclesObject;

/** Recursive nested array of non-negative point indices accepted by {@link permutationReplace}. */
export type CombP2PointTree = number | readonly CombP2PointTree[];

/** Check whether an unknown value is structurally a {@link CombP2CyclesObject}. */
export function p2IsCyclesObject(value: unknown): value is CombP2CyclesObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const rec = value as Record<string, unknown>;
  return rec.type === 'Cycles' && Array.isArray(rec.cycles);
}

/** Greatest common divisor of two positive `bigint` values. */
export function p2BigIntGcd(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

/** Least common multiple of two positive `bigint` values. */
export function p2BigIntLcm(a: bigint, b: bigint): bigint {
  if (a === 0n || b === 0n) return 0n;
  return (a / p2BigIntGcd(a, b)) * b;
}

/** Canonicalize an array of validated disjoint cycles into a {@link CombP2CyclesObject}. */
export function p2CanonicalizeCycles(
  rawCycles: readonly (readonly number[])[]
): CombP2CyclesObject {
  const normalized: number[][] = [];
  for (let i = 0; i < rawCycles.length; i++) {
    const cyc = rawCycles[i];
    if (cyc.length < 2) continue;
    let minIdx = 0;
    for (let j = 1; j < cyc.length; j++) {
      if (cyc[j] < cyc[minIdx]) minIdx = j;
    }
    const rotated = new Array<number>(cyc.length);
    for (let j = 0; j < cyc.length; j++) {
      rotated[j] = cyc[(minIdx + j) % cyc.length];
    }
    normalized.push(rotated);
  }
  normalized.sort((a, b) => a[0] - b[0]);
  return { type: 'Cycles', cycles: normalized };
}

/** Validate and convert a 0-based permutation array into canonical {@link CombP2CyclesObject}. */
export function p2ArrayToCycles(arr: readonly number[]): CombP2CyclesObject {
  const n = arr.length;
  const visited = new Uint8Array(n);
  const out: number[][] = [];
  for (let i = 0; i < n; i++) {
    if (visited[i]) continue;
    if (arr[i] === i) {
      visited[i] = 1;
      continue;
    }
    const cyc: number[] = [];
    let cur = i;
    while (!visited[cur]) {
      visited[cur] = 1;
      cyc.push(cur);
      cur = arr[cur];
    }
    if (cyc.length >= 2) out.push(cyc);
  }
  return p2CanonicalizeCycles(out);
}

/** Validate raw disjoint cycle list (each cycle has non-negative safe integers, globally disjoint). */
function p2ValidateCycleList(rawCycles: unknown, fnName: string): readonly (readonly number[])[] {
  if (!Array.isArray(rawCycles)) {
    throw new TypeError(`${fnName}: cycles must be an array of integer cycles`);
  }
  const seen = new Set<number>();
  const out: number[][] = [];
  for (let i = 0; i < rawCycles.length; i++) {
    const cyc = rawCycles[i];
    if (!Array.isArray(cyc)) {
      throw new TypeError(`${fnName}: cycle at index ${i} must be an array`);
    }
    const copy = new Array<number>(cyc.length);
    for (let j = 0; j < cyc.length; j++) {
      const pt = cyc[j];
      if (typeof pt !== 'number') {
        throw new TypeError(`${fnName}: cycle entry must be a number`);
      }
      if (!Number.isSafeInteger(pt) || pt < 0) {
        throw new RangeError(`${fnName}: cycle entry must be a non-negative integer (got ${pt})`);
      }
      if (seen.has(pt)) {
        throw new RangeError(`${fnName}: cycles are not disjoint (duplicate point ${pt})`);
      }
      seen.add(pt);
      copy[j] = pt;
    }
    out.push(copy);
  }
  return out;
}

/** Validate a 0-based permutation array of `{0, ..., n - 1}` and return a defensive copy. */
export function p2ValidatePermArray(arr: unknown, fnName: string): number[] {
  if (!Array.isArray(arr)) {
    throw new TypeError(`${fnName}: permutation must be an array or Cycles object`);
  }
  const n = arr.length;
  const seen = new Uint8Array(n);
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const v = arr[i];
    if (typeof v !== 'number') {
      throw new TypeError(`${fnName}: permutation entries must be numbers`);
    }
    if (!Number.isSafeInteger(v) || v < 0 || v >= n) {
      throw new RangeError(`${fnName}: permutation entry ${v} is out of range [0, ${n - 1}]`);
    }
    if (seen[v] === 1) {
      throw new RangeError(`${fnName}: duplicate entry ${v} in permutation`);
    }
    seen[v] = 1;
    out[i] = v;
  }
  return out;
}

/** Compute the minimal degree (`maxMovedPoint + 1`, or `0` for identity) of a {@link CombP2CyclesObject}. */
export function p2CyclesMinDegree(c: CombP2CyclesObject): number {
  let maxPt = -1;
  for (let i = 0; i < c.cycles.length; i++) {
    const cyc = c.cycles[i];
    if (cyc.length < 2) continue;
    for (let j = 0; j < cyc.length; j++) {
      if (cyc[j] > maxPt) maxPt = cyc[j];
    }
  }
  return maxPt + 1;
}

/** Normalize any {@link CombP2PermutationInput} into a canonical {@link CombP2CyclesObject}. */
export function p2NormalizeToCycles(
  perm: CombP2PermutationInput,
  fnName: string
): CombP2CyclesObject {
  if (p2IsCyclesObject(perm)) {
    const validated = p2ValidateCycleList(perm.cycles, fnName);
    return p2CanonicalizeCycles(validated);
  }
  const arr = p2ValidatePermArray(perm, fnName);
  return p2ArrayToCycles(arr);
}

/** Convert any {@link CombP2PermutationInput} into a 0-based array of length `degree`. */
export function p2NormalizeToArray(
  perm: CombP2PermutationInput,
  fnName: string,
  minLength?: number
): number[] {
  if (p2IsCyclesObject(perm)) {
    const canon = p2CanonicalizeCycles(p2ValidateCycleList(perm.cycles, fnName));
    const needed = p2CyclesMinDegree(canon);
    const len = minLength !== undefined ? minLength : needed;
    if (len < needed) {
      throw new RangeError(
        `${fnName}: requested length ${len} is smaller than permutation degree ${needed}`
      );
    }
    const out = Array.from({ length: len }, (_, i) => i);
    for (let i = 0; i < canon.cycles.length; i++) {
      const cyc = canon.cycles[i];
      const L = cyc.length;
      for (let j = 0; j < L; j++) {
        out[cyc[j]] = cyc[(j + 1) % L];
      }
    }
    return out;
  }
  const arr = p2ValidatePermArray(perm, fnName);
  if (minLength === undefined) return arr;
  // Find minimum required length (trimming trailing fixed points only when requested len >= movedMax+1).
  let needed = 0;
  for (let i = arr.length - 1; i >= 0; i--) {
    if (arr[i] !== i) {
      needed = i + 1;
      break;
    }
  }
  if (minLength < needed) {
    throw new RangeError(
      `${fnName}: requested length ${minLength} is smaller than permutation support degree ${needed}`
    );
  }
  const out = new Array<number>(minLength);
  for (let i = 0; i < minLength; i++) {
    out[i] = i < arr.length ? arr[i] : i;
  }
  return out;
}

/** Left-to-right composition `(p * q)[i] = q[p[i]]` on equal-length arrays. */
export function p2MultiplyArrays(p: readonly number[], q: readonly number[]): number[] {
  const n = Math.max(p.length, q.length);
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const pi = i < p.length ? p[i] : i;
    out[i] = pi < q.length ? q[pi] : pi;
  }
  return out;
}

/** Invert a 0-based permutation array. */
export function p2InvertArray(p: readonly number[]): number[] {
  const n = p.length;
  const inv = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    inv[p[i]] = i;
  }
  return inv;
}

/**
 * Test whether `expr` is a valid disjoint-cycle permutation representation,
 * matching Wolfram `PermutationCyclesQ[expr]`.
 *
 * Accepts either a {@link CombP2CyclesObject} (`{ type: 'Cycles', cycles }`) or a raw
 * 2-D array of disjoint cycles `number[][]` over non-negative integers. Never throws.
 *
 * @param expr - Arbitrary value to test.
 * @returns `true` if `expr` represents valid disjoint cycles, `false` otherwise.
 */
export function permutationCyclesQ(expr: unknown): boolean {
  let rawCycles: unknown;
  if (p2IsCyclesObject(expr)) {
    rawCycles = expr.cycles;
  } else if (Array.isArray(expr)) {
    rawCycles = expr;
  } else {
    return false;
  }
  if (!Array.isArray(rawCycles)) return false;
  const seen = new Set<number>();
  for (let i = 0; i < rawCycles.length; i++) {
    const cyc = rawCycles[i];
    if (!Array.isArray(cyc) || cyc.length === 0) return false;
    for (let j = 0; j < cyc.length; j++) {
      const pt = cyc[j];
      if (typeof pt !== 'number' || !Number.isSafeInteger(pt) || pt < 0) return false;
      if (seen.has(pt)) return false;
      seen.add(pt);
    }
  }
  return true;
}

/**
 * Test whether `expr` is a valid 0-based permutation list of `{0, 1, ..., n - 1}`,
 * matching Wolfram `PermutationListQ[expr]`. Never throws.
 *
 * @param expr - Arbitrary value to test.
 * @returns `true` if `expr` is a bijection array on `{0, ..., n - 1}`, `false` otherwise.
 */
export function permutationListQ(expr: unknown): boolean {
  if (!Array.isArray(expr)) return false;
  const n = expr.length;
  const seen = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const v = expr[i];
    if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0 || v >= n) return false;
    if (seen[v] === 1) return false;
    seen[v] = 1;
  }
  return true;
}

/**
 * Convert a permutation (disjoint-cycle object or array) into a 0-based permutation list
 * of length `len` (defaulting to the minimal degree needed for all moved points), matching
 * Wolfram `PermutationList[perm, len?]`.
 *
 * @param perm - Permutation in disjoint-cycle or array form.
 * @param len - Optional non-negative integer output length (`>= maxMovedPoint + 1`).
 * @returns 0-based permutation array `number[]`.
 * @throws TypeError if `perm` or `len` has an invalid type.
 * @throws RangeError if `perm` is malformed or `len` is negative / smaller than degree.
 */
export function permutationList(perm: CombP2PermutationInput, len?: number): number[] {
  if (len !== undefined) {
    if (typeof len !== 'number') {
      throw new TypeError('permutationList: len must be a number');
    }
    if (!Number.isSafeInteger(len) || len < 0) {
      throw new RangeError(`permutationList: len must be a non-negative integer (got ${len})`);
    }
  }
  return p2NormalizeToArray(perm, 'permutationList', len);
}

/**
 * Return the sorted list of points not fixed by `perm` (`{ i | perm(i) !== i }`),
 * matching Wolfram `PermutationSupport[perm]`.
 *
 * @param perm - Permutation in disjoint-cycle or array form.
 * @returns Sorted ascending array of moved point indices (`[]` for identity).
 */
export function permutationSupport(perm: CombP2PermutationInput): number[] {
  const canon = p2NormalizeToCycles(perm, 'permutationSupport');
  const pts: number[] = [];
  for (let i = 0; i < canon.cycles.length; i++) {
    const cyc = canon.cycles[i];
    for (let j = 0; j < cyc.length; j++) pts.push(cyc[j]);
  }
  pts.sort((a, b) => a - b);
  return pts;
}

/**
 * Return the number of points moved by `perm` (`|PermutationSupport[perm]|`),
 * matching Wolfram `PermutationLength[perm]`.
 *
 * @param perm - Permutation in disjoint-cycle or array form.
 * @returns Non-negative integer count of non-fixed points.
 */
export function permutationLength(perm: CombP2PermutationInput): number {
  const canon = p2NormalizeToCycles(perm, 'permutationLength');
  let count = 0;
  for (let i = 0; i < canon.cycles.length; i++) {
    count += canon.cycles[i].length;
  }
  return count;
}

/**
 * Return the smallest point moved by `perm`, or `Infinity` for the identity permutation,
 * matching Wolfram `PermutationMin[perm]`.
 *
 * @param perm - Permutation in disjoint-cycle or array form.
 * @returns Minimum moved 0-based point index, or `Infinity` if `perm` is the identity.
 */
export function permutationMin(perm: CombP2PermutationInput): number {
  const canon = p2NormalizeToCycles(perm, 'permutationMin');
  if (canon.cycles.length === 0) return Infinity;
  // Canonical cycles are sorted by their smallest element (cyc[0]).
  return canon.cycles[0][0];
}

/**
 * Return the largest point moved by `perm`, or `-Infinity` for the identity permutation,
 * matching Wolfram `PermutationMax[perm]`.
 *
 * @param perm - Permutation in disjoint-cycle or array form.
 * @returns Maximum moved 0-based point index, or `-Infinity` if `perm` is the identity.
 */
export function permutationMax(perm: CombP2PermutationInput): number {
  const canon = p2NormalizeToCycles(perm, 'permutationMax');
  if (canon.cycles.length === 0) return -Infinity;
  let maxPt = -1;
  for (let i = 0; i < canon.cycles.length; i++) {
    const cyc = canon.cycles[i];
    for (let j = 0; j < cyc.length; j++) {
      if (cyc[j] > maxPt) maxPt = cyc[j];
    }
  }
  return maxPt;
}

/**
 * Compute the exact group-theoretic order of `perm` (the least common multiple of its
 * disjoint cycle lengths, `1n` for identity), matching Wolfram `PermutationOrder[perm]`
 * and SymPy `Permutation.order()`.
 *
 * Returns an exact `bigint` so large permutation orders (Landau's function `g(n)`) never
 * lose precision.
 *
 * @param perm - Permutation in disjoint-cycle or array form.
 * @returns Exact positive `bigint` order (`perm^order = identity`).
 */
export function permutationOrder(perm: CombP2PermutationInput): bigint {
  const canon = p2NormalizeToCycles(perm, 'permutationOrder');
  let ord = 1n;
  for (let i = 0; i < canon.cycles.length; i++) {
    ord = p2BigIntLcm(ord, BigInt(canon.cycles[i].length));
  }
  return ord;
}

/**
 * Raise a permutation `perm` to any integer power `n` (positive, zero, or negative),
 * matching Wolfram `PermutationPower[perm, n]` and SymPy `perm ** n`.
 *
 * Runs in `O(|support|)` time directly on the disjoint cycle decomposition, so arbitrarily
 * huge exponents (including `bigint` exponents) execute instantaneously.
 *
 * @param perm - Permutation in disjoint-cycle or array form.
 * @param n - Integer exponent (`number` or `bigint`; negative values compute powers of the inverse).
 * @returns A {@link CombP2CyclesObject} when `perm` is a cycles object, or a `number[]` of the same length when `perm` is an array.
 */
export function permutationPower(perm: CombP2CyclesObject, n: number | bigint): CombP2CyclesObject;
export function permutationPower(perm: readonly number[], n: number | bigint): number[];
export function permutationPower(
  perm: CombP2PermutationInput,
  n: number | bigint
): CombP2CyclesObject | number[];
export function permutationPower(
  perm: CombP2PermutationInput,
  n: number | bigint
): CombP2CyclesObject | number[] {
  let exp: bigint;
  if (typeof n === 'bigint') {
    exp = n;
  } else if (typeof n === 'number') {
    if (!Number.isSafeInteger(n)) {
      throw new RangeError(`permutationPower: exponent must be an integer (got ${n})`);
    }
    exp = BigInt(n);
  } else {
    throw new TypeError('permutationPower: exponent must be a number or bigint');
  }

  const isCycles = p2IsCyclesObject(perm);
  const inputLen = isCycles ? 0 : p2ValidatePermArray(perm, 'permutationPower').length;
  const canon = p2NormalizeToCycles(perm, 'permutationPower');

  const poweredCycles: number[][] = [];
  if (exp !== 0n) {
    for (let i = 0; i < canon.cycles.length; i++) {
      const cyc = canon.cycles[i];
      const L = cyc.length;
      const Lb = BigInt(L);
      const step = Number(((exp % Lb) + Lb) % Lb);
      if (step === 0) continue;
      const visited = new Uint8Array(L);
      for (let start = 0; start < L; start++) {
        if (visited[start]) continue;
        const sub: number[] = [];
        let pos = start;
        while (!visited[pos]) {
          visited[pos] = 1;
          sub.push(cyc[pos]);
          pos = (pos + step) % L;
        }
        if (sub.length >= 2) poweredCycles.push(sub);
      }
    }
  }

  const resCycles = p2CanonicalizeCycles(poweredCycles);
  if (isCycles) return resCycles;
  return p2NormalizeToArray(resCycles, 'permutationPower', inputLen);
}

/**
 * Compute the left-to-right product `p_1 * p_2 * ... * p_k` of zero or more permutations,
 * where `(p * q)(i) = q(p(i))`, matching Wolfram `PermutationProduct[p1, p2, ...]` and
 * SymPy `p1 * p2 * ...`.
 *
 * Returns a canonical {@link CombP2CyclesObject} when no arguments are supplied or any
 * argument is a cycles object; returns a 0-based `number[]` when all arguments are arrays.
 *
 * @param perms - Zero or more permutations in disjoint-cycle or array form.
 * @returns Composite permutation.
 */
export function permutationProduct(
  ...perms: readonly CombP2PermutationInput[]
): CombP2CyclesObject | number[] {
  if (perms.length === 0) {
    return { type: 'Cycles', cycles: [] };
  }
  let allArrays = true;
  let maxLen = 0;
  const normalized: number[][] = [];
  for (let i = 0; i < perms.length; i++) {
    const p = perms[i];
    if (p2IsCyclesObject(p)) {
      allArrays = false;
    }
    const arr = p2NormalizeToArray(p, 'permutationProduct');
    if (arr.length > maxLen) maxLen = arr.length;
    normalized.push(arr);
  }

  let acc = Array.from({ length: maxLen }, (_, i) => i);
  for (let i = 0; i < normalized.length; i++) {
    acc = p2MultiplyArrays(acc, normalized[i]);
  }
  return allArrays ? acc : p2ArrayToCycles(acc);
}

/**
 * Replace point indices in `expr` (a single non-negative integer or arbitrarily nested
 * array of point indices) with their images under `perm`, matching Wolfram
 * `PermutationReplace[expr, perm]`.
 *
 * Points outside the support of `perm` are left fixed.
 *
 * @param expr - Point index or nested array of point indices.
 * @param perm - Permutation in disjoint-cycle or array form.
 * @returns Image point or nested array with the exact same structure as `expr`.
 */
export function permutationReplace(expr: number, perm: CombP2PermutationInput): number;
export function permutationReplace(expr: readonly number[], perm: CombP2PermutationInput): number[];
export function permutationReplace(
  expr: CombP2PointTree,
  perm: CombP2PermutationInput
): CombP2PointTree;
export function permutationReplace(
  expr: CombP2PointTree,
  perm: CombP2PermutationInput
): CombP2PointTree {
  const arr = p2NormalizeToArray(perm, 'permutationReplace');
  const mapPoint = (pt: number): number => {
    if (!Number.isSafeInteger(pt) || pt < 0) {
      throw new RangeError(
        `permutationReplace: point index must be a non-negative integer (got ${pt})`
      );
    }
    return pt < arr.length ? arr[pt] : pt;
  };

  const applyTree = (node: unknown, depth: number): CombP2PointTree => {
    if (depth > 64) {
      throw new RangeError('permutationReplace: nesting depth exceeds limit (64)');
    }
    if (typeof node === 'number') {
      return mapPoint(node);
    }
    if (Array.isArray(node)) {
      return node.map((item) => applyTree(item, depth + 1));
    }
    throw new TypeError(
      'permutationReplace: expr must be a non-negative integer or nested array of integers'
    );
  };

  return applyTree(expr, 0);
}
