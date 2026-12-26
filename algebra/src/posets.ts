/** A finite order indexed by the integers from 0 through size−1. */
export interface FinitePoset {
  /** Number of elements, including isolated ones. */
  readonly size: number;
  /** Directed edges of the Hasse diagram, from smaller to larger. */
  readonly covers: readonly (readonly [number, number])[];
  /** Rank per element, normalized to minimum zero in each component. Null if inconsistent. */
  readonly ranks: readonly number[] | null;
  /** Reflexive partial order. */
  leq: (a: number, b: number) => boolean;
  /** Exact interval Möbius function, zero unless a ≤ b. */
  moebius: (a: number, b: number) => bigint;
  /** Greatest lower bound when it exists. */
  meet: (a: number, b: number) => number | null;
  /** Least upper bound when it exists. */
  join: (a: number, b: number) => number | null;
  /** All linear extensions in lexicographic order. Throws above the result limit. */
  linearExtensions: (limit?: number) => number[][];
}

/** Solve rank(v) = rank(u) + 1 along every cover, traversing both orientations. */
function coverRanks(
  size: number,
  covers: readonly (readonly [number, number])[]
): readonly number[] | null {
  const neighbours: [number, number][][] = Array.from({ length: size }, () => []);
  for (const [u, v] of covers) {
    neighbours[u].push([v, 1]);
    neighbours[v].push([u, -1]);
  }
  const ranks = Array<number>(size).fill(NaN);
  for (let start = 0; start < size; start++) {
    if (!Number.isNaN(ranks[start])) continue;
    ranks[start] = 0;
    const queue = [start];
    let minimum = 0;
    for (const u of queue) {
      for (const [v, step] of neighbours[u]) {
        const required = ranks[u] + step;
        if (Number.isNaN(ranks[v])) {
          ranks[v] = required;
          queue.push(v);
          minimum = Math.min(minimum, required);
        } else if (ranks[v] !== required) return null;
      }
    }
    for (const u of queue) ranks[u] -= minimum;
  }
  return Object.freeze(ranks);
}

/** Build a finite poset from strict comparisons. Redundant and repeated edges are allowed. */
export function finitePoset(
  size: number,
  relations: readonly (readonly [number, number])[]
): FinitePoset {
  if (!Number.isInteger(size) || size < 0 || size > 128)
    throw new RangeError('Expected a size from 0 to 128');
  const nodes = Array.from({ length: size }, (_, i) => i);
  function check(v: number): void {
    if (!Number.isInteger(v) || v < 0 || v >= size) throw new RangeError('Element out of range');
  }
  const less = nodes.map(() => new Uint8Array(size));
  for (const [a, b] of relations) {
    check(a);
    check(b);
    less[a][b] = 1;
  }
  // Boolean closure also catches cycles, including declared self-comparisons.
  for (const k of nodes) {
    for (const i of nodes) {
      if (less[i][k]) for (const j of nodes) less[i][j] |= less[k][j];
    }
  }
  if (nodes.some((i) => less[i][i])) throw new RangeError('Strict comparisons contain a cycle');
  const covers: (readonly [number, number])[] = [];
  const predecessors = nodes.map((b) => nodes.filter((a) => less[a][b]));
  for (const a of nodes) {
    for (const b of nodes) {
      if (less[a][b] && !predecessors[b].some((mid) => less[a][mid]))
        covers.push(Object.freeze([a, b] as const));
    }
  }
  // Comparable elements have strictly increasing predecessor counts.
  const order = nodes.slice().sort((a, b) => predecessors[a].length - predecessors[b].length);
  const mu = nodes.map((a) => {
    const row = Array<bigint>(size).fill(0n);
    row[a] = 1n;
    for (const b of order) {
      if (less[a][b]) row[b] = -predecessors[b].reduce((sum, z) => sum + row[z], 0n);
    }
    return row;
  });
  function leq(a: number, b: number): boolean {
    check(a);
    check(b);
    return a === b || Boolean(less[a][b]);
  }
  function bound(a: number, b: number, below: boolean): number | null {
    check(a);
    check(b);
    const precedes = below ? leq : (x: number, y: number) => leq(y, x);
    const candidates = nodes.filter((x) => precedes(x, a) && precedes(x, b));
    return candidates.find((x) => candidates.every((y) => precedes(y, x))) ?? null;
  }
  function linearExtensions(limit = 10000): number[][] {
    if (!Number.isInteger(limit) || limit < 1 || limit > 10000)
      throw new RangeError('Expected a result limit from 1 to 10000');
    const used = new Uint8Array(size);
    const prefix: number[] = [];
    const results: number[][] = [];
    function extend(): void {
      if (prefix.length === size) {
        if (results.length === limit) throw new RangeError('Linear extension limit exceeded');
        results.push(prefix.slice());
        return;
      }
      for (const v of nodes) {
        if (used[v] || !predecessors[v].every((u) => used[u])) continue;
        used[v] = 1;
        prefix.push(v);
        extend();
        prefix.pop();
        used[v] = 0;
      }
    }
    extend();
    return results;
  }
  return {
    size,
    covers: Object.freeze(covers),
    ranks: coverRanks(size, covers),
    leq,
    moebius(a, b) {
      check(a);
      check(b);
      return mu[a][b];
    },
    meet: (a, b) => bound(a, b, true),
    join: (a, b) => bound(a, b, false),
    linearExtensions,
  };
}
