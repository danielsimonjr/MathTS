/**
 * Permutation queries and arithmetic, and the general permutation-group constructors (#1664).
 *
 * Conventions are those of `permutations.ts`: points are 0-based (Wolfram counts from 1), a
 * permutation is an array `p` with `i -> p[i]` or a {@link CyclesObject}, and products act from
 * left to right. A function that returns a permutation returns an array when every input is an
 * array, and a canonical {@link CyclesObject} otherwise.
 *
 * | Wolfram | here |
 * | --- | --- |
 * | `PermutationMax[Cycles[{}]] = 0` | `permutationMax(cycles([])) = -1` |
 * | `PermutationMin[Cycles[{}]] = Infinity` | `permutationMin(cycles([])) = Infinity` |
 *
 * @packageDocumentation
 */

import { factorialBigInt } from './integers.js';
import {
  groupStabilizerChain,
  isPermutationGroup,
  type GroupInput,
  type PermutationGroup,
} from './permutation-groups.js';
import {
  cycles,
  cyclesDegree,
  isCyclesObject,
  multiplyPermArrays,
  permutationCycles,
  toPermutationArray,
  type CyclesObject,
  type PermutationInput,
} from './permutations.js';

/** Nested array of 0-based points, as {@link permutationReplace} accepts. */
export type PointExpression = number | readonly PointExpression[];

/** Validate that `value` is a permutation array or a cycles object. */
function assertPermutation(value: unknown, fnName: string): PermutationInput {
  if (!Array.isArray(value) && !isCyclesObject(value)) {
    throw new TypeError(`${fnName}: permutation must be an array or CyclesObject`);
  }
  return value;
}

/** Validate a non-negative safe integer. */
function assertCount(value: unknown, fnName: string, name: string): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fnName}: ${name} must be a non-negative integer`);
  }
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new RangeError(`${fnName}: ${name} must be a non-negative integer (got ${value})`);
  }
  return value;
}

/**
 * Test whether `expr` is a valid permutation in cyclic form (Wolfram `PermutationCyclesQ`):
 * a {@link CyclesObject} whose cycles are disjoint arrays of non-negative integers.
 *
 * @param expr - Any value
 * @returns `true` for a valid cyclic form; `false` for anything else, arrays included
 */
export function permutationCyclesQ(expr: unknown): expr is CyclesObject {
  if (!isCyclesObject(expr)) return false;
  const seen = new Set<unknown>();
  for (const cycle of expr.cycles as readonly unknown[]) {
    if (!Array.isArray(cycle)) return false;
    for (const point of cycle) {
      if (typeof point !== 'number' || !Number.isSafeInteger(point) || point < 0) return false;
      if (seen.has(point)) return false;
      seen.add(point);
    }
  }
  return true;
}

/**
 * Test whether `expr` is a valid permutation list (Wolfram `PermutationListQ`): an array that
 * holds each of `0, 1, ..., n - 1` exactly once. The empty array is the identity on no points.
 *
 * @param expr - Any value
 * @returns `true` if `expr` is a permutation list
 */
export function permutationListQ(expr: unknown): expr is number[] {
  if (!Array.isArray(expr)) return false;
  const seen = new Uint8Array(expr.length);
  for (let i = 0; i < expr.length; i++) {
    const v: unknown = expr[i];
    if (typeof v !== 'number' || !Number.isInteger(v) || v < 0 || v >= expr.length) return false;
    if (seen[v] === 1) return false;
    seen[v] = 1;
  }
  return true;
}

/**
 * Convert a permutation to list form (Wolfram `PermutationList`).
 *
 * @param perm - Permutation array or {@link CyclesObject}
 * @param length - Length of the result; default is the shortest list that holds `perm`
 * @returns Array `p` with `p[i]` the image of `i`
 * @throws TypeError If an argument has the wrong type
 * @throws RangeError If `perm` is not a permutation, or moves a point `>= length`
 * @example
 * ```typescript
 * permutationList(cycles([[0, 2]]), 4); // [2, 1, 0, 3]
 * ```
 */
export function permutationList(perm: PermutationInput, length?: number): number[] {
  const p = assertPermutation(perm, 'permutationList');
  if (length === undefined) return toPermutationArray(p, 'permutationList');
  const n = assertCount(length, 'permutationList', 'length');
  const c = permutationCycles(p);
  if (cyclesDegree(c) > n) {
    throw new RangeError(`permutationList: permutation moves a point beyond length ${n}`);
  }
  return toPermutationArray(c, 'permutationList', n);
}

/**
 * Points that a permutation moves, in ascending order (Wolfram `PermutationSupport`).
 *
 * @param perm - Permutation array or {@link CyclesObject}
 * @returns Sorted 0-based moved points; empty for the identity
 * @throws TypeError If `perm` has the wrong type
 * @throws RangeError If `perm` is not a permutation
 */
export function permutationSupport(perm: PermutationInput): number[] {
  const c = permutationCycles(assertPermutation(perm, 'permutationSupport'));
  return c.cycles.flat().sort((a, b) => a - b);
}

/**
 * Number of points that a permutation moves (Wolfram `PermutationLength`).
 *
 * This is the size of {@link permutationSupport}, not the length of the list form.
 *
 * @param perm - Permutation array or {@link CyclesObject}
 * @returns Count of moved points
 * @throws TypeError If `perm` has the wrong type
 * @throws RangeError If `perm` is not a permutation
 */
export function permutationLength(perm: PermutationInput): number {
  const c = permutationCycles(assertPermutation(perm, 'permutationLength'));
  return c.cycles.reduce((sum, cycle) => sum + cycle.length, 0);
}

/**
 * Largest point that a permutation moves (Wolfram `PermutationMax`, 0-based).
 *
 * @param perm - Permutation array or {@link CyclesObject}
 * @returns Largest moved point, or `-1` for the identity
 * @throws TypeError If `perm` has the wrong type
 * @throws RangeError If `perm` is not a permutation
 */
export function permutationMax(perm: PermutationInput): number {
  return cyclesDegree(permutationCycles(assertPermutation(perm, 'permutationMax'))) - 1;
}

/**
 * Smallest point that a permutation moves (Wolfram `PermutationMin`, 0-based).
 *
 * @param perm - Permutation array or {@link CyclesObject}
 * @returns Smallest moved point, or `Infinity` for the identity
 * @throws TypeError If `perm` has the wrong type
 * @throws RangeError If `perm` is not a permutation
 */
export function permutationMin(perm: PermutationInput): number {
  const c = permutationCycles(assertPermutation(perm, 'permutationMin'));
  return c.cycles[0]?.[0] ?? Infinity;
}

/** Greatest common divisor of two positive bigints. */
function gcdBig(a: bigint, b: bigint): bigint {
  let x = a;
  let y = b;
  while (y !== 0n) [x, y] = [y, x % y];
  return x;
}

/**
 * Order of a permutation: the smallest positive `m` with `perm^m` the identity
 * (Wolfram `PermutationOrder`), the least common multiple of the cycle lengths.
 *
 * @param perm - Permutation array or {@link CyclesObject}
 * @returns Exact order (`1n` for the identity)
 * @throws TypeError If `perm` has the wrong type
 * @throws RangeError If `perm` is not a permutation
 */
export function permutationOrder(perm: PermutationInput): bigint {
  const c = permutationCycles(assertPermutation(perm, 'permutationOrder'));
  let order = 1n;
  for (const length of new Set(c.cycles.map((cycle) => cycle.length))) {
    const l = BigInt(length);
    order = (order / gcdBig(order, l)) * l;
  }
  return order;
}

/**
 * Integer power of a permutation (Wolfram `PermutationPower`). A negative exponent gives a
 * power of the inverse, and exponent `0` gives the identity. The cost does not depend on `n`.
 *
 * @param perm - Permutation array or {@link CyclesObject}
 * @param n - Integer exponent (`number` or `bigint`)
 * @returns `perm^n` in the representation of `perm`
 * @throws TypeError If an argument has the wrong type
 * @throws RangeError If `n` is not a safe integer, or `perm` is not a permutation
 */
export function permutationPower(perm: readonly number[], n: number | bigint): number[];
export function permutationPower(perm: CyclesObject, n: number | bigint): CyclesObject;
export function permutationPower(
  perm: PermutationInput,
  n: number | bigint
): number[] | CyclesObject;
export function permutationPower(
  perm: PermutationInput,
  n: number | bigint
): number[] | CyclesObject {
  const p = assertPermutation(perm, 'permutationPower');
  if (typeof n !== 'number' && typeof n !== 'bigint') {
    throw new TypeError('permutationPower: exponent must be an integer');
  }
  if (typeof n === 'number' && !Number.isSafeInteger(n)) {
    throw new RangeError(`permutationPower: exponent must be a safe integer (got ${n})`);
  }
  const exponent = BigInt(n);
  const out = toPermutationArray(p, 'permutationPower');
  for (const cycle of permutationCycles(p).cycles) {
    const len = cycle.length;
    const shift = Number(((exponent % BigInt(len)) + BigInt(len)) % BigInt(len));
    for (let i = 0; i < len; i++) out[cycle[i] as number] = cycle[(i + shift) % len] as number;
  }
  return isCyclesObject(p) ? permutationCycles(out) : out;
}

/**
 * Product of permutations, applied from left to right (Wolfram `PermutationProduct`):
 * `permutationProduct(p, q)` maps `i` to `q[p[i]]`. No argument gives the identity.
 *
 * @param perms - Permutation arrays or {@link CyclesObject}s; shorter arrays are padded with
 *   fixed points
 * @returns An array when every argument is an array, else a {@link CyclesObject}
 * @throws TypeError If an argument has the wrong type
 * @throws RangeError If an argument is not a permutation
 * @example
 * ```typescript
 * permutationProduct(cycles([[0, 1]]), cycles([[1, 2]])).cycles; // [[0, 2, 1]]
 * ```
 */
export function permutationProduct(
  ...perms: readonly [readonly number[], ...(readonly number[])[]]
): number[];
export function permutationProduct(...perms: readonly CyclesObject[]): CyclesObject;
export function permutationProduct(...perms: readonly PermutationInput[]): number[] | CyclesObject;
export function permutationProduct(...perms: readonly PermutationInput[]): number[] | CyclesObject {
  let acc: number[] = [];
  let allArrays = perms.length > 0;
  for (const perm of perms) {
    if (isCyclesObject(perm)) allArrays = false;
    const arr = toPermutationArray(
      assertPermutation(perm, 'permutationProduct'),
      'permutationProduct'
    );
    acc = multiplyPermArrays(acc, arr);
  }
  return allArrays ? acc : permutationCycles(acc);
}

/** Replace the points of a nested array. */
function replacePoints(expr: unknown, image: readonly number[]): PointExpression {
  if (Array.isArray(expr)) return expr.map((part: unknown) => replacePoints(part, image));
  if (typeof expr !== 'number') {
    throw new TypeError(
      'permutationReplace: expr must be a point, a nested array of points, or a CyclesObject'
    );
  }
  if (!Number.isSafeInteger(expr) || expr < 0) {
    throw new RangeError(`permutationReplace: point ${expr} is not a non-negative integer`);
  }
  return image[expr] ?? expr;
}

/**
 * Replace each point in `expr` by its image under `perm` (Wolfram `PermutationReplace`).
 *
 * - A number or a nested array of points is replaced point by point.
 * - A {@link CyclesObject} is relabelled, which gives the conjugate `perm^-1 * expr * perm`.
 *
 * Do not mix it up with `permuteList`, which moves the elements of a list to new positions.
 *
 * @param expr - Point, nested array of points, or {@link CyclesObject}
 * @param perm - Permutation array or {@link CyclesObject}; points beyond its range stay fixed
 * @returns `expr` with its points replaced, in the same shape
 * @throws TypeError If an argument has the wrong type
 * @throws RangeError If a point is not a non-negative integer, or `perm` is no permutation
 * @example
 * ```typescript
 * permutationReplace([0, [1, 5]], [1, 2, 0]); // [1, [2, 5]]
 * ```
 */
export function permutationReplace(expr: number, perm: PermutationInput): number;
export function permutationReplace(expr: readonly number[], perm: PermutationInput): number[];
export function permutationReplace(expr: CyclesObject, perm: PermutationInput): CyclesObject;
export function permutationReplace(expr: PointExpression, perm: PermutationInput): PointExpression;
export function permutationReplace(
  expr: PointExpression | CyclesObject,
  perm: PermutationInput
): PointExpression | CyclesObject {
  const image = toPermutationArray(
    assertPermutation(perm, 'permutationReplace'),
    'permutationReplace'
  );
  if (isCyclesObject(expr)) {
    return cycles(expr.cycles.map((cycle) => cycle.map((point) => image[point] ?? point)));
  }
  return replacePoints(expr, image);
}

/**
 * Permutation group that a list of permutations generates (Wolfram `PermutationGroup`).
 *
 * @param generators - Permutation arrays or {@link CyclesObject}s; identities are dropped
 * @param degree - Number of points, `0` to `degree - 1`; default is the longest array or the
 *   largest moved point plus one
 * @returns A {@link PermutationGroup}; its order is computed on demand by `groupOrder`
 * @throws TypeError If `generators` is not an array of permutations
 * @throws RangeError If a generator is not a permutation, or moves a point `>= degree`
 * @example
 * ```typescript
 * groupOrder(permutationGroup([cycles([[0, 1]]), cycles([[1, 2, 3]])])); // 24n
 * ```
 */
export function permutationGroup(
  generators: readonly PermutationInput[],
  degree?: number
): PermutationGroup {
  if (!Array.isArray(generators)) {
    throw new TypeError('permutationGroup: generators must be an array of permutations');
  }
  let natural = 0;
  const gens: CyclesObject[] = [];
  for (const g of generators as readonly unknown[]) {
    const p = assertPermutation(g, 'permutationGroup');
    const c = permutationCycles(p);
    natural = Math.max(natural, isCyclesObject(p) ? cyclesDegree(c) : p.length);
    if (c.cycles.length > 0) gens.push(c);
  }
  if (degree === undefined) return { type: 'PermutationGroup', degree: natural, generators: gens };
  const n = assertCount(degree, 'permutationGroup', 'degree');
  if (gens.some((g) => cyclesDegree(g) > n)) {
    throw new RangeError(`permutationGroup: a generator moves a point beyond degree ${n}`);
  }
  return { type: 'PermutationGroup', degree: n, generators: gens };
}

/**
 * Symmetric group `S_n` of all permutations of `{0, ..., n - 1}` (Wolfram `SymmetricGroup`).
 *
 * @param n - Positive integer degree
 * @returns The {@link PermutationGroup} of exact order `n!`
 * @throws TypeError If `n` is not a number
 * @throws RangeError If `n` is not a positive safe integer
 */
export function symmetricGroup(n: number): PermutationGroup {
  const k = assertCount(n, 'symmetricGroup', 'n');
  if (k === 0) throw new RangeError('symmetricGroup: n must be an integer >= 1');
  const generators: CyclesObject[] = [];
  if (k >= 2) generators.push(cycles([[0, 1]]));
  if (k >= 3) generators.push(cycles([Array.from({ length: k }, (_, i) => i)]));
  return {
    type: 'PermutationGroup',
    degree: k,
    generators,
    name: `SymmetricGroup(${k})`,
    knownOrder: factorialBigInt('symmetricGroup', BigInt(k)),
  };
}

/**
 * Canonical representative of the right coset `H * g = {h * g : h in H}`
 * (Wolfram `RightCosetRepresentative`).
 *
 * The representative is the element of the coset whose list form is lexicographically
 * smallest, so two permutations lie in the same right coset of `H` exactly when their
 * representatives are equal. It is found by one pass down a stabilizer chain, not by listing
 * the coset.
 *
 * @param group - Subgroup `H`: a {@link PermutationGroup} or an array of generators
 * @param perm - Permutation `g`
 * @returns Representative as a canonical {@link CyclesObject}
 * @throws TypeError If an argument has the wrong type
 * @throws RangeError If `perm` is not a permutation, or `group` has no explicit generators
 */
export function rightCosetRepresentative(group: GroupInput, perm: PermutationInput): CyclesObject {
  const p = assertPermutation(perm, 'rightCosetRepresentative');
  const h = isPermutationGroup(group) ? group : permutationGroup(group);
  let current = toPermutationArray(p, 'rightCosetRepresentative', h.degree);
  // The chain must follow the points 0, 1, 2, ... until the stabilizer is trivial.
  let depth = Math.min(h.degree, 8);
  let chain = groupStabilizerChain(h, prefix(depth));
  while (chain.length > depth) {
    depth = Math.min(h.degree, 2 * depth);
    chain = groupStabilizerChain(h, prefix(depth));
  }
  for (const level of chain) {
    let best = level.basePoint;
    for (const point of level.orbit) {
      if ((current[point] as number) < (current[best] as number)) best = point;
    }
    if (best === level.basePoint) continue;
    const u = toPermutationArray(
      level.transversal[best] as CyclesObject,
      'rightCosetRepresentative',
      current.length
    );
    current = multiplyPermArrays(u, current);
  }
  return permutationCycles(current);
}

/** The points `0, 1, ..., n - 1`. */
function prefix(n: number): number[] {
  return Array.from({ length: n }, (_, i) => i);
}
