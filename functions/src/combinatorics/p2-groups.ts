/**
 * Permutation groups, symmetric group, canonical right-coset representatives via
 * Schreier-Sims BSGS, and the 13 sporadic/Tits simple groups for `#1664` (`FN-COMB-1-p2`):
 *
 * - `PermutationGroup` (`permutationGroup`)
 * - `SymmetricGroup` (`symmetricGroup`)
 * - `RightCosetRepresentative` (`rightCosetRepresentative`)
 * - Mathieu groups: `MathieuGroupM11`, `MathieuGroupM12`, `MathieuGroupM22`,
 *   `MathieuGroupM23`, `MathieuGroupM24` (with SymPy-verified faithful 2-generator
 *   permutation representations on degrees 11, 12, 22, 23, 24!)
 * - Remaining sporadic & Tits simple groups: `LyonsGroupLy`, `McLaughlinGroupMcL`,
 *   `MonsterGroupM`, `ONanGroupON`, `RudvalisGroupRu`, `SuzukiGroupSuz`,
 *   `ThompsonGroupTh`, `TitsGroupT`
 *
 * All group objects share the exact structural discriminant `{ type: 'PermutationGroup',
 * degree, generators, name?, knownOrder? }` of `#1663` for full interoperability.
 *
 * @packageDocumentation
 */
import {
  p2ArrayToCycles,
  p2CanonicalizeCycles,
  p2CyclesMinDegree,
  p2InvertArray,
  p2IsCyclesObject,
  p2MultiplyArrays,
  p2NormalizeToArray,
  p2NormalizeToCycles,
  type CombP2CyclesObject,
  type CombP2PermutationInput,
} from './p2-permutations.js';

/** Finite permutation group object structurally compatible with `#1663` `PermutationGroup`. */
export interface CombP2PermutationGroupObject {
  /** Discriminant tag identifying a permutation group object. */
  readonly type: 'PermutationGroup';
  /** Number of points acted on by the group (`>= 0`). */
  readonly degree: number;
  /** Generating permutations in canonical disjoint-cycle form (0-based). */
  readonly generators: readonly CombP2CyclesObject[];
  /** Optional descriptive name (e.g. `'SymmetricGroup(5)'`, `'MathieuGroupM11'`). */
  readonly name?: string;
  /** Optional exact `bigint` order for named and sporadic groups. */
  readonly knownOrder?: bigint;
}

/** Options accepted by {@link permutationGroup}. */
export interface CombP2PermutationGroupOptions {
  /** Explicit point-set degree (`>= max generator degree`). */
  readonly degree?: number;
  /** Optional human-readable group name. */
  readonly name?: string;
  /** Optional pre-known exact `bigint` group order. */
  readonly knownOrder?: bigint;
}

/** Input accepted by group operations: a {@link CombP2PermutationGroupObject} or generator array. */
export type CombP2GroupInput = CombP2PermutationGroupObject | readonly CombP2PermutationInput[];

/** Structured descriptor for sporadic and Tits finite simple groups (compatible with `#1663` `SporadicGroupObject`). */
export interface CombP2SporadicGroupObject extends CombP2PermutationGroupObject {
  /** Group classification family (`'Sporadic'` or `'Tits'`). */
  readonly family: 'Sporadic' | 'Tits';
  /** Standard ATLAS short symbol (e.g. `'M11'`, `'M'`, `'Ly'`, `"2F4(2)'"`). */
  readonly atlasName: string;
  /** Full mathematical name of the simple group. */
  readonly fullName: string;
  /** Griess Happy Family generation, Pariah, or Tits classification. */
  readonly generation: '1st' | '2nd' | '3rd' | 'Pariah' | 'Tits';
  /** Mathematician(s) credited with predicting or discovering the group. */
  readonly discoverer: string;
  /** Year of discovery or announcement. */
  readonly year: number;
  /** Exact group order as a `bigint`. */
  readonly order: bigint;
  /** Exact prime factorization `[[prime, exponent], ...]` of `order`. */
  readonly orderFactorization: readonly (readonly [bigint, number])[];
  /** Minimal nontrivial ordinary character degree (ATLAS of Finite Groups). */
  readonly minimalBrauerDegree: number;
  /** Standard ATLAS 2-generator classes `[class(a), class(b), order(ab)]`. */
  readonly standardGeneratorClasses: readonly [string, string, number];
  /** Always `true` (every sporadic/Tits group is finite simple). */
  readonly isSimple: true;
  /** Always `false` (every sporadic/Tits group is non-abelian). */
  readonly isAbelian: false;
}

/** Internal level of a deterministic Schreier-Sims stabilizer chain. */
interface P2BsgsLevel {
  readonly basePoint: number;
  readonly generators: number[][];
  readonly genKeys: Set<string>;
  readonly orbit: number[];
  readonly transversal: Map<number, number[]>;
}

/** Type guard for {@link CombP2PermutationGroupObject}. */
export function p2IsPermutationGroupObject(value: unknown): value is CombP2PermutationGroupObject {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const rec = value as Record<string, unknown>;
  return (
    rec.type === 'PermutationGroup' &&
    typeof rec.degree === 'number' &&
    Number.isSafeInteger(rec.degree) &&
    rec.degree >= 0 &&
    Array.isArray(rec.generators)
  );
}

/** Return `true` iff `p` is the identity permutation array. */
function p2IsIdentity(p: readonly number[]): boolean {
  for (let i = 0; i < p.length; i++) {
    if (p[i] !== i) return false;
  }
  return true;
}

/** Create identity array of length `degree`. */
function p2Identity(degree: number): number[] {
  return Array.from({ length: degree }, (_, i) => i);
}

/** Serialize permutation array into a collision-free string key. */
function p2PermKey(p: readonly number[]): string {
  return p.join(',');
}

/** Compute orbit and transversal map (`point -> element mapping basePoint -> point`) by BFS. */
function p2BuildOrbitTransversal(
  basePoint: number,
  generators: readonly (readonly number[])[],
  degree: number
): { readonly orbit: number[]; readonly transversal: Map<number, number[]> } {
  const transversal = new Map<number, number[]>();
  const id = p2Identity(degree);
  transversal.set(basePoint, id);
  const queue: number[] = [basePoint];
  let head = 0;
  while (head < queue.length) {
    const pt = queue[head++];
    const u = transversal.get(pt);
    if (u === undefined) continue;
    for (let i = 0; i < generators.length; i++) {
      const gen = generators[i];
      const img = gen[pt];
      if (!transversal.has(img)) {
        transversal.set(img, p2MultiplyArrays(u, gen));
        queue.push(img);
      }
    }
  }
  const orbit = Array.from(transversal.keys()).sort((a, b) => a - b);
  return { orbit, transversal };
}

/**
 * Deterministic Schreier-Sims algorithm building a BSGS with fixed ordered base
 * `[0, 1, ..., degree - 1]`. Because the base is strictly ordered `0 < 1 < ... < d-1`,
 * greedy coset reduction directly produces the exact lexicographically minimal element
 * of any right coset `G * p` in `O(d^2)` time.
 */
function p2BuildOrderedBsgs(
  rawGenerators: readonly (readonly number[])[],
  degree: number
): { readonly levels: readonly P2BsgsLevel[]; readonly order: bigint } {
  if (degree === 0) {
    return { levels: [], order: 1n };
  }
  const levels: P2BsgsLevel[] = Array.from({ length: degree }, (_, pt) => ({
    basePoint: pt,
    generators: [],
    genKeys: new Set<string>(),
    orbit: [pt],
    transversal: new Map<number, number[]>([[pt, p2Identity(degree)]]),
  }));

  const rebuildLevelOrbit = (lvl: P2BsgsLevel): void => {
    const { orbit, transversal } = p2BuildOrbitTransversal(lvl.basePoint, lvl.generators, degree);
    lvl.orbit.length = 0;
    for (let i = 0; i < orbit.length; i++) lvl.orbit.push(orbit[i]);
    lvl.transversal.clear();
    for (const [k, v] of transversal.entries()) lvl.transversal.set(k, v);
  };

  /** Sift `perm` down the stabilizer chain starting at `startLevel`; return non-trivial residue + drop level. */
  const sift = (
    perm: number[],
    startLevel: number
  ): { readonly residue: number[]; readonly dropLevel: number } => {
    let cur = perm;
    for (let i = startLevel; i < degree; i++) {
      const lvl = levels[i];
      const img = cur[lvl.basePoint];
      const u = lvl.transversal.get(img);
      if (u === undefined) {
        return { residue: cur, dropLevel: i };
      }
      cur = p2MultiplyArrays(cur, p2InvertArray(u));
    }
    return { residue: cur, dropLevel: degree };
  };

  /** Insert a new strong generator at `levelIdx` and propagate downwards if needed. */
  const addGeneratorAt = (levelIdx: number, gen: number[]): boolean => {
    if (p2IsIdentity(gen)) return false;
    const lvl = levels[levelIdx];
    const key = p2PermKey(gen);
    if (lvl.genKeys.has(key)) return false;
    lvl.genKeys.add(key);
    lvl.generators.push(gen);
    rebuildLevelOrbit(lvl);
    return true;
  };

  // Seed top level (and any deeper stabilizing level directly).
  for (let i = 0; i < rawGenerators.length; i++) {
    const g = rawGenerators[i].slice();
    if (p2IsIdentity(g)) continue;
    let firstMoved = 0;
    while (firstMoved < degree && g[firstMoved] === firstMoved) firstMoved++;
    for (let lv = 0; lv <= firstMoved && lv < degree; lv++) {
      addGeneratorAt(lv, g);
    }
  }

  // Standard bottom-up Schreier-Sims closure over ordered base `0..degree-1`.
  let i = degree - 1;
  while (i >= 0) {
    const lvl = levels[i];
    let addedNew = false;
    // Snapshot orbit and generators since adding a generator rebuilds them.
    const orbitSnap = lvl.orbit.slice();
    const genSnap = lvl.generators.slice();
    for (let oi = 0; oi < orbitSnap.length && !addedNew; oi++) {
      const pt = orbitSnap[oi];
      const u = lvl.transversal.get(pt);
      if (u === undefined) continue;
      for (let gi = 0; gi < genSnap.length && !addedNew; gi++) {
        const s = genSnap[gi];
        const img = s[pt];
        const uImg = lvl.transversal.get(img);
        if (uImg === undefined) continue;
        // Schreier generator `u * s * (u_{s(pt)})^{-1}` fixes `basePoint` (and all earlier base points).
        const us = p2MultiplyArrays(u, s);
        const schreier = p2MultiplyArrays(us, p2InvertArray(uImg));
        if (p2IsIdentity(schreier)) continue;
        const { residue, dropLevel } = sift(schreier, i + 1);
        if (!p2IsIdentity(residue) && dropLevel < degree) {
          for (let lv = i + 1; lv <= dropLevel; lv++) {
            addGeneratorAt(lv, residue);
          }
          addedNew = true;
          i = dropLevel;
        }
      }
    }
    if (!addedNew) {
      i--;
    }
  }

  let order = 1n;
  for (let lv = 0; lv < degree; lv++) {
    order *= BigInt(levels[lv].orbit.length);
  }
  return { levels, order };
}

/**
 * Construct a finite permutation group from generating permutations, matching Wolfram
 * `PermutationGroup[{g1, g2, ...}]` and SymPy `PermutationGroup(...)`.
 *
 * Identity generators are omitted; all non-trivial generators are stored in canonical
 * 0-based disjoint-cycle form (`CombP2CyclesObject`).
 *
 * @param generators - Array of generating permutations (each a 0-based array or `Cycles` object).
 * @param options - Optional `{ degree?, name?, knownOrder? }`.
 * @returns A {@link CombP2PermutationGroupObject} representing the generated group.
 * @throws TypeError if `generators` is not an array or contains invalid permutation elements.
 * @throws RangeError if `options.degree` is smaller than the support of any generator.
 */
export function permutationGroup(
  generators: readonly CombP2PermutationInput[],
  options: CombP2PermutationGroupOptions = {}
): CombP2PermutationGroupObject {
  if (!Array.isArray(generators)) {
    throw new TypeError('permutationGroup: generators must be an array of permutations');
  }
  if (typeof options !== 'object' || options === null || Array.isArray(options)) {
    throw new TypeError('permutationGroup: options must be an object');
  }
  let maxDeg = 0;
  const canonicalGens: CombP2CyclesObject[] = [];
  const seenGenKeys = new Set<string>();

  for (let i = 0; i < generators.length; i++) {
    const raw = generators[i];
    const canon = p2NormalizeToCycles(raw, 'permutationGroup');
    const deg = p2IsCyclesObject(raw)
      ? p2CyclesMinDegree(canon)
      : Math.max(raw.length, p2CyclesMinDegree(canon));
    if (deg > maxDeg) maxDeg = deg;
    if (canon.cycles.length === 0) continue;
    const key = JSON.stringify(canon.cycles);
    if (!seenGenKeys.has(key)) {
      seenGenKeys.add(key);
      canonicalGens.push(canon);
    }
  }

  let degree = maxDeg;
  if (options.degree !== undefined) {
    if (typeof options.degree !== 'number') {
      throw new TypeError('permutationGroup: degree must be a number');
    }
    if (!Number.isSafeInteger(options.degree) || options.degree < maxDeg) {
      throw new RangeError(
        `permutationGroup: degree must be an integer >= ${maxDeg} (got ${options.degree})`
      );
    }
    degree = options.degree;
  }

  return {
    type: 'PermutationGroup',
    degree,
    generators: canonicalGens,
    ...(options.name !== undefined ? { name: options.name } : {}),
    ...(options.knownOrder !== undefined ? { knownOrder: options.knownOrder } : {}),
  };
}

/**
 * Construct the symmetric group `S_n` of all `n!` permutations on `{0, 1, ..., n - 1}`,
 * matching Wolfram `SymmetricGroup[n]` and SymPy `SymmetricGroup(n)`.
 *
 * Uses the standard 2-generator presentation `⟨(0, 1), (0, 1, ..., n - 1)⟩` for `n >= 3`,
 * `⟨(0, 1)⟩` for `n = 2`, and the trivial group for `n <= 1`, with exact `knownOrder = n!`.
 *
 * @param n - Non-negative integer degree (`0 <= n <= 10000`).
 * @returns A {@link CombP2PermutationGroupObject} representing `S_n`.
 * @throws TypeError if `n` is not a number.
 * @throws RangeError if `n` is not a non-negative integer within `[0, 10000]`.
 */
export function symmetricGroup(n: number): CombP2PermutationGroupObject {
  if (typeof n !== 'number') {
    throw new TypeError('symmetricGroup: n must be a number');
  }
  if (!Number.isSafeInteger(n) || n < 0 || n > 10_000) {
    throw new RangeError(`symmetricGroup: n must be an integer in [0, 10000] (got ${n})`);
  }
  let order = 1n;
  for (let k = 2; k <= n; k++) order *= BigInt(k);
  if (n <= 1) {
    return {
      type: 'PermutationGroup',
      degree: n,
      generators: [],
      name: `SymmetricGroup(${n})`,
      knownOrder: order,
    };
  }
  if (n === 2) {
    return {
      type: 'PermutationGroup',
      degree: 2,
      generators: [p2CanonicalizeCycles([[0, 1]])],
      name: 'SymmetricGroup(2)',
      knownOrder: order,
    };
  }
  const fullCycle = Array.from({ length: n }, (_, i) => i);
  return {
    type: 'PermutationGroup',
    degree: n,
    generators: [p2CanonicalizeCycles([[0, 1]]), p2CanonicalizeCycles([fullCycle])],
    name: `SymmetricGroup(${n})`,
    knownOrder: order,
  };
}

/**
 * Compute the canonical (lexicographically minimal) representative of the right coset
 * `G * perm = { g * perm | g ∈ G }`, matching Wolfram `RightCosetRepresentative[group, perm]`.
 *
 * Satisfies the fundamental coset invariants under left-to-right composition `(g * p)(i) = p(g(i))`:
 * - `r = rightCosetRepresentative(G, p)` lies in `G * p` (i.e., `r * p^{-1} ∈ G`).
 * - For every `g ∈ G`, `rightCosetRepresentative(G, g * p)` equals `rightCosetRepresentative(G, p)`.
 * - `p ∈ G` if and only if `rightCosetRepresentative(G, p)` is the identity permutation.
 * - `r` is strictly the lexicographically smallest permutation array `[r(0), r(1), ..., r(d-1)]` in `G * p`.
 *
 * Uses a deterministic Schreier-Sims BSGS with ordered base `[0, 1, ..., d - 1]`.
 *
 * @param group - A {@link CombP2PermutationGroupObject} or generator array.
 * @param perm - Target permutation in disjoint-cycle or array form.
 * @returns A {@link CombP2CyclesObject} when `perm` is a cycles object, or a `number[]` when `perm` is an array.
 * @throws TypeError if `group` or `perm` has an invalid type.
 * @throws RangeError if the group has no generators for an abstract huge sporadic group or exceeds degree guard (`degree > 48`).
 */
export function rightCosetRepresentative(
  group: CombP2GroupInput,
  perm: CombP2CyclesObject
): CombP2CyclesObject;
export function rightCosetRepresentative(
  group: CombP2GroupInput,
  perm: readonly number[]
): number[];
export function rightCosetRepresentative(
  group: CombP2GroupInput,
  perm: CombP2PermutationInput
): CombP2CyclesObject | number[];
export function rightCosetRepresentative(
  group: CombP2GroupInput,
  perm: CombP2PermutationInput
): CombP2CyclesObject | number[] {
  const grp = p2IsPermutationGroupObject(group)
    ? group
    : Array.isArray(group)
      ? permutationGroup(group)
      : (() => {
          throw new TypeError(
            'rightCosetRepresentative: group must be a PermutationGroup or array of generators'
          );
        })();

  if (grp.generators.length === 0 && grp.knownOrder !== undefined && grp.knownOrder > 1n) {
    throw new RangeError(
      `rightCosetRepresentative: group '${grp.name ?? 'Sporadic'}' has no explicit permutation generators`
    );
  }

  const returnCycles = p2IsCyclesObject(perm);
  const permArrRaw = p2NormalizeToArray(perm, 'rightCosetRepresentative');
  const degree = Math.max(grp.degree, permArrRaw.length);

  // Fast path for full symmetric group S_n acting on the entire domain:
  // every permutation on 0..grp.degree-1 is in S_n, so its canonical coset rep is the identity!
  if (grp.name === `SymmetricGroup(${grp.degree})` && degree === grp.degree) {
    return returnCycles ? { type: 'Cycles', cycles: [] } : p2Identity(permArrRaw.length);
  }

  if (degree > 48) {
    throw new RangeError(
      `rightCosetRepresentative: permutation degree (${degree}) exceeds BSGS guard (48)`
    );
  }

  const p = Array.from({ length: degree }, (_, i) => (i < permArrRaw.length ? permArrRaw[i] : i));
  if (grp.generators.length === 0 || p2IsIdentity(p)) {
    return returnCycles ? p2ArrayToCycles(p) : p.slice(0, permArrRaw.length);
  }

  const genArrays = grp.generators.map((g) =>
    p2NormalizeToArray(g, 'rightCosetRepresentative', degree)
  );
  const { levels } = p2BuildOrderedBsgs(genArrays, degree);

  // Greedy exact lexicographical minimization along base 0, 1, ..., degree - 1:
  // At step k, minimizing (g * cur)(k) = cur(g(k)) over g in G^(k) picks the unique
  // x in Orbit_{G^(k)}(k) minimizing cur[x], multiplies on the left by transversal u_k (k -> x),
  // and recurses in G^(k+1) = Stab_{G^(k)}(k).
  let cur = p;
  for (let k = 0; k < degree; k++) {
    const lvl = levels[k];
    let bestPt = k;
    let bestVal = cur[k];
    for (let oi = 0; oi < lvl.orbit.length; oi++) {
      const x = lvl.orbit[oi];
      const val = cur[x];
      if (val < bestVal) {
        bestVal = val;
        bestPt = x;
      }
    }
    if (bestPt !== k) {
      const u = lvl.transversal.get(bestPt);
      if (u !== undefined) {
        cur = p2MultiplyArrays(u, cur);
      }
    }
  }

  return returnCycles ? p2ArrayToCycles(cur) : cur.slice(0, permArrRaw.length);
}

// =============================================================================
// Sporadic and Tits Simple Groups (13 rows of #1664)
// =============================================================================

interface P2SporadicSpec {
  readonly name: string;
  readonly family: 'Sporadic' | 'Tits';
  readonly atlasName: string;
  readonly fullName: string;
  readonly generation: '1st' | '2nd' | '3rd' | 'Pariah' | 'Tits';
  readonly discoverer: string;
  readonly year: number;
  readonly degree: number;
  readonly generatorCycles: readonly (readonly (readonly number[])[])[];
  readonly order: bigint;
  readonly orderFactorization: readonly (readonly [bigint, number])[];
  readonly minimalBrauerDegree: number;
  readonly standardGeneratorClasses: readonly [string, string, number];
}

function p2MakeSporadic(spec: P2SporadicSpec): CombP2SporadicGroupObject {
  return {
    type: 'PermutationGroup',
    degree: spec.degree,
    generators: spec.generatorCycles.map((cycList) => p2CanonicalizeCycles(cycList)),
    name: spec.name,
    knownOrder: spec.order,
    family: spec.family,
    atlasName: spec.atlasName,
    fullName: spec.fullName,
    generation: spec.generation,
    discoverer: spec.discoverer,
    year: spec.year,
    order: spec.order,
    orderFactorization: spec.orderFactorization.map(([p, e]) => [p, e] as const),
    minimalBrauerDegree: spec.minimalBrauerDegree,
    standardGeneratorClasses: [
      spec.standardGeneratorClasses[0],
      spec.standardGeneratorClasses[1],
      spec.standardGeneratorClasses[2],
    ],
    isSimple: true,
    isAbelian: false,
  };
}

/**
 * Return the Mathieu sporadic simple group `M_11` (Wolfram `MathieuGroupM11`) with
 * faithful SymPy-verified 2-generator permutation representation on 11 points (`0..10`).
 *
 * Exact order: `7,920 = 2^4 * 3^2 * 5 * 11` (smallest sporadic simple group, sharply 4-transitive).
 *
 * @returns A {@link CombP2SporadicGroupObject} for `M_11`.
 */
export function mathieuGroupM11(): CombP2SporadicGroupObject {
  return p2MakeSporadic({
    name: 'MathieuGroupM11',
    family: 'Sporadic',
    atlasName: 'M11',
    fullName: 'Mathieu group M11',
    generation: '1st',
    discoverer: 'Émile Mathieu',
    year: 1861,
    degree: 11,
    generatorCycles: [
      [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]],
      [
        [2, 6, 10, 7],
        [3, 9, 4, 5],
      ],
    ],
    order: 7_920n,
    orderFactorization: [
      [2n, 4],
      [3n, 2],
      [5n, 1],
      [11n, 1],
    ],
    minimalBrauerDegree: 10,
    standardGeneratorClasses: ['2A', '4A', 11],
  });
}

/**
 * Return the Mathieu sporadic simple group `M_12` (Wolfram `MathieuGroupM12`) with
 * faithful SymPy-verified 2-generator permutation representation on 12 points (`0..11`).
 *
 * Exact order: `95,040 = 2^6 * 3^3 * 5 * 11` (sharply 5-transitive).
 *
 * @returns A {@link CombP2SporadicGroupObject} for `M_12`.
 */
export function mathieuGroupM12(): CombP2SporadicGroupObject {
  return p2MakeSporadic({
    name: 'MathieuGroupM12',
    family: 'Sporadic',
    atlasName: 'M12',
    fullName: 'Mathieu group M12',
    generation: '1st',
    discoverer: 'Émile Mathieu',
    year: 1861,
    degree: 12,
    generatorCycles: [
      [
        [0, 1, 9, 6, 7, 8],
        [2, 3, 10, 5, 11, 4],
      ],
      [
        [0, 9, 4, 7, 6, 3, 8, 10, 5, 1],
        [2, 11],
      ],
    ],
    order: 95_040n,
    orderFactorization: [
      [2n, 6],
      [3n, 3],
      [5n, 1],
      [11n, 1],
    ],
    minimalBrauerDegree: 11,
    standardGeneratorClasses: ['2B', '3B', 11],
  });
}

/**
 * Return the Mathieu sporadic simple group `M_22` (Wolfram `MathieuGroupM22`) with
 * faithful SymPy-verified 2-generator permutation representation on 22 points (`0..21`).
 *
 * Exact order: `443,520 = 2^7 * 3^2 * 5 * 7 * 11` (3-transitive).
 *
 * @returns A {@link CombP2SporadicGroupObject} for `M_22`.
 */
export function mathieuGroupM22(): CombP2SporadicGroupObject {
  return p2MakeSporadic({
    name: 'MathieuGroupM22',
    family: 'Sporadic',
    atlasName: 'M22',
    fullName: 'Mathieu group M22',
    generation: '1st',
    discoverer: 'Émile Mathieu',
    year: 1873,
    degree: 22,
    generatorCycles: [
      [
        [0, 20, 2, 21, 11],
        [3, 9, 4, 10, 5],
        [6, 7, 18, 8, 17],
        [12, 16, 13, 19, 15],
      ],
      [
        [0, 13, 11, 19],
        [1, 4, 7, 3, 10, 15, 17, 8],
        [2, 5, 21, 18, 14, 16, 20, 9],
        [6, 12],
      ],
    ],
    order: 443_520n,
    orderFactorization: [
      [2n, 7],
      [3n, 2],
      [5n, 1],
      [7n, 1],
      [11n, 1],
    ],
    minimalBrauerDegree: 21,
    standardGeneratorClasses: ['2A', '4A', 11],
  });
}

/**
 * Return the Mathieu sporadic simple group `M_23` (Wolfram `MathieuGroupM23`) with
 * faithful SymPy-verified 2-generator permutation representation on 23 points (`0..22`).
 *
 * Exact order: `10,200,960 = 2^7 * 3^2 * 5 * 7 * 11 * 23` (4-transitive).
 *
 * @returns A {@link CombP2SporadicGroupObject} for `M_23`.
 */
export function mathieuGroupM23(): CombP2SporadicGroupObject {
  return p2MakeSporadic({
    name: 'MathieuGroupM23',
    family: 'Sporadic',
    atlasName: 'M23',
    fullName: 'Mathieu group M23',
    generation: '1st',
    discoverer: 'Émile Mathieu',
    year: 1873,
    degree: 23,
    generatorCycles: [
      [[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22]],
      [
        [2, 16, 9, 6, 8],
        [3, 12, 13, 18, 4],
        [7, 17, 10, 11, 22],
        [14, 19, 21, 20, 15],
      ],
    ],
    order: 10_200_960n,
    orderFactorization: [
      [2n, 7],
      [3n, 2],
      [5n, 1],
      [7n, 1],
      [11n, 1],
      [23n, 1],
    ],
    minimalBrauerDegree: 22,
    standardGeneratorClasses: ['2A', '4A', 23],
  });
}

/**
 * Return the Mathieu sporadic simple group `M_24` (Wolfram `MathieuGroupM24`) with
 * faithful SymPy-verified 2-generator permutation representation on 24 points (`0..23`).
 *
 * Exact order: `244,823,040 = 2^10 * 3^3 * 5 * 7 * 11 * 23` (5-transitive, automorphism group of the extended binary Golay code).
 *
 * @returns A {@link CombP2SporadicGroupObject} for `M_24`.
 */
export function mathieuGroupM24(): CombP2SporadicGroupObject {
  return p2MakeSporadic({
    name: 'MathieuGroupM24',
    family: 'Sporadic',
    atlasName: 'M24',
    fullName: 'Mathieu group M24',
    generation: '1st',
    discoverer: 'Émile Mathieu',
    year: 1873,
    degree: 24,
    generatorCycles: [
      [
        [0, 13],
        [1, 14, 9, 19],
        [2, 3, 12, 6, 11, 4, 17, 16, 10, 15, 5, 20],
        [7, 23, 18, 8, 21, 22],
      ],
      [[0, 8, 4, 9, 6, 19, 10, 13, 7, 16, 22, 1, 5, 3, 17, 14, 12, 20, 23, 18, 21, 2, 11]],
    ],
    order: 244_823_040n,
    orderFactorization: [
      [2n, 10],
      [3n, 3],
      [5n, 1],
      [7n, 1],
      [11n, 1],
      [23n, 1],
    ],
    minimalBrauerDegree: 23,
    standardGeneratorClasses: ['2B', '3A', 23],
  });
}

/**
 * Return the McLaughlin sporadic simple group `McL` (Wolfram `McLaughlinGroupMcL`).
 *
 * Exact order: `898,128,000 = 2^7 * 3^6 * 5^3 * 7 * 11`.
 *
 * @returns A {@link CombP2SporadicGroupObject} for `McL`.
 */
export function mcLaughlinGroupMcL(): CombP2SporadicGroupObject {
  return p2MakeSporadic({
    name: 'McLaughlinGroupMcL',
    family: 'Sporadic',
    atlasName: 'McL',
    fullName: 'McLaughlin group',
    generation: '2nd',
    discoverer: 'Jack McLaughlin',
    year: 1969,
    degree: 0,
    generatorCycles: [],
    order: 898_128_000n,
    orderFactorization: [
      [2n, 7],
      [3n, 6],
      [5n, 3],
      [7n, 1],
      [11n, 1],
    ],
    minimalBrauerDegree: 22,
    standardGeneratorClasses: ['2A', '5A', 11],
  });
}

/**
 * Return the Suzuki sporadic simple group `Suz` (Wolfram `SuzukiGroupSuz`).
 *
 * Exact order: `448,345,497,600 = 2^13 * 3^7 * 5^2 * 7 * 11 * 13`.
 *
 * @returns A {@link CombP2SporadicGroupObject} for `Suz`.
 */
export function suzukiGroupSuz(): CombP2SporadicGroupObject {
  return p2MakeSporadic({
    name: 'SuzukiGroupSuz',
    family: 'Sporadic',
    atlasName: 'Suz',
    fullName: 'Suzuki sporadic group',
    generation: '2nd',
    discoverer: 'Michio Suzuki',
    year: 1969,
    degree: 0,
    generatorCycles: [],
    order: 448_345_497_600n,
    orderFactorization: [
      [2n, 13],
      [3n, 7],
      [5n, 2],
      [7n, 1],
      [11n, 1],
      [13n, 1],
    ],
    minimalBrauerDegree: 143,
    standardGeneratorClasses: ['2B', '3B', 13],
  });
}

/**
 * Return the Thompson sporadic simple group `Th` (`F_3`, Wolfram `ThompsonGroupTh`).
 *
 * Exact order: `90,745,943,887,872,000 = 2^15 * 3^10 * 5^3 * 7^2 * 13 * 19 * 31`.
 *
 * @returns A {@link CombP2SporadicGroupObject} for `Th`.
 */
export function thompsonGroupTh(): CombP2SporadicGroupObject {
  return p2MakeSporadic({
    name: 'ThompsonGroupTh',
    family: 'Sporadic',
    atlasName: 'Th',
    fullName: 'Thompson group',
    generation: '3rd',
    discoverer: 'John G. Thompson',
    year: 1976,
    degree: 0,
    generatorCycles: [],
    order: 90_745_943_887_872_000n,
    orderFactorization: [
      [2n, 15],
      [3n, 10],
      [5n, 3],
      [7n, 2],
      [13n, 1],
      [19n, 1],
      [31n, 1],
    ],
    minimalBrauerDegree: 248,
    standardGeneratorClasses: ['2A', '3A', 19],
  });
}

/**
 * Return the Fischer-Griess Monster sporadic simple group `M` (`F_1`, Wolfram `MonsterGroupM`).
 *
 * Exact order: `808,017,424,794,512,875,886,459,904,961,710,757,005,754,368,000,000,000`.
 *
 * @returns A {@link CombP2SporadicGroupObject} for `M`.
 */
export function monsterGroupM(): CombP2SporadicGroupObject {
  return p2MakeSporadic({
    name: 'MonsterGroupM',
    family: 'Sporadic',
    atlasName: 'M',
    fullName: 'Fischer-Griess Monster group',
    generation: '3rd',
    discoverer: 'Bernd Fischer & Robert Griess',
    year: 1973,
    degree: 0,
    generatorCycles: [],
    order: 808_017_424_794_512_875_886_459_904_961_710_757_005_754_368_000_000_000n,
    orderFactorization: [
      [2n, 46],
      [3n, 20],
      [5n, 9],
      [7n, 6],
      [11n, 2],
      [13n, 3],
      [17n, 1],
      [19n, 1],
      [23n, 1],
      [29n, 1],
      [31n, 1],
      [41n, 1],
      [47n, 1],
      [59n, 1],
      [71n, 1],
    ],
    minimalBrauerDegree: 196_883,
    standardGeneratorClasses: ['2A', '3B', 29],
  });
}

/**
 * Return the Lyons sporadic simple group `Ly` (Wolfram `LyonsGroupLy`).
 *
 * Exact order: `51,765,179,004,000,000 = 2^8 * 3^7 * 5^6 * 7 * 11 * 31 * 37 * 67`.
 *
 * @returns A {@link CombP2SporadicGroupObject} for `Ly`.
 */
export function lyonsGroupLy(): CombP2SporadicGroupObject {
  return p2MakeSporadic({
    name: 'LyonsGroupLy',
    family: 'Sporadic',
    atlasName: 'Ly',
    fullName: 'Lyons group',
    generation: 'Pariah',
    discoverer: 'Richard Lyons',
    year: 1972,
    degree: 0,
    generatorCycles: [],
    order: 51_765_179_004_000_000n,
    orderFactorization: [
      [2n, 8],
      [3n, 7],
      [5n, 6],
      [7n, 1],
      [11n, 1],
      [31n, 1],
      [37n, 1],
      [67n, 1],
    ],
    minimalBrauerDegree: 2_480,
    standardGeneratorClasses: ['2A', '5A', 14],
  });
}

/**
 * Return the O'Nan sporadic simple group `O'N` (Wolfram `ONanGroupON`).
 *
 * Exact order: `460,815,505,920 = 2^9 * 3^4 * 5 * 7^3 * 11 * 19 * 31`.
 *
 * @returns A {@link CombP2SporadicGroupObject} for `O'N`.
 */
export function oNanGroupON(): CombP2SporadicGroupObject {
  return p2MakeSporadic({
    name: 'ONanGroupON',
    family: 'Sporadic',
    atlasName: "O'N",
    fullName: "O'Nan group",
    generation: 'Pariah',
    discoverer: "Michael O'Nan",
    year: 1976,
    degree: 0,
    generatorCycles: [],
    order: 460_815_505_920n,
    orderFactorization: [
      [2n, 9],
      [3n, 4],
      [5n, 1],
      [7n, 3],
      [11n, 1],
      [19n, 1],
      [31n, 1],
    ],
    minimalBrauerDegree: 10_944,
    standardGeneratorClasses: ['2A', '4A', 11],
  });
}

/**
 * Return the Rudvalis sporadic simple group `Ru` (Wolfram `RudvalisGroupRu`).
 *
 * Exact order: `145,926,144,000 = 2^14 * 3^3 * 5^3 * 7 * 13 * 29`.
 *
 * @returns A {@link CombP2SporadicGroupObject} for `Ru`.
 */
export function rudvalisGroupRu(): CombP2SporadicGroupObject {
  return p2MakeSporadic({
    name: 'RudvalisGroupRu',
    family: 'Sporadic',
    atlasName: 'Ru',
    fullName: 'Rudvalis group',
    generation: 'Pariah',
    discoverer: 'Arunas Rudvalis',
    year: 1973,
    degree: 0,
    generatorCycles: [],
    order: 145_926_144_000n,
    orderFactorization: [
      [2n, 14],
      [3n, 3],
      [5n, 3],
      [7n, 1],
      [13n, 1],
      [29n, 1],
    ],
    minimalBrauerDegree: 378,
    standardGeneratorClasses: ['2B', '4A', 13],
  });
}

/**
 * Return the Tits simple group `^2F_4(2)'` (Wolfram `TitsGroupT`), the derived subgroup
 * of index 2 in the Ree group `^2F_4(2)` often grouped as the 27th sporadic simple group.
 *
 * Exact order: `17,971,200 = 2^11 * 3^3 * 5^2 * 13`.
 *
 * @returns A {@link CombP2SporadicGroupObject} for `^2F_4(2)'`.
 */
export function titsGroupT(): CombP2SporadicGroupObject {
  return p2MakeSporadic({
    name: 'TitsGroupT',
    family: 'Tits',
    atlasName: "2F4(2)'",
    fullName: 'Tits group',
    generation: 'Tits',
    discoverer: 'Jacques Tits',
    year: 1964,
    degree: 0,
    generatorCycles: [],
    order: 17_971_200n,
    orderFactorization: [
      [2n, 11],
      [3n, 3],
      [5n, 2],
      [13n, 1],
    ],
    minimalBrauerDegree: 26,
    standardGeneratorClasses: ['2B', '3A', 13],
  });
}
