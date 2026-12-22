/**
 * Finite permutation groups, named permutation-group constructors, and
 * deterministic Schreier-Sims base-and-strong-generating-set (BSGS) algorithms (#1663).
 *
 * Conventions:
 * - Points are 0-based integers `{0, 1, ..., degree - 1}`.
 * - Permutations act on the right (`i -> p[i]`) with left-to-right composition
 *   `(p * q)[i] = q[p[i]]`, matching SymPy `sympy.combinatorics` and Wolfram Language.
 * - Group orders and canonical element positions are exact `bigint`s.
 * - Generator words use 1-based signed integers (`+k` = `generators[k - 1]`,
 *   `-k` = inverse of `generators[k - 1]`), matching Wolfram `GroupElementFromWord` /
 *   `GroupElementToWord`.
 *
 * @packageDocumentation
 */

import { factorialBigInt } from './integers.js';
import {
  cycles,
  cyclesDegree,
  invertPermArray,
  isCyclesObject,
  multiplyPermArrays,
  permutationCycles,
  toPermutationArray,
  type CyclesObject,
  type PermutationInput,
} from './permutations.js';

/** Maximum number of group elements materialized by {@link groupElements}. */
const MAX_ENUMERATED_ELEMENTS = 100_000;

/** Maximum group order allowed for {@link groupMultiplicationTable} (`512^2 = 262,144` cells). */
const MAX_CAYLEY_TABLE_ORDER = 512;

/** Maximum BFS states expanded by {@link groupElementToWord} before using BSGS factorization. */
const MAX_WORD_BFS_STATES = 25_000;

/**
 * Finite permutation group acting on `{0, 1, ..., degree - 1}`.
 */
export interface PermutationGroup {
  /** Discriminant tag identifying a permutation group object. */
  readonly type: 'PermutationGroup';
  /** Number of points acted on by the group (`>= 0`). */
  readonly degree: number;
  /** Generating permutations in canonical disjoint-cycle form. */
  readonly generators: readonly CyclesObject[];
  /** Optional descriptive name (e.g. `'AlternatingGroup(5)'`, `'DihedralGroup(4)'`). */
  readonly name?: string;
  /** Optional known exact group order (used for large named and sporadic groups). */
  readonly knownOrder?: bigint;
}

/** Input accepted by group query functions: a {@link PermutationGroup} or generator list. */
export type GroupInput = PermutationGroup | readonly PermutationInput[];

/**
 * One level of a Schreier-Sims stabilizer chain returned by {@link groupStabilizerChain}.
 */
export interface StabilizerChainLevel {
  /** Base point stabilized at the next level in the chain. */
  readonly basePoint: number;
  /** Orbit of `basePoint` under the current stabilizer subgroup `G^(i)`, sorted ascending. */
  readonly orbit: readonly number[];
  /** Transversal representatives mapping `basePoint -> pt` for each `pt` in `orbit`. */
  readonly transversal: Readonly<Record<number, CyclesObject>>;
  /** Strong generators of the current stabilizer subgroup `G^(i)`. */
  readonly generators: readonly CyclesObject[];
  /** Exact order of the current stabilizer subgroup `G^(i)`. */
  readonly order: bigint;
}

/** Internal representation of a single BSGS stabilizer level. */
interface BsgsLevel {
  basePoint: number;
  generators: number[][];
  genKeys: Set<string>;
  orbit: number[];
  transversal: Map<number, number[]>;
}

/** Internal complete BSGS structure. */
interface Bsgs {
  degree: number;
  levels: BsgsLevel[];
  order: bigint;
}

/** Check whether a value is a {@link PermutationGroup}. */
export function isPermutationGroup(value: unknown): value is PermutationGroup {
  if (typeof value !== 'object' || value === null) return false;
  const o = value as { type?: unknown; degree?: unknown; generators?: unknown };
  return (
    o.type === 'PermutationGroup' &&
    typeof o.degree === 'number' &&
    Number.isSafeInteger(o.degree) &&
    o.degree >= 0 &&
    Array.isArray(o.generators)
  );
}

/** Create the identity permutation array of length `degree`. */
function identityArray(degree: number): number[] {
  return Array.from({ length: degree }, (_, i) => i);
}

/** Return `true` iff `p` is the identity permutation. */
function isIdentityArray(p: readonly number[]): boolean {
  for (let i = 0; i < p.length; i++) {
    if (p[i] !== i) return false;
  }
  return true;
}

/** Canonical string key for a permutation array. */
function permKey(p: readonly number[]): string {
  return p.join(',');
}

/** Return the smallest index moved by `p`, or `-1` if `p` is the identity. */
function firstMovedPoint(p: readonly number[]): number {
  for (let i = 0; i < p.length; i++) {
    if (p[i] !== i) return i;
  }
  return -1;
}

/** Normalize a {@link GroupInput} into a validated {@link PermutationGroup}. */
function normalizeGroupInput(input: GroupInput, fnName: string): PermutationGroup {
  if (isPermutationGroup(input)) {
    const gens = input.generators.map((g) => permutationCycles(g));
    let deg = input.degree;
    for (const g of gens) {
      const d = cyclesDegree(g);
      if (d > deg) deg = d;
    }
    return {
      type: 'PermutationGroup',
      degree: deg,
      generators: gens,
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.knownOrder !== undefined ? { knownOrder: input.knownOrder } : {}),
    };
  }
  if (Array.isArray(input)) {
    let deg = 0;
    const gens: CyclesObject[] = [];
    for (let i = 0; i < input.length; i++) {
      const raw = input[i];
      const arr = toPermutationArray(raw, fnName);
      if (arr.length > deg) deg = arr.length;
      const cyc = permutationCycles(arr);
      if (cyc.cycles.length > 0) gens.push(cyc);
    }
    return { type: 'PermutationGroup', degree: deg, generators: gens };
  }
  throw new TypeError(`${fnName}: group must be a PermutationGroup or array of permutations`);
}

/** Ensure a group has explicit permutation generators (not a symbolic-only sporadic group). */
function assertMaterializedGroup(group: PermutationGroup, fnName: string): void {
  if (group.knownOrder !== undefined && group.knownOrder > 1n && group.generators.length === 0) {
    throw new RangeError(
      `${fnName}: group '${group.name ?? 'unnamed'}' (order ${group.knownOrder}) is represented symbolically without explicit permutation generators`
    );
  }
}

/** Validate a positive safe integer `n >= minVal`. */
function assertIntAtLeast(n: unknown, minVal: number, fnName: string, paramName: string): number {
  if (typeof n !== 'number' || !Number.isSafeInteger(n) || n < minVal) {
    throw new RangeError(`${fnName}: ${paramName} must be an integer >= ${minVal}`);
  }
  return n;
}

/** Compute the orbit and Schreier transversal of `basePoint` under `generators`. */
function rebuildLevelOrbit(level: BsgsLevel, degree: number): void {
  const id = identityArray(degree);
  const transversal = new Map<number, number[]>();
  transversal.set(level.basePoint, id);
  const queue: number[] = [level.basePoint];

  // Include inverses of generators so BFS always finds the full undirected orbit
  const steps: number[][] = [];
  for (const g of level.generators) {
    steps.push(g);
    const inv = invertPermArray(g);
    if (permKey(inv) !== permKey(g)) steps.push(inv);
  }

  let head = 0;
  while (head < queue.length) {
    const pt = queue[head++] as number;
    const u = transversal.get(pt) as number[];
    for (let si = 0; si < steps.length; si++) {
      const s = steps[si] as number[];
      const nextPt = s[pt] as number;
      if (!transversal.has(nextPt)) {
        transversal.set(nextPt, multiplyPermArrays(u, s));
        queue.push(nextPt);
      }
    }
  }

  // Canonical orbit order: basePoint first (index 0 => identity), then remaining points ascending
  const rest = [...transversal.keys()].filter((p) => p !== level.basePoint).sort((a, b) => a - b);
  level.orbit = [level.basePoint, ...rest];
  level.transversal = transversal;
}

/** Sift permutation `perm` through `levels` starting at `startLevel`. */
function siftThroughLevels(
  perm: readonly number[],
  levels: readonly BsgsLevel[],
  startLevel = 0
): { residue: number[]; dropLevel: number; images: number[] } {
  let g = perm.slice();
  const images: number[] = [];
  for (let i = startLevel; i < levels.length; i++) {
    const lvl = levels[i] as BsgsLevel;
    const img = g[lvl.basePoint] as number;
    const u = lvl.transversal.get(img);
    if (u === undefined) {
      return { residue: g, dropLevel: i, images };
    }
    images.push(img);
    g = multiplyPermArrays(g, invertPermArray(u));
  }
  return { residue: g, dropLevel: levels.length, images };
}

/** Add generator `g` to `level` if not already present and return whether it was added. */
function addGenToLevel(level: BsgsLevel, g: number[]): boolean {
  if (isIdentityArray(g)) return false;
  const k = permKey(g);
  if (level.genKeys.has(k)) return false;
  level.genKeys.add(k);
  level.generators.push(g);
  return true;
}

/**
 * Deterministic Schreier-Sims algorithm computing a complete BSGS for `group`,
 * optionally forcing the base to begin with `basePrefix`.
 */
function computeBsgs(group: PermutationGroup, basePrefix: readonly number[] = []): Bsgs {
  const degree = group.degree;
  const genArrays: number[][] = [];
  const seenInit = new Set<string>();
  for (const cyc of group.generators) {
    const arr = toPermutationArray(cyc, 'computeBsgs', degree);
    if (isIdentityArray(arr)) continue;
    const k = permKey(arr);
    if (!seenInit.has(k)) {
      seenInit.add(k);
      genArrays.push(arr);
    }
  }

  const levels: BsgsLevel[] = [];
  const usedBase = new Set<number>();

  const appendLevel = (basePoint: number): BsgsLevel => {
    const lvl: BsgsLevel = {
      basePoint,
      generators: [],
      genKeys: new Set<string>(),
      orbit: [basePoint],
      transversal: new Map([[basePoint, identityArray(degree)]]),
    };
    levels.push(lvl);
    usedBase.add(basePoint);
    return lvl;
  };

  for (const pt of basePrefix) {
    if (!usedBase.has(pt)) {
      appendLevel(pt);
    }
  }

  // Place each initial generator at every level up to the first base point it moves
  for (const g of genArrays) {
    let placed = false;
    for (let i = 0; i < levels.length; i++) {
      const lvl = levels[i] as BsgsLevel;
      addGenToLevel(lvl, g);
      if (g[lvl.basePoint] !== lvl.basePoint) {
        placed = true;
        break;
      }
    }
    if (!placed) {
      const moved = firstMovedPoint(g);
      if (moved !== -1) {
        const lvl = appendLevel(moved);
        addGenToLevel(lvl, g);
      }
    }
  }

  for (let i = 0; i < levels.length; i++) {
    rebuildLevelOrbit(levels[i] as BsgsLevel, degree);
  }

  // Schreier-Sims closure from deepest level upward
  let i = levels.length - 1;
  while (i >= 0) {
    const lvl = levels[i] as BsgsLevel;
    let restarted = false;

    outer: for (let oi = 0; oi < lvl.orbit.length; oi++) {
      const pt = lvl.orbit[oi] as number;
      const u = lvl.transversal.get(pt) as number[];
      for (let gi = 0; gi < lvl.generators.length; gi++) {
        const s = lvl.generators[gi] as number[];
        const img = s[pt] as number;
        const v = lvl.transversal.get(img) as number[];
        const schreierGen = multiplyPermArrays(multiplyPermArrays(u, s), invertPermArray(v));
        if (isIdentityArray(schreierGen)) continue;

        const { residue, dropLevel } = siftThroughLevels(schreierGen, levels, i + 1);
        if (!isIdentityArray(residue)) {
          let targetLevel = dropLevel;
          if (targetLevel === levels.length) {
            const moved = firstMovedPoint(residue);
            appendLevel(moved);
            targetLevel = levels.length - 1;
          }
          for (let j = i + 1; j <= targetLevel; j++) {
            const target = levels[j] as BsgsLevel;
            if (addGenToLevel(target, residue)) {
              rebuildLevelOrbit(target, degree);
            }
          }
          i = targetLevel;
          restarted = true;
          break outer;
        }
      }
    }

    if (!restarted) {
      i--;
    }
  }

  let order = 1n;
  for (let li = 0; li < levels.length; li++) {
    order *= BigInt((levels[li] as BsgsLevel).orbit.length);
  }

  return { degree, levels, order };
}

/** Enumerate all elements of a BSGS in exact mixed-radix canonical order (identity at index 0). */
function enumerateBsgsArrays(bsgs: Bsgs): number[][] {
  if (bsgs.order > BigInt(MAX_ENUMERATED_ELEMENTS)) {
    throw new RangeError(
      `groupElements: group order (${bsgs.order}) exceeds enumeration limit of ${MAX_ENUMERATED_ELEMENTS}`
    );
  }
  const k = bsgs.levels.length;
  const id = identityArray(bsgs.degree);
  if (k === 0) return [id];

  const out: number[][] = [];
  function rec(levelIdx: number, acc: number[]): void {
    if (levelIdx < 0) {
      out.push(acc);
      return;
    }
    const lvl = bsgs.levels[levelIdx] as BsgsLevel;
    for (let oi = 0; oi < lvl.orbit.length; oi++) {
      const pt = lvl.orbit[oi] as number;
      const u = lvl.transversal.get(pt) as number[];
      rec(levelIdx - 1, multiplyPermArrays(acc, u));
    }
  }
  // Factor order: g = u_{k-1} * ... * u_1 * u_0; level k-1 varies slowest, level 0 fastest
  rec(k - 1, id);
  return out;
}

/** Compact a list of permutation arrays into a non-redundant generating set via incremental BSGS. */
function compactGenerators(perms: readonly number[][], degree: number): CyclesObject[] {
  const gens: CyclesObject[] = [];
  let currentGroup: PermutationGroup = { type: 'PermutationGroup', degree, generators: [] };
  let bsgs = computeBsgs(currentGroup);

  for (let i = 0; i < perms.length; i++) {
    const p = perms[i] as number[];
    if (isIdentityArray(p)) continue;
    const { residue } = siftThroughLevels(p, bsgs.levels, 0);
    if (!isIdentityArray(residue)) {
      gens.push(permutationCycles(p));
      currentGroup = { type: 'PermutationGroup', degree, generators: gens };
      bsgs = computeBsgs(currentGroup);
    }
  }
  return gens;
}

// =============================================================================
// Named Group Constructors (Rows 30, 32, 52, 55)
// =============================================================================

/**
 * Construct the cyclic permutation group `C_n` of order `n` acting on `{0, ..., n - 1}`
 * (Wolfram `CyclicGroup`).
 *
 * @param n - Positive integer order (`n >= 1`)
 * @returns {@link PermutationGroup} of order `n` and degree `n`
 * @throws {RangeError} If `n` is not a positive safe integer
 */
export function cyclicGroup(n: number): PermutationGroup {
  const k = assertIntAtLeast(n, 1, 'cyclicGroup', 'n');
  const gens: CyclesObject[] = k === 1 ? [] : [cycles([Array.from({ length: k }, (_, i) => i)])];
  return {
    type: 'PermutationGroup',
    degree: k,
    generators: gens,
    name: `CyclicGroup(${k})`,
    knownOrder: BigInt(k),
  };
}

/**
 * Construct the dihedral permutation group `D_n` of order `2n` (symmetries of a regular
 * `n`-gon, Wolfram `DihedralGroup` and SymPy `DihedralGroup`).
 *
 * @param n - Positive integer (`n >= 1`); group order is `2n`
 * @returns {@link PermutationGroup} of order `2n`
 * @throws {RangeError} If `n` is not a positive safe integer
 */
export function dihedralGroup(n: number): PermutationGroup {
  const k = assertIntAtLeast(n, 1, 'dihedralGroup', 'n');
  if (k === 1) {
    return {
      type: 'PermutationGroup',
      degree: 2,
      generators: [cycles([[0, 1]])],
      name: 'DihedralGroup(1)',
      knownOrder: 2n,
    };
  }
  if (k === 2) {
    return {
      type: 'PermutationGroup',
      degree: 4,
      generators: [
        cycles([
          [0, 1],
          [2, 3],
        ]),
        cycles([
          [0, 2],
          [1, 3],
        ]),
      ],
      name: 'DihedralGroup(2)',
      knownOrder: 4n,
    };
  }
  const rot = Array.from({ length: k }, (_, i) => i);
  const reflCycles: number[][] = [];
  for (let i = 0; i < Math.floor(k / 2); i++) {
    reflCycles.push([i, k - 1 - i]);
  }
  return {
    type: 'PermutationGroup',
    degree: k,
    generators: [cycles([rot]), cycles(reflCycles)],
    name: `DihedralGroup(${k})`,
    knownOrder: BigInt(2 * k),
  };
}

/**
 * Construct the alternating group `A_n` of all even permutations on `{0, ..., n - 1}`
 * (Wolfram `AlternatingGroup`).
 *
 * Order is `1` for `n <= 2` and `n! / 2` (exact `bigint`) for `n >= 3`.
 *
 * @param n - Positive integer degree (`n >= 1`)
 * @returns {@link PermutationGroup} representing `A_n`
 * @throws {RangeError} If `n` is not a positive safe integer
 */
export function alternatingGroup(n: number): PermutationGroup {
  const k = assertIntAtLeast(n, 1, 'alternatingGroup', 'n');
  if (k <= 2) {
    return {
      type: 'PermutationGroup',
      degree: k,
      generators: [],
      name: `AlternatingGroup(${k})`,
      knownOrder: 1n,
    };
  }
  if (k === 3) {
    return {
      type: 'PermutationGroup',
      degree: 3,
      generators: [cycles([[0, 1, 2]])],
      name: 'AlternatingGroup(3)',
      knownOrder: 3n,
    };
  }
  const secondCycle =
    k % 2 === 1
      ? Array.from({ length: k }, (_, i) => i)
      : Array.from({ length: k - 1 }, (_, i) => i + 1);
  return {
    type: 'PermutationGroup',
    degree: k,
    generators: [cycles([[0, 1, 2]]), cycles([secondCycle])],
    name: `AlternatingGroup(${k})`,
    knownOrder: factorialBigInt('alternatingGroup', BigInt(k)) / 2n,
  };
}

/**
 * Construct the direct product of cyclic groups `C_{n1} x C_{n2} x ... x C_{nk}`
 * (Wolfram `AbelianGroup`).
 *
 * @param orders - Non-empty array of positive integer cyclic factor orders
 * @returns {@link PermutationGroup} of exact order `n1 * n2 * ... * nk`
 * @throws {TypeError} If `orders` is not an array
 * @throws {RangeError} If `orders` is empty or any entry is not a positive safe integer
 */
export function abelianGroup(orders: readonly number[]): PermutationGroup {
  if (!Array.isArray(orders)) {
    throw new TypeError('abelianGroup: orders must be an array of positive integers');
  }
  if (orders.length === 0) {
    throw new RangeError('abelianGroup: orders must be non-empty');
  }
  const gens: CyclesObject[] = [];
  let offset = 0;
  let order = 1n;
  for (let i = 0; i < orders.length; i++) {
    const m = assertIntAtLeast(orders[i], 1, 'abelianGroup', `orders[${i}]`);
    order *= BigInt(m);
    if (m > 1) {
      const cyc = Array.from({ length: m }, (_, j) => offset + j);
      gens.push(cycles([cyc]));
      offset += m;
    }
  }
  return {
    type: 'PermutationGroup',
    degree: Math.max(1, offset),
    generators: gens,
    name: `AbelianGroup([${orders.join(',')}])`,
    knownOrder: order,
  };
}

// =============================================================================
// Group Operations & Schreier-Sims Queries (Rows 68-81)
// =============================================================================

/**
 * Return the generating permutations of `group` as canonical {@link CyclesObject}s
 * (Wolfram `GroupGenerators`).
 *
 * @param group - {@link PermutationGroup} or generator array
 * @returns Defensive array of canonical generator cycles
 * @throws {TypeError} If `group` is invalid
 */
export function groupGenerators(group: GroupInput): CyclesObject[] {
  const g = normalizeGroupInput(group, 'groupGenerators');
  return g.generators.map((c) => cycles(c.cycles));
}

/**
 * Return the exact order `|G|` of a finite permutation group as a `bigint`
 * (Wolfram `GroupOrder`).
 *
 * Uses exact known orders for named / sporadic groups and deterministic Schreier-Sims
 * for arbitrary permutation groups.
 *
 * @param group - {@link PermutationGroup} or generator array
 * @returns Exact group order (`bigint >= 1n`)
 * @throws {TypeError} If `group` is invalid
 */
export function groupOrder(group: GroupInput): bigint {
  const g = normalizeGroupInput(group, 'groupOrder');
  if (g.knownOrder !== undefined) return g.knownOrder;
  return computeBsgs(g).order;
}

/**
 * Enumerate all elements of a finite permutation group in canonical BSGS order
 * with the identity permutation at index `0` (Wolfram `GroupElements`).
 *
 * @param group - {@link PermutationGroup} or generator array
 * @returns Array of all group elements as canonical {@link CyclesObject}s
 * @throws {TypeError} If `group` is invalid
 * @throws {RangeError} If the group order exceeds `100,000` or the group is symbolic-only
 */
export function groupElements(group: GroupInput): CyclesObject[] {
  const g = normalizeGroupInput(group, 'groupElements');
  assertMaterializedGroup(g, 'groupElements');
  if (g.knownOrder !== undefined && g.knownOrder > BigInt(MAX_ENUMERATED_ELEMENTS)) {
    throw new RangeError(
      `groupElements: group order (${g.knownOrder}) exceeds enumeration limit of ${MAX_ENUMERATED_ELEMENTS}`
    );
  }
  const bsgs = computeBsgs(g);
  return enumerateBsgsArrays(bsgs).map((arr) => permutationCycles(arr));
}

/**
 * Test whether a permutation belongs to `group` via BSGS sifting (Wolfram `GroupElementQ`).
 *
 * @param group - {@link PermutationGroup} or generator array
 * @param perm - Candidate 0-based permutation array or {@link CyclesObject}
 * @returns `true` if `perm` is in `group`, `false` otherwise
 * @throws {TypeError} If `group` or `perm` has an invalid type
 * @throws {RangeError} If `group` is symbolic-only or `perm` is malformed
 */
export function groupElementQ(group: GroupInput, perm: PermutationInput): boolean {
  const g = normalizeGroupInput(group, 'groupElementQ');
  assertMaterializedGroup(g, 'groupElementQ');
  const cyc = isCyclesObject(perm) ? cycles(perm.cycles) : permutationCycles(perm);
  if (cyclesDegree(cyc) > g.degree) return false;
  const arr = toPermutationArray(cyc, 'groupElementQ', g.degree);
  if (isIdentityArray(arr)) return true;
  const bsgs = computeBsgs(g);
  const { residue } = siftThroughLevels(arr, bsgs.levels, 0);
  return isIdentityArray(residue);
}

/**
 * Return the 0-based canonical index (`bigint`) of `perm` in {@link groupElements}
 * without enumerating the full group (Wolfram `GroupElementPosition`, 0-based).
 *
 * Satisfies `groupElements(G)[Number(groupElementPosition(G, p))]` equal to `permutationCycles(p)`.
 *
 * @param group - {@link PermutationGroup} or generator array
 * @param perm - Element of `group`
 * @returns Exact 0-based position (`bigint`) in `[0n, groupOrder(group) - 1n]`
 * @throws {RangeError} If `perm` is not an element of `group` or `group` is symbolic-only
 * @throws {TypeError} If `group` or `perm` has an invalid type
 */
export function groupElementPosition(group: GroupInput, perm: PermutationInput): bigint {
  const g = normalizeGroupInput(group, 'groupElementPosition');
  assertMaterializedGroup(g, 'groupElementPosition');
  const cyc = isCyclesObject(perm) ? cycles(perm.cycles) : permutationCycles(perm);
  if (cyclesDegree(cyc) > g.degree) {
    throw new RangeError('groupElementPosition: permutation is not an element of the group');
  }
  const arr = toPermutationArray(cyc, 'groupElementPosition', g.degree);
  const bsgs = computeBsgs(g);
  const { residue, images } = siftThroughLevels(arr, bsgs.levels, 0);
  if (!isIdentityArray(residue)) {
    throw new RangeError('groupElementPosition: permutation is not an element of the group');
  }

  // Mixed-radix rank matching enumerateBsgsArrays (level k-1 slowest, level 0 fastest)
  let rank = 0n;
  for (let i = bsgs.levels.length - 1; i >= 0; i--) {
    const lvl = bsgs.levels[i] as BsgsLevel;
    const img = images[i] as number;
    const idx = lvl.orbit.indexOf(img);
    rank = rank * BigInt(lvl.orbit.length) + BigInt(idx);
  }
  return rank;
}

/**
 * Construct the group element corresponding to a signed 1-based generator word
 * (Wolfram `GroupElementFromWord`).
 *
 * Positive entry `k` multiplies by `generators[k - 1]`; negative entry `-k` multiplies
 * by the inverse of `generators[k - 1]`. The empty word `[]` yields the identity.
 *
 * @param group - {@link PermutationGroup} or generator array
 * @param word - Array of non-zero signed 1-based generator indices in `[-m..-1, 1..m]`
 * @returns Resulting group element as a canonical {@link CyclesObject}
 * @throws {TypeError} If `group` is invalid or `word` is not an array
 * @throws {RangeError} If any index in `word` is `0`, non-integer, or out of bounds
 */
export function groupElementFromWord(group: GroupInput, word: readonly number[]): CyclesObject {
  const g = normalizeGroupInput(group, 'groupElementFromWord');
  assertMaterializedGroup(g, 'groupElementFromWord');
  if (!Array.isArray(word)) {
    throw new TypeError('groupElementFromWord: word must be an array of non-zero integers');
  }
  const m = g.generators.length;
  const deg = g.degree;
  const genArrs = g.generators.map((c) => toPermutationArray(c, 'groupElementFromWord', deg));
  const invArrs = genArrs.map((a) => invertPermArray(a));

  let acc = identityArray(deg);
  for (let i = 0; i < word.length; i++) {
    const step = word[i];
    if (typeof step !== 'number' || !Number.isSafeInteger(step) || step === 0) {
      throw new RangeError(
        `groupElementFromWord: word[${i}] must be a non-zero safe integer (got ${String(step)})`
      );
    }
    const idx = Math.abs(step) - 1;
    if (idx >= m) {
      throw new RangeError(
        `groupElementFromWord: generator index ${step} out of range for ${m} generator(s)`
      );
    }
    const factor = step > 0 ? (genArrs[idx] as number[]) : (invArrs[idx] as number[]);
    acc = multiplyPermArrays(acc, factor);
  }
  return permutationCycles(acc);
}

/**
 * Express an element `perm` of `group` as a signed 1-based generator word `w`
 * satisfying `groupElementFromWord(group, w) == perm` (Wolfram `GroupElementToWord`).
 *
 * Uses bidirectional BFS to find a minimum-length word for moderate groups, with
 * Schreier-Sims word factorization fallback for larger groups.
 *
 * @param group - {@link PermutationGroup} or generator array
 * @param perm - Element of `group`
 * @returns Signed 1-based generator word `number[]`
 * @throws {RangeError} If `perm` is not in `group` or `group` is symbolic-only
 * @throws {TypeError} If `group` or `perm` has an invalid type
 */
export function groupElementToWord(group: GroupInput, perm: PermutationInput): number[] {
  const g = normalizeGroupInput(group, 'groupElementToWord');
  assertMaterializedGroup(g, 'groupElementToWord');
  const cyc = isCyclesObject(perm) ? cycles(perm.cycles) : permutationCycles(perm);
  if (cyclesDegree(cyc) > g.degree) {
    throw new RangeError('groupElementToWord: permutation is not an element of the group');
  }
  const target = toPermutationArray(cyc, 'groupElementToWord', g.degree);
  if (isIdentityArray(target)) return [];

  const bsgs = computeBsgs(g);
  const { residue } = siftThroughLevels(target, bsgs.levels, 0);
  if (!isIdentityArray(residue)) {
    throw new RangeError('groupElementToWord: permutation is not an element of the group');
  }

  const deg = g.degree;
  const genArrs = g.generators.map((c) => toPermutationArray(c, 'groupElementToWord', deg));
  const invArrs = genArrs.map((a) => invertPermArray(a));
  const moves: Array<{ sym: number; arr: number[] }> = [];
  for (let i = 0; i < genArrs.length; i++) {
    moves.push({ sym: i + 1, arr: genArrs[i] as number[] });
    if (permKey(invArrs[i] as number[]) !== permKey(genArrs[i] as number[])) {
      moves.push({ sym: -(i + 1), arr: invArrs[i] as number[] });
    }
  }

  // Bidirectional BFS for shortest generator word
  const id = identityArray(deg);
  const idKey = permKey(id);
  const targetKey = permKey(target);

  const fwd = new Map<string, number[]>([[idKey, []]]);
  const bwd = new Map<string, number[]>([[targetKey, []]]);
  let fwdFrontier: Array<{ key: string; arr: number[] }> = [{ key: idKey, arr: id }];
  let bwdFrontier: Array<{ key: string; arr: number[] }> = [{ key: targetKey, arr: target }];

  const invertWord = (w: readonly number[]): number[] => {
    const out = new Array<number>(w.length);
    for (let i = 0; i < w.length; i++) out[i] = -(w[w.length - 1 - i] as number);
    return out;
  };

  while (
    fwdFrontier.length > 0 &&
    bwdFrontier.length > 0 &&
    fwd.size + bwd.size < MAX_WORD_BFS_STATES
  ) {
    if (fwdFrontier.length <= bwdFrontier.length) {
      const next: Array<{ key: string; arr: number[] }> = [];
      for (const cur of fwdFrontier) {
        const w = fwd.get(cur.key) as number[];
        for (const mv of moves) {
          const prod = multiplyPermArrays(cur.arr, mv.arr);
          const k = permKey(prod);
          if (fwd.has(k)) continue;
          const nw = [...w, mv.sym];
          const bw = bwd.get(k);
          if (bw !== undefined) {
            return [...nw, ...invertWord(bw)];
          }
          fwd.set(k, nw);
          next.push({ key: k, arr: prod });
        }
      }
      fwdFrontier = next;
    } else {
      const next: Array<{ key: string; arr: number[] }> = [];
      for (const cur of bwdFrontier) {
        const w = bwd.get(cur.key) as number[];
        for (const mv of moves) {
          // Backwards step: target * w_bwd = cur => cur * mv = target * (w_bwd + mv)
          const prod = multiplyPermArrays(cur.arr, mv.arr);
          const k = permKey(prod);
          if (bwd.has(k)) continue;
          const nw = [...w, mv.sym];
          const fw = fwd.get(k);
          if (fw !== undefined) {
            return [...fw, ...invertWord(nw)];
          }
          bwd.set(k, nw);
          next.push({ key: k, arr: prod });
        }
      }
      bwdFrontier = next;
    }
  }

  // Fallback for large groups: Schreier-Sims word tracking in original generators
  return factorWordViaBsgs(g, target);
}

/** Express `target` as a word in `group.generators` by tracking words through Schreier-Sims. */
function factorWordViaBsgs(group: PermutationGroup, target: number[]): number[] {
  const deg = group.degree;
  const invertWord = (w: readonly number[]): number[] => {
    const out = new Array<number>(w.length);
    for (let i = 0; i < w.length; i++) out[i] = -(w[w.length - 1 - i] as number);
    return out;
  };
  const reduceWord = (w: readonly number[]): number[] => {
    const st: number[] = [];
    for (let i = 0; i < w.length; i++) {
      const s = w[i] as number;
      if (st.length > 0 && st[st.length - 1] === -s) {
        st.pop();
      } else {
        st.push(s);
      }
    }
    return st;
  };

  interface WordLevel {
    basePoint: number;
    gens: Array<{ arr: number[]; word: number[] }>;
    genKeys: Set<string>;
    orbit: number[];
    trans: Map<number, { arr: number[]; word: number[] }>;
  }

  const levels: WordLevel[] = [];
  const rebuildWordOrbit = (lvl: WordLevel): void => {
    const trans = new Map<number, { arr: number[]; word: number[] }>();
    trans.set(lvl.basePoint, { arr: identityArray(deg), word: [] });
    const queue: number[] = [lvl.basePoint];
    const steps: Array<{ arr: number[]; word: number[] }> = [];
    for (const g of lvl.gens) {
      steps.push(g);
      const inv = invertPermArray(g.arr);
      if (permKey(inv) !== permKey(g.arr)) {
        steps.push({ arr: inv, word: invertWord(g.word) });
      }
    }
    let head = 0;
    while (head < queue.length) {
      const pt = queue[head++] as number;
      const u = trans.get(pt) as { arr: number[]; word: number[] };
      for (const s of steps) {
        const nxt = s.arr[pt] as number;
        if (!trans.has(nxt)) {
          trans.set(nxt, {
            arr: multiplyPermArrays(u.arr, s.arr),
            word: reduceWord([...u.word, ...s.word]),
          });
          queue.push(nxt);
        }
      }
    }
    lvl.orbit = queue;
    lvl.trans = trans;
  };

  const siftWithWord = (
    arr: number[],
    word: number[],
    start: number
  ): { residue: number[]; resWord: number[]; dropLevel: number; transWords: number[][] } => {
    let cur = arr;
    let curW = word;
    const transWords: number[][] = [];
    for (let i = start; i < levels.length; i++) {
      const lvl = levels[i] as WordLevel;
      const img = cur[lvl.basePoint] as number;
      const u = lvl.trans.get(img);
      if (!u) return { residue: cur, resWord: curW, dropLevel: i, transWords };
      transWords.push(u.word);
      cur = multiplyPermArrays(cur, invertPermArray(u.arr));
      curW = reduceWord([...curW, ...invertWord(u.word)]);
    }
    return { residue: cur, resWord: curW, dropLevel: levels.length, transWords };
  };

  // Seed initial generators with single-letter words [1], [2], ...
  for (let i = 0; i < group.generators.length; i++) {
    const arr = toPermutationArray(group.generators[i] as CyclesObject, 'groupElementToWord', deg);
    if (isIdentityArray(arr)) continue;
    const w = [i + 1];
    let placed = false;
    for (const lvl of levels) {
      const k = permKey(arr);
      if (!lvl.genKeys.has(k)) {
        lvl.genKeys.add(k);
        lvl.gens.push({ arr, word: w });
      }
      if (arr[lvl.basePoint] !== lvl.basePoint) {
        placed = true;
        break;
      }
    }
    if (!placed) {
      const bp = firstMovedPoint(arr);
      const lvl: WordLevel = {
        basePoint: bp,
        gens: [{ arr, word: w }],
        genKeys: new Set([permKey(arr)]),
        orbit: [bp],
        trans: new Map(),
      };
      levels.push(lvl);
    }
  }
  for (const lvl of levels) rebuildWordOrbit(lvl);

  let i = levels.length - 1;
  while (i >= 0) {
    const lvl = levels[i] as WordLevel;
    let restarted = false;
    outer: for (let oi = 0; oi < lvl.orbit.length; oi++) {
      const pt = lvl.orbit[oi] as number;
      const u = lvl.trans.get(pt) as { arr: number[]; word: number[] };
      for (let gi = 0; gi < lvl.gens.length; gi++) {
        const s = lvl.gens[gi] as { arr: number[]; word: number[] };
        const img = s.arr[pt] as number;
        const v = lvl.trans.get(img) as { arr: number[]; word: number[] };
        const hArr = multiplyPermArrays(multiplyPermArrays(u.arr, s.arr), invertPermArray(v.arr));
        if (isIdentityArray(hArr)) continue;
        const hWord = reduceWord([...u.word, ...s.word, ...invertWord(v.word)]);
        const { residue, resWord, dropLevel } = siftWithWord(hArr, hWord, i + 1);
        if (!isIdentityArray(residue)) {
          let targetLevel = dropLevel;
          if (targetLevel === levels.length) {
            const bp = firstMovedPoint(residue);
            levels.push({
              basePoint: bp,
              gens: [],
              genKeys: new Set(),
              orbit: [bp],
              trans: new Map(),
            });
            targetLevel = levels.length - 1;
          }
          const rk = permKey(residue);
          for (let j = i + 1; j <= targetLevel; j++) {
            const tgt = levels[j] as WordLevel;
            if (!tgt.genKeys.has(rk)) {
              tgt.genKeys.add(rk);
              tgt.gens.push({ arr: residue, word: resWord });
              rebuildWordOrbit(tgt);
            }
          }
          i = targetLevel;
          restarted = true;
          break outer;
        }
      }
    }
    if (!restarted) i--;
  }

  // Sift target: target = u_{k-1} * ... * u_1 * u_0
  const { residue, transWords } = siftWithWord(target, [], 0);
  if (!isIdentityArray(residue)) {
    throw new RangeError('groupElementToWord: permutation is not an element of the group');
  }
  const finalWord: number[] = [];
  for (let li = transWords.length - 1; li >= 0; li--) {
    for (const sym of transWords[li] as number[]) finalWord.push(sym);
  }
  return reduceWord(finalWord);
}

/**
 * Compute the disjoint orbits of `group` acting on `points` (default `{0, ..., degree - 1}`)
 * (Wolfram `GroupOrbits`).
 *
 * Each orbit is sorted ascending, and orbits are sorted by their smallest element.
 *
 * @param group - {@link PermutationGroup} or generator array
 * @param points - Optional array of 0-based points to partition into orbits
 * @returns Partition of `points` into sorted orbits
 * @throws {TypeError} If `group` is invalid or `points` is not an array
 * @throws {RangeError} If any point is negative / non-integer or `group` is symbolic-only
 */
export function groupOrbits(group: GroupInput, points?: readonly number[]): number[][] {
  const g = normalizeGroupInput(group, 'groupOrbits');
  assertMaterializedGroup(g, 'groupOrbits');
  let deg = g.degree;
  let domain: number[];
  if (points !== undefined) {
    if (!Array.isArray(points)) {
      throw new TypeError('groupOrbits: points must be an array of non-negative integers');
    }
    const seenPts = new Set<number>();
    domain = [];
    for (let i = 0; i < points.length; i++) {
      const p = assertIntAtLeast(points[i], 0, 'groupOrbits', `points[${i}]`);
      if (p + 1 > deg) deg = p + 1;
      if (!seenPts.has(p)) {
        seenPts.add(p);
        domain.push(p);
      }
    }
  } else {
    domain = Array.from({ length: deg }, (_, i) => i);
  }

  const genArrs = g.generators.map((c) => toPermutationArray(c, 'groupOrbits', deg));
  const steps: number[][] = [];
  for (const a of genArrs) {
    steps.push(a);
    steps.push(invertPermArray(a));
  }

  const visited = new Set<number>();
  const orbits: number[][] = [];
  for (const start of domain) {
    if (visited.has(start)) continue;
    const orb: number[] = [];
    const queue: number[] = [start];
    visited.add(start);
    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++] as number;
      orb.push(cur);
      for (const s of steps) {
        const nxt = s[cur] as number;
        if (!visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }
    orb.sort((a, b) => a - b);
    orbits.push(orb);
  }

  orbits.sort((a, b) => (a[0] as number) - (b[0] as number));
  return orbits;
}

/**
 * Return a base for the permutation action of `group` (a sequence of points whose
 * pointwise stabilizer in `group` is trivial, Wolfram `GroupActionBase`).
 *
 * @param group - {@link PermutationGroup} or generator array
 * @returns Array of 0-based base points
 * @throws {TypeError} If `group` is invalid
 * @throws {RangeError} If `group` is symbolic-only
 */
export function groupActionBase(group: GroupInput): number[] {
  const g = normalizeGroupInput(group, 'groupActionBase');
  assertMaterializedGroup(g, 'groupActionBase');
  const bsgs = computeBsgs(g);
  return bsgs.levels.map((lvl) => lvl.basePoint);
}

/**
 * Compute the pointwise stabilizer subgroup `G_p` (or `G_{p1, ..., pr}`) fixing the
 * given point or points (Wolfram `GroupStabilizer`).
 *
 * @param group - {@link PermutationGroup} or generator array
 * @param points - Single 0-based point or array of points to fix pointwise
 * @returns {@link PermutationGroup} representing the pointwise stabilizer
 * @throws {TypeError} If `group` or `points` has an invalid type
 * @throws {RangeError} If any point is negative / non-integer or `group` is symbolic-only
 */
export function groupStabilizer(
  group: GroupInput,
  points: number | readonly number[]
): PermutationGroup {
  const g = normalizeGroupInput(group, 'groupStabilizer');
  assertMaterializedGroup(g, 'groupStabilizer');

  const pts: number[] = [];
  if (typeof points === 'number') {
    pts.push(assertIntAtLeast(points, 0, 'groupStabilizer', 'points'));
  } else if (Array.isArray(points)) {
    const seen = new Set<number>();
    for (let i = 0; i < points.length; i++) {
      const p = assertIntAtLeast(points[i], 0, 'groupStabilizer', `points[${i}]`);
      if (!seen.has(p)) {
        seen.add(p);
        pts.push(p);
      }
    }
  } else {
    throw new TypeError('groupStabilizer: points must be a non-negative integer or array');
  }

  const inRangePts = pts.filter((p) => p < g.degree);
  if (inRangePts.length === 0) {
    return {
      type: 'PermutationGroup',
      degree: g.degree,
      generators: g.generators.map((c) => cycles(c.cycles)),
    };
  }

  const bsgs = computeBsgs(g, inRangePts);
  const startIdx = inRangePts.length;
  const stabGens: number[][] = [];
  for (let i = startIdx; i < bsgs.levels.length; i++) {
    for (const s of (bsgs.levels[i] as BsgsLevel).generators) {
      stabGens.push(s);
    }
  }
  let stabOrder = 1n;
  for (let i = startIdx; i < bsgs.levels.length; i++) {
    stabOrder *= BigInt((bsgs.levels[i] as BsgsLevel).orbit.length);
  }
  const compact = compactGenerators(stabGens, g.degree);
  return {
    type: 'PermutationGroup',
    degree: g.degree,
    generators: compact,
    knownOrder: stabOrder,
  };
}

/**
 * Compute the setwise stabilizer subgroup `G_{S} = {g in G : S^g = S}` preserving
 * `subset` as a set (Wolfram `GroupSetwiseStabilizer`).
 *
 * Uses a base-prefixed BSGS backtrack search: every element of the pointwise stabilizer
 * of `S` automatically stabilizes `S` setwise, so backtracking only branches over the
 * `|S|` base points of `S`.
 *
 * @param group - {@link PermutationGroup} or generator array
 * @param subset - Array of 0-based points forming the set `S`
 * @returns {@link PermutationGroup} representing the setwise stabilizer `G_{S}`
 * @throws {TypeError} If `group` or `subset` has an invalid type
 * @throws {RangeError} If any entry is negative / non-integer or `group` is symbolic-only
 */
export function groupSetwiseStabilizer(
  group: GroupInput,
  subset: readonly number[]
): PermutationGroup {
  const g = normalizeGroupInput(group, 'groupSetwiseStabilizer');
  assertMaterializedGroup(g, 'groupSetwiseStabilizer');
  if (!Array.isArray(subset)) {
    throw new TypeError('groupSetwiseStabilizer: subset must be an array of non-negative integers');
  }
  const sSet = new Set<number>();
  for (let i = 0; i < subset.length; i++) {
    sSet.add(assertIntAtLeast(subset[i], 0, 'groupSetwiseStabilizer', `subset[${i}]`));
  }
  const sArr = [...sSet].filter((p) => p < g.degree).sort((a, b) => a - b);
  if (sArr.length === 0 || sArr.length === g.degree) {
    return {
      type: 'PermutationGroup',
      degree: g.degree,
      generators: g.generators.map((c) => cycles(c.cycles)),
    };
  }
  if (sArr.length === 1) {
    return groupStabilizer(g, sArr[0] as number);
  }

  const bsgs = computeBsgs(g, sArr);
  const m = sArr.length;

  // All generators of pointwise stabilizer G^(m) stabilize S setwise
  const foundGens: number[][] = [];
  for (let i = m; i < bsgs.levels.length; i++) {
    for (const gen of (bsgs.levels[i] as BsgsLevel).generators) {
      foundGens.push(gen);
    }
  }

  // Incremental subgroup BSGS to avoid adding redundant generators
  let subGroup: PermutationGroup = {
    type: 'PermutationGroup',
    degree: g.degree,
    generators: compactGenerators(foundGens, g.degree),
  };
  let subBsgs = computeBsgs(subGroup, sArr);

  // Backtrack over coset representatives u_0, ..., u_{m-1} (g = u_{m-1} * ... * u_0)
  // Note: for any h = u_{m-1} * ... * u_0, image of beta_j under h is beta_j^{u_j * ... * u_0}!
  // Build from level 0 upward so partial = u_{j-1} * ... * u_0 is already applied:
  // Wait: if g = u_{m-1} * ... * u_0:
  //   beta_0^g = beta_0^{u_0} (since u_1..u_{m-1} fix beta_0)
  //   beta_1^g = (beta_1^{u_1})^{u_0}
  //   beta_j^g = (beta_j^{u_j})^{u_{j-1} * ... * u_0} = partial[u_j[beta_j]]!
  // Because u_j maps beta_j -> gamma_j in Delta_j, beta_j^g = partial[gamma_j]!!
  // That means at level j we ONLY need partial[gamma_j] in S!!
  const usedTarget = new Set<number>();

  function search(levelIdx: number, partial: number[]): void {
    if (levelIdx === m) {
      if (!isIdentityArray(partial)) {
        const { residue } = siftThroughLevels(partial, subBsgs.levels, 0);
        if (!isIdentityArray(residue)) {
          const nextGens = [...subGroup.generators, permutationCycles(partial)];
          subGroup = { type: 'PermutationGroup', degree: g.degree, generators: nextGens };
          subBsgs = computeBsgs(subGroup, sArr);
        }
      }
      return;
    }

    const lvl = bsgs.levels[levelIdx] as BsgsLevel;
    for (let oi = 0; oi < lvl.orbit.length; oi++) {
      const gamma = lvl.orbit[oi] as number;
      const imageOfBeta = partial[gamma] as number;
      if (!sSet.has(imageOfBeta) || usedTarget.has(imageOfBeta)) continue;

      const u = lvl.transversal.get(gamma) as number[];
      // Next partial is u * partial (so level j+1 applies u_j then u_{j-1}...u_0)
      const nextPartial = multiplyPermArrays(u, partial);
      usedTarget.add(imageOfBeta);
      search(levelIdx + 1, nextPartial);
      usedTarget.delete(imageOfBeta);
    }
  }

  search(0, identityArray(g.degree));

  return {
    type: 'PermutationGroup',
    degree: g.degree,
    generators: subGroup.generators,
    knownOrder: subBsgs.order,
  };
}

/**
 * Compute the Schreier-Sims stabilizer chain of `group` (Wolfram `GroupStabilizerChain`).
 *
 * Returns an array of levels `G^(0) >= G^(1) >= ... >= G^(k-1)` with base point, basic
 * orbit, Schreier transversal, strong generators, and exact subgroup order at each level.
 *
 * @param group - {@link PermutationGroup} or generator array
 * @param base - Optional preferred base prefix
 * @returns Array of {@link StabilizerChainLevel} objects
 * @throws {TypeError} If `group` is invalid or `base` is not an array
 * @throws {RangeError} If `base` contains invalid points or `group` is symbolic-only
 */
export function groupStabilizerChain(
  group: GroupInput,
  base?: readonly number[]
): StabilizerChainLevel[] {
  const g = normalizeGroupInput(group, 'groupStabilizerChain');
  assertMaterializedGroup(g, 'groupStabilizerChain');
  let prefix: number[] = [];
  if (base !== undefined) {
    if (!Array.isArray(base)) {
      throw new TypeError('groupStabilizerChain: base must be an array of non-negative integers');
    }
    prefix = base.map((p, idx) => assertIntAtLeast(p, 0, 'groupStabilizerChain', `base[${idx}]`));
    for (const p of prefix) {
      if (p >= g.degree) {
        throw new RangeError(
          `groupStabilizerChain: base point ${p} exceeds group degree ${g.degree}`
        );
      }
    }
  }

  const bsgs = computeBsgs(g, prefix);
  const k = bsgs.levels.length;
  const suffixOrders = new Array<bigint>(k + 1).fill(1n);
  for (let i = k - 1; i >= 0; i--) {
    suffixOrders[i] =
      (suffixOrders[i + 1] as bigint) * BigInt((bsgs.levels[i] as BsgsLevel).orbit.length);
  }

  return bsgs.levels.map((lvl, idx) => {
    const transRecord: Record<number, CyclesObject> = {};
    for (const pt of lvl.orbit) {
      transRecord[pt] = permutationCycles(lvl.transversal.get(pt) as number[]);
    }
    return {
      basePoint: lvl.basePoint,
      orbit: [...lvl.orbit].sort((a, b) => a - b),
      transversal: transRecord,
      generators: lvl.generators.map((a) => permutationCycles(a)),
      order: suffixOrders[idx] as bigint,
    };
  });
}

/** Compute the cycle length of every point `0..deg-1` in permutation `p`. */
function pointCycleLengths(p: readonly number[]): Int32Array {
  const n = p.length;
  const lens = new Int32Array(n);
  for (let i = 0; i < n; i++) {
    if (lens[i] !== 0) continue;
    const cyc: number[] = [];
    let cur = i;
    while (lens[cur] === 0) {
      lens[cur] = -1;
      cyc.push(cur);
      cur = p[cur] as number;
    }
    for (const pt of cyc) lens[pt] = cyc.length;
  }
  return lens;
}

/** Check whether two equal-length permutation arrays commute (`a * b == b * a`). */
function commutes(a: readonly number[], b: readonly number[]): boolean {
  for (let i = 0; i < a.length; i++) {
    if (b[a[i] as number] !== a[b[i] as number]) return false;
  }
  return true;
}

/** Compute `C_G(x)` for a single element `x` via BSGS backtrack with cycle-length pruning. */
function centralizerOfSingleElement(group: PermutationGroup, xArr: number[]): PermutationGroup {
  const deg = Math.max(group.degree, xArr.length);
  const paddedX = toPermutationArray(xArr, 'groupCentralizer', deg);
  const paddedG: PermutationGroup = {
    type: 'PermutationGroup',
    degree: deg,
    generators: group.generators,
  };
  const bsgs = computeBsgs(paddedG);
  if (bsgs.order <= BigInt(MAX_ENUMERATED_ELEMENTS) && bsgs.order <= 20_000n) {
    const elems = enumerateBsgsArrays(bsgs);
    const comm = elems.filter((e) => commutes(e, paddedX));
    const gens = compactGenerators(comm, deg);
    return {
      type: 'PermutationGroup',
      degree: deg,
      generators: gens,
      knownOrder: BigInt(comm.length),
    };
  }

  // Backtrack over BSGS with cycle-structure forcing: (p^x)^g = (p^g)^x
  const cycLen = pointCycleLengths(paddedX);
  let subGroup: PermutationGroup = { type: 'PermutationGroup', degree: deg, generators: [] };
  let subBsgs = computeBsgs(subGroup);

  const k = bsgs.levels.length;
  const fixedMap = new Int32Array(deg).fill(-1);

  function search(levelIdx: number, partial: number[]): void {
    if (levelIdx === k) {
      if (commutes(partial, paddedX) && !isIdentityArray(partial)) {
        const { residue } = siftThroughLevels(partial, subBsgs.levels, 0);
        if (!isIdentityArray(residue)) {
          subGroup = {
            type: 'PermutationGroup',
            degree: deg,
            generators: [...subGroup.generators, permutationCycles(partial)],
          };
          subBsgs = computeBsgs(subGroup);
        }
      }
      return;
    }

    const lvl = bsgs.levels[levelIdx] as BsgsLevel;
    const beta = lvl.basePoint;
    const expectedBetaLen = cycLen[beta] as number;

    for (let oi = 0; oi < lvl.orbit.length; oi++) {
      const gamma = lvl.orbit[oi] as number;
      const img = partial[gamma] as number;

      // Necessary condition: img must have same cycle length in x as beta
      if (cycLen[img] !== expectedBetaLen) continue;
      // Check consistency with already-forced mappings
      if (fixedMap[beta] !== -1 && fixedMap[beta] !== img) continue;

      // Propagate forced images around the x-cycle of beta
      const newlyAssigned: number[] = [];
      let consistent = true;
      let p = beta;
      let q = img;
      for (let step = 0; step < expectedBetaLen; step++) {
        if (fixedMap[p] !== -1) {
          if (fixedMap[p] !== q) {
            consistent = false;
            break;
          }
        } else {
          fixedMap[p] = q;
          newlyAssigned.push(p);
        }
        p = paddedX[p] as number;
        q = paddedX[q] as number;
      }

      if (consistent) {
        const u = lvl.transversal.get(gamma) as number[];
        search(levelIdx + 1, multiplyPermArrays(u, partial));
      }

      for (const pt of newlyAssigned) fixedMap[pt] = -1;
    }
  }

  search(0, identityArray(deg));
  return {
    type: 'PermutationGroup',
    degree: deg,
    generators: subGroup.generators,
    knownOrder: subBsgs.order,
  };
}

/**
 * Compute the centralizer `C_G(x)` of a permutation `x` in `group`, or the centralizer
 * `C_G(H)` of a subgroup `H` in `group` (Wolfram `GroupCentralizer`).
 *
 * @param group - Ambient {@link PermutationGroup} or generator array
 * @param target - Single {@link PermutationInput} or subgroup {@link PermutationGroup}
 * @returns {@link PermutationGroup} of all elements of `group` commuting with `target`
 * @throws {TypeError} If `group` or `target` has an invalid type
 * @throws {RangeError} If `group` is symbolic-only or a permutation is malformed
 */
export function groupCentralizer(
  group: GroupInput,
  target: PermutationInput | PermutationGroup
): PermutationGroup {
  const g = normalizeGroupInput(group, 'groupCentralizer');
  assertMaterializedGroup(g, 'groupCentralizer');

  if (isPermutationGroup(target)) {
    assertMaterializedGroup(target, 'groupCentralizer');
    let cur = g;
    const deg = Math.max(g.degree, target.degree);
    for (const hGen of target.generators) {
      const hArr = toPermutationArray(hGen, 'groupCentralizer', deg);
      cur = centralizerOfSingleElement(cur, hArr);
    }
    return cur;
  }

  const xArr = toPermutationArray(target, 'groupCentralizer', g.degree);
  return centralizerOfSingleElement(g, xArr);
}

/**
 * Compute the Cayley multiplication table of `group` (Wolfram `GroupMultiplicationTable`).
 *
 * Returns an `n x n` 0-based index matrix `M` where `M[i][j] = k` means
 * `elements[i] * elements[j] === elements[k]` in the canonical ordering of {@link groupElements}
 * (with identity at index `0`).
 *
 * @param group - {@link PermutationGroup} or generator array
 * @returns `n x n` Cayley table matrix of 0-based element indices
 * @throws {TypeError} If `group` is invalid
 * @throws {RangeError} If group order exceeds `512` or `group` is symbolic-only
 */
export function groupMultiplicationTable(group: GroupInput): number[][] {
  const g = normalizeGroupInput(group, 'groupMultiplicationTable');
  assertMaterializedGroup(g, 'groupMultiplicationTable');
  if (g.knownOrder !== undefined && g.knownOrder > BigInt(MAX_CAYLEY_TABLE_ORDER)) {
    throw new RangeError(
      `groupMultiplicationTable: group order (${g.knownOrder}) exceeds Cayley table limit of ${MAX_CAYLEY_TABLE_ORDER}`
    );
  }
  const bsgs = computeBsgs(g);
  if (bsgs.order > BigInt(MAX_CAYLEY_TABLE_ORDER)) {
    throw new RangeError(
      `groupMultiplicationTable: group order (${bsgs.order}) exceeds Cayley table limit of ${MAX_CAYLEY_TABLE_ORDER}`
    );
  }
  const elems = enumerateBsgsArrays(bsgs);
  const n = elems.length;
  const indexMap = new Map<string, number>();
  for (let i = 0; i < n; i++) {
    indexMap.set(permKey(elems[i] as number[]), i);
  }

  const table: number[][] = new Array(n);
  for (let i = 0; i < n; i++) {
    const row = new Array<number>(n);
    const ei = elems[i] as number[];
    for (let j = 0; j < n; j++) {
      const prod = multiplyPermArrays(ei, elems[j] as number[]);
      row[j] = indexMap.get(permKey(prod)) as number;
    }
    table[i] = row;
  }
  return table;
}
