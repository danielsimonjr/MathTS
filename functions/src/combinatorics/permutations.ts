/**
 * Permutation representations, cycle decompositions, parity, inversion,
 * permutation application, permutation finding, and discrete vector distances (#1663).
 *
 * Conventions:
 * - Permutations are 0-based arrays `p` of length `n` forming a bijection on `{0, ..., n - 1}`,
 *   where `p[i]` is the image of `i` (`i -> p[i]`, matching SymPy `Permutation.array_form`).
 * - Composition is left-to-right: `(p * q)[i] = q[p[i]]` (matching SymPy and Wolfram `PermutationProduct`).
 * - `permute(list, p)` places `list[i]` at position `p[i]` (`out[p[i]] = list[i]`), so
 *   `permute(permute(list, p), q)` equals `permute(list, p * q)` and
 *   `permute(a, findPermutation(a, b))` equals `b` (matching Wolfram `Permute` / `FindPermutation`).
 *
 * @packageDocumentation
 */

import { naturalOrder, structuralEqual } from './predicates.js';

/**
 * Canonical disjoint-cycle representation of a permutation (Wolfram `Cycles`).
 *
 * Every cycle has length `>= 2`, starts with its smallest element, contains disjoint
 * non-negative 0-based integers, and cycles are sorted ascending by their smallest element.
 * The identity permutation has `cycles: []`.
 */
export interface CyclesObject {
  /** Discriminant tag identifying a cycle permutation object. */
  readonly type: 'Cycles';
  /** Canonical disjoint cycles of length >= 2 (0-based). */
  readonly cycles: readonly (readonly number[])[];
}

/** Input permutation accepted either as a 0-based array or as a {@link CyclesObject}. */
export type PermutationInput = readonly number[] | CyclesObject;

/** Type guard for {@link CyclesObject}. */
export function isCyclesObject(value: unknown): value is CyclesObject {
  return (
    typeof value === 'object' &&
    value !== null &&
    (value as { type?: unknown }).type === 'Cycles' &&
    Array.isArray((value as { cycles?: unknown }).cycles)
  );
}

/** Validate a 0-based permutation array and return a defensive copy. */
export function validatePermutationArray(perm: unknown, fnName: string): number[] {
  if (!Array.isArray(perm)) {
    throw new TypeError(`${fnName}: permutation must be an array or CyclesObject`);
  }
  const n = perm.length;
  const seen = new Uint8Array(n);
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const v = perm[i];
    if (typeof v !== 'number' || !Number.isSafeInteger(v)) {
      throw new RangeError(`${fnName}: permutation entries must be non-negative integers`);
    }
    if (v < 0 || v >= n) {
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

/** Return the minimum degree needed to represent a {@link CyclesObject} (0 for identity). */
export function cyclesDegree(c: CyclesObject): number {
  let maxEl = -1;
  for (let i = 0; i < c.cycles.length; i++) {
    const cyc = c.cycles[i] as readonly number[];
    for (let j = 0; j < cyc.length; j++) {
      const v = cyc[j] as number;
      if (v > maxEl) maxEl = v;
    }
  }
  return maxEl + 1;
}

/** Convert a {@link PermutationInput} to a 0-based array of length `degree` (default minimal). */
export function toPermutationArray(
  perm: PermutationInput,
  fnName: string,
  minDegree = 0
): number[] {
  if (isCyclesObject(perm)) {
    const canonical = cycles(perm.cycles);
    const deg = Math.max(minDegree, cyclesDegree(canonical));
    const arr = Array.from({ length: deg }, (_, i) => i);
    for (let i = 0; i < canonical.cycles.length; i++) {
      const cyc = canonical.cycles[i] as readonly number[];
      const len = cyc.length;
      for (let j = 0; j < len; j++) {
        arr[cyc[j] as number] = cyc[(j + 1) % len] as number;
      }
    }
    return arr;
  }
  const base = validatePermutationArray(perm, fnName);
  if (base.length >= minDegree) return base;
  const padded = base.slice();
  for (let i = base.length; i < minDegree; i++) padded.push(i);
  return padded;
}

/** Multiply two equal-length 0-based permutations left-to-right: `(p * q)[i] = q[p[i]]`. */
export function multiplyPermArrays(p: readonly number[], q: readonly number[]): number[] {
  const n = Math.max(p.length, q.length);
  const out = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    const pi = i < p.length ? (p[i] as number) : i;
    out[i] = pi < q.length ? (q[pi] as number) : pi;
  }
  return out;
}

/** Invert a 0-based permutation array: `inv[p[i]] = i`. */
export function invertPermArray(p: readonly number[]): number[] {
  const n = p.length;
  const inv = new Array<number>(n);
  for (let i = 0; i < n; i++) {
    inv[p[i] as number] = i;
  }
  return inv;
}

// =============================================================================
// Public Exports (Rows 12, 16, 18, 19, 23, 24, 27, 60)
// =============================================================================

/**
 * Construct a canonical disjoint-cycle permutation object (Wolfram `Cycles`).
 *
 * Cycles of length 0 or 1 (fixed points) are omitted, each remaining cycle is rotated
 * to start with its smallest element, and cycles are sorted ascending by their first element.
 *
 * @param cycleList - List of disjoint cycles using 0-based non-negative integers
 * @returns Canonical {@link CyclesObject}
 * @throws {TypeError} If `cycleList` or any cycle is not an array
 * @throws {RangeError} If any entry is negative, non-integer, or repeated across cycles
 */
export function cycles(cycleList: readonly (readonly number[])[]): CyclesObject {
  if (!Array.isArray(cycleList)) {
    throw new TypeError('cycles: cycleList must be an array of cycle arrays');
  }
  const seen = new Set<number>();
  const normalized: number[][] = [];

  for (let i = 0; i < cycleList.length; i++) {
    const raw = cycleList[i];
    if (!Array.isArray(raw)) {
      throw new TypeError(`cycles: cycleList[${i}] must be an array`);
    }
    const cyc: number[] = [];
    for (let j = 0; j < raw.length; j++) {
      const v = raw[j];
      if (typeof v !== 'number' || !Number.isSafeInteger(v) || v < 0) {
        throw new RangeError('cycles: cycle entries must be non-negative safe integers');
      }
      if (seen.has(v)) {
        throw new RangeError(
          `cycles: duplicate element ${v} across cycles (cycles must be disjoint)`
        );
      }
      seen.add(v);
      cyc.push(v);
    }
    if (cyc.length <= 1) continue;

    let minPos = 0;
    for (let j = 1; j < cyc.length; j++) {
      if ((cyc[j] as number) < (cyc[minPos] as number)) minPos = j;
    }
    const rotated = [...cyc.slice(minPos), ...cyc.slice(0, minPos)];
    normalized.push(rotated);
  }

  normalized.sort((a, b) => (a[0] as number) - (b[0] as number));
  return { type: 'Cycles', cycles: normalized };
}

/**
 * Convert a 0-based permutation array or {@link CyclesObject} to its canonical
 * disjoint-cycle decomposition (Wolfram `PermutationCycles`).
 *
 * @param perm - 0-based permutation array or {@link CyclesObject}
 * @returns Canonical {@link CyclesObject}
 * @throws {TypeError} If `perm` is not an array or `CyclesObject`
 * @throws {RangeError} If `perm` is not a valid bijection on `{0, ..., n - 1}`
 */
export function permutationCycles(perm: PermutationInput): CyclesObject {
  if (isCyclesObject(perm)) {
    return cycles(perm.cycles);
  }
  const arr = validatePermutationArray(perm, 'permutationCycles');
  const n = arr.length;
  const visited = new Uint8Array(n);
  const result: number[][] = [];

  for (let start = 0; start < n; start++) {
    if (visited[start] === 1) continue;
    const cyc: number[] = [];
    let cur = start;
    while (visited[cur] === 0) {
      visited[cur] = 1;
      cyc.push(cur);
      cur = arr[cur] as number;
    }
    if (cyc.length > 1) {
      result.push(cyc);
    }
  }

  return { type: 'Cycles', cycles: result };
}

/**
 * Compute the inverse of a permutation (Wolfram `InversePermutation`).
 *
 * Returns a 0-based array when given an array, or a canonical {@link CyclesObject}
 * when given a `CyclesObject`.
 *
 * @param perm - 0-based permutation array or {@link CyclesObject}
 * @returns Inverse permutation in the same representation as `perm`
 * @throws {TypeError} If `perm` is not a valid permutation input
 * @throws {RangeError} If `perm` is not a valid permutation
 */
export function inversePermutation(perm: readonly number[]): number[];
export function inversePermutation(perm: CyclesObject): CyclesObject;
export function inversePermutation(perm: PermutationInput): number[] | CyclesObject;
export function inversePermutation(perm: PermutationInput): number[] | CyclesObject {
  if (isCyclesObject(perm)) {
    const canonical = cycles(perm.cycles);
    const reversed = canonical.cycles.map((cyc) => cyc.slice().reverse());
    return cycles(reversed);
  }
  const arr = validatePermutationArray(perm, 'inversePermutation');
  return invertPermArray(arr);
}

/**
 * Permute the elements of `list` according to `perm` (Wolfram `Permute`).
 *
 * Element `list[i]` is placed at index `p[i]` (`out[p[i]] = list[i]`), so
 * `permute(permute(list, p), q)` equals `permute(list, p * q)`.
 * If `perm` acts on fewer elements than `list.length`, trailing elements stay fixed.
 *
 * @param list - Array whose elements are permuted
 * @param perm - 0-based permutation array or {@link CyclesObject}
 * @returns New permuted array
 * @throws {TypeError} If `list` is not an array or `perm` is invalid
 * @throws {RangeError} If `perm` moves an index `>= list.length`
 */
export function permuteList<T>(list: readonly T[], perm: PermutationInput): T[] {
  if (!Array.isArray(list)) {
    throw new TypeError('permute: list must be an array');
  }
  const p = toPermutationArray(perm, 'permute');
  if (p.length > list.length) {
    throw new RangeError(
      `permute: permutation degree (${p.length}) exceeds list length (${list.length})`
    );
  }
  const out = list.slice();
  for (let i = 0; i < p.length; i++) {
    out[p[i] as number] = list[i] as T;
  }
  return out;
}

/**
 * Compute the signature (parity / Levi-Civita sign) of a list or cycle permutation
 * (Wolfram `Signature`).
 *
 * - Returns `+1` if an even number of transpositions puts `list` into ascending order.
 * - Returns `-1` if an odd number of transpositions is needed.
 * - Returns `0` if `list` contains any repeated element.
 * - For a {@link CyclesObject}, returns `(-1)^(sum of (cycleLength - 1))` (`+1` or `-1`).
 *
 * @param input - Array of elements or {@link CyclesObject}
 * @returns `-1`, `0`, or `1`
 * @throws {TypeError} If `input` is neither an array nor a `CyclesObject`
 */
export function signature(input: readonly unknown[] | CyclesObject): -1 | 0 | 1 {
  if (isCyclesObject(input)) {
    const canonical = cycles(input.cycles);
    let parity = 0;
    for (let i = 0; i < canonical.cycles.length; i++) {
      parity ^= ((canonical.cycles[i] as readonly number[]).length - 1) & 1;
    }
    return parity === 0 ? 1 : -1;
  }
  if (!Array.isArray(input)) {
    throw new TypeError('signature: input must be an array or CyclesObject');
  }
  const n = input.length;
  if (n <= 1) return 1;

  // Sort indices by naturalOrder and check for duplicates in O(n log n)
  const order = Array.from({ length: n }, (_, i) => i);
  order.sort((i, j) => {
    const c = naturalOrder(input[i], input[j]);
    return c !== 0 ? c : i - j;
  });
  for (let i = 1; i < n; i++) {
    if (naturalOrder(input[order[i - 1] as number], input[order[i] as number]) === 0) {
      return 0;
    }
  }

  // Count cycles of the ordering permutation
  const visited = new Uint8Array(n);
  let parity = 0;
  for (let i = 0; i < n; i++) {
    if (visited[i] === 1) continue;
    let cur = i;
    let len = 0;
    while (visited[cur] === 0) {
      visited[cur] = 1;
      cur = order[cur] as number;
      len++;
    }
    parity ^= (len - 1) & 1;
  }
  return parity === 0 ? 1 : -1;
}

/**
 * Find the permutation (as a {@link CyclesObject}) that sorts `expr1` into canonical
 * ascending order, or rearranges `expr1` into `expr2` (Wolfram `FindPermutation`).
 *
 * Satisfies `permute(expr1, findPermutation(expr1, expr2))` deeply equal to `expr2`.
 *
 * @param expr1 - Source array
 * @param expr2 - Optional target rearrangement of `expr1` (defaults to sorted `expr1`)
 * @returns Canonical {@link CyclesObject} mapping `expr1` to `expr2`
 * @throws {TypeError} If `expr1` (or `expr2`) is not an array
 * @throws {RangeError} If `expr1` and `expr2` do not have the same multiset of elements
 */
export function findPermutation<T>(expr1: readonly T[], expr2?: readonly T[]): CyclesObject {
  if (!Array.isArray(expr1)) {
    throw new TypeError('findPermutation: expr1 must be an array');
  }
  const n = expr1.length;

  if (expr2 === undefined) {
    // Sort indices stably: order[sortedPos] = origPos => p[origPos] = sortedPos
    const order = Array.from({ length: n }, (_, i) => i);
    order.sort((i, j) => {
      const c = naturalOrder(expr1[i], expr1[j]);
      return c !== 0 ? c : i - j;
    });
    const p = new Array<number>(n);
    for (let sortedPos = 0; sortedPos < n; sortedPos++) {
      p[order[sortedPos] as number] = sortedPos;
    }
    return permutationCycles(p);
  }

  if (!Array.isArray(expr2)) {
    throw new TypeError('findPermutation: expr2 must be an array');
  }
  if (expr1.length !== expr2.length) {
    throw new RangeError('findPermutation: expr1 and expr2 must have the same length');
  }

  // Sort both arrays stably and verify elementwise match
  const ord1 = Array.from({ length: n }, (_, i) => i).sort((i, j) => {
    const c = naturalOrder(expr1[i], expr1[j]);
    return c !== 0 ? c : i - j;
  });
  const ord2 = Array.from({ length: n }, (_, i) => i).sort((i, j) => {
    const c = naturalOrder(expr2[i], expr2[j]);
    return c !== 0 ? c : i - j;
  });

  const p = new Array<number>(n);
  for (let k = 0; k < n; k++) {
    const i1 = ord1[k] as number;
    const i2 = ord2[k] as number;
    if (!structuralEqual(expr1[i1], expr2[i2])) {
      throw new RangeError('findPermutation: expr2 is not a permutation of expr1');
    }
    // Element at i1 in expr1 moves to position i2 in expr2
    p[i1] = i2;
  }
  return permutationCycles(p);
}

/**
 * Compute the Hamming distance between two equal-length strings or arrays
 * (Wolfram `HammingDistance`): the number of positions at which corresponding
 * elements differ.
 *
 * @param u - First string or array
 * @param v - Second string or array of the same type and length
 * @returns Integer count of differing positions in `[0, u.length]`
 * @throws {TypeError} If `u` and `v` are not both strings or both arrays
 * @throws {RangeError} If `u` and `v` have different lengths
 */
export function hammingDistance(
  u: string | readonly unknown[],
  v: string | readonly unknown[]
): number {
  if (typeof u === 'string' && typeof v === 'string') {
    if (u.length !== v.length) {
      throw new RangeError(
        `hammingDistance: strings must have equal length (got ${u.length} and ${v.length})`
      );
    }
    let count = 0;
    for (let i = 0; i < u.length; i++) {
      if (u.charCodeAt(i) !== v.charCodeAt(i)) count++;
    }
    return count;
  }
  if (Array.isArray(u) && Array.isArray(v)) {
    if (u.length !== v.length) {
      throw new RangeError(
        `hammingDistance: arrays must have equal length (got ${u.length} and ${v.length})`
      );
    }
    let count = 0;
    for (let i = 0; i < u.length; i++) {
      if (!structuralEqual(u[i], v[i])) count++;
    }
    return count;
  }
  throw new TypeError('hammingDistance: u and v must both be strings or both be arrays');
}

/**
 * Compute the matching dissimilarity between two equal-length arrays or strings
 * (Wolfram `MatchingDissimilarity`): the fraction of positions at which corresponding
 * elements differ (`hammingDistance(u, v) / u.length`).
 *
 * Returns `NaN` for empty inputs (`0 / 0`), matching `scipy.spatial.distance.hamming([], [])`.
 *
 * @param u - First array or string
 * @param v - Second array or string of the same type and length
 * @returns Dissimilarity ratio in `[0, 1]` (or `NaN` when both inputs are empty)
 * @throws {TypeError} If `u` and `v` are not both arrays or both strings
 * @throws {RangeError} If `u` and `v` have different lengths
 */
export function matchingDissimilarity(
  u: string | readonly unknown[],
  v: string | readonly unknown[]
): number {
  const dist = hammingDistance(u, v);
  const len = u.length;
  return len === 0 ? NaN : dist / len;
}
