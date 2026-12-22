/**
 * Descriptive statistics completion part 2 — Wolfram collection, coordinate, graph,
 * segmentation, sequence alignment, regex, tabular import, and service utilities.
 *
 * Covers #1684 (`STAT-4-p2`) rows:
 * 3 (`CoordinateBoundingBox`), 4 (`CoordinateBounds`), 5 (`CountDistinct`),
 * 6 (`CountDistinctBy`), 20 (`FindKClique`), 24 (`GrowCutComponents`),
 * 41 (`LongestCommonSubsequence`), 43 (`MaximalBy`), 45 (`MinimalBy`),
 * 52 (`OrderingBy`), 66 (`RegularExpression`), 71 (`SemanticImport`),
 * 72 (`SequenceCases`), 73 (`SequencePosition`), 74 (`ServiceExecute`),
 * 77 (`SmithWatermanSimilarity`), 81 (`SortBy`), 90 (`TakeLargest`).
 *
 * @packageDocumentation
 */
import { numberVector } from '@danielsimonjr/mathts-matrix/internal';

function isPlainObject(v: unknown): v is Record<string, unknown> {
  return v !== null && typeof v === 'object' && !Array.isArray(v) && !ArrayBuffer.isView(v);
}

function stableKey(v: unknown): string {
  if (v === null) return 'null';
  if (v === undefined) return 'undefined';
  const t = typeof v;
  if (t === 'number') {
    if (Number.isNaN(v)) return 'num:NaN';
    return Object.is(v, -0) ? 'num:0' : `num:${String(v)}`;
  }
  if (t === 'string') return `str:${JSON.stringify(v)}`;
  if (t === 'boolean' || t === 'bigint') return `${t}:${String(v)}`;
  if (Array.isArray(v)) return `arr:[${v.map(stableKey).join(',')}]`;
  if (
    v instanceof Float64Array ||
    v instanceof Float32Array ||
    v instanceof Int32Array ||
    v instanceof Uint32Array ||
    v instanceof Int16Array ||
    v instanceof Uint16Array ||
    v instanceof Int8Array ||
    v instanceof Uint8Array ||
    v instanceof Uint8ClampedArray
  ) {
    const parts: string[] = [];
    for (let i = 0; i < v.length; i++) parts.push(stableKey(v[i]));
    return `typed:[${parts.join(',')}]`;
  }
  if (v instanceof BigInt64Array || v instanceof BigUint64Array) {
    const parts: string[] = [];
    for (let i = 0; i < v.length; i++) parts.push(stableKey(v[i]));
    return `typed:[${parts.join(',')}]`;
  }
  if (ArrayBuffer.isView(v)) {
    const bytes = new Uint8Array(v.buffer, v.byteOffset, v.byteLength);
    const parts: string[] = [];
    for (let i = 0; i < bytes.length; i++) parts.push(String(bytes[i]));
    return `view:[${parts.join(',')}]`;
  }
  if (t === 'object') {
    const obj = v as Record<string, unknown>;
    const keys = Object.keys(obj).sort();
    return `obj:{${keys.map((k) => `${JSON.stringify(k)}:${stableKey(obj[k])}`).join(',')}}`;
  }
  return `${t}:${String(v)}`;
}

function compareKeys(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') {
    if (Number.isNaN(a) && Number.isNaN(b)) return 0;
    if (Number.isNaN(a)) return 1;
    if (Number.isNaN(b)) return -1;
    return a < b ? -1 : a > b ? 1 : 0;
  }
  if (typeof a === 'string' && typeof b === 'string') {
    return a < b ? -1 : a > b ? 1 : 0;
  }
  if (typeof a === 'boolean' && typeof b === 'boolean') {
    return Number(a) - Number(b);
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    const len = Math.min(a.length, b.length);
    for (let i = 0; i < len; i++) {
      const c = compareKeys(a[i], b[i]);
      if (c !== 0) return c;
    }
    return a.length - b.length;
  }
  const sa = String(a);
  const sb = String(b);
  return sa < sb ? -1 : sa > sb ? 1 : 0;
}

// ============================================================================
// Rows 3 & 4: CoordinateBoundingBox and CoordinateBounds
// ============================================================================

function parseCoordinates(
  fn: string,
  points: readonly number[] | Float64Array | readonly (readonly number[] | Float64Array)[]
): number[][] {
  if (points instanceof Float64Array) {
    if (points.length === 0) throw new RangeError(`${fn}: points must be non-empty`);
    return Array.from(points, (x) => [x]);
  }
  if (!Array.isArray(points) || points.length === 0) {
    throw new RangeError(`${fn}: points must be non-empty`);
  }
  if (typeof points[0] === 'number') {
    return numberVector(fn, points as readonly number[]).map((x) => [x]);
  }
  const rows = (points as readonly (readonly number[] | Float64Array)[]).map((r, i) =>
    numberVector(`${fn} point ${i}`, r)
  );
  const d = rows[0].length;
  if (d === 0) throw new RangeError(`${fn}: point dimension must be positive`);
  for (let i = 1; i < rows.length; i++) {
    if (rows[i].length !== d) {
      throw new RangeError(`${fn}: all points must have equal dimension`);
    }
  }
  return rows;
}

/**
 * Axis-aligned bounding box `[minCorner, maxCorner]` of a point list (Wolfram `CoordinateBoundingBox`).
 *
 * @param points - Non-empty 1-D or `N x D` array of coordinates
 * @param padding - Optional symmetric scalar padding or per-axis padding
 * @returns `[minCorner, maxCorner]` tuple of length-`D` vectors
 */
export function CoordinateBoundingBox(
  points: readonly number[] | Float64Array | readonly (readonly number[] | Float64Array)[],
  padding: number | readonly number[] = 0
): [number[], number[]] {
  const rows = parseCoordinates('CoordinateBoundingBox', points);
  const d = rows[0].length;
  const pad = Array.isArray(padding)
    ? Array.from(padding)
    : new Array<number>(d).fill(padding as number);
  if (pad.length !== d || pad.some((p) => typeof p !== 'number' || !Number.isFinite(p) || p < 0)) {
    throw new RangeError('CoordinateBoundingBox: padding must be finite and non-negative');
  }
  const mins = new Array<number>(d).fill(Infinity);
  const maxs = new Array<number>(d).fill(-Infinity);
  for (const p of rows) {
    for (let j = 0; j < d; j++) {
      if (p[j] < mins[j]) mins[j] = p[j];
      if (p[j] > maxs[j]) maxs[j] = p[j];
    }
  }
  return [mins.map((v, j) => v - pad[j]), maxs.map((v, j) => v + pad[j])];
}

/**
 * Per-coordinate `[min, max]` bounds `[[x_min, x_max], [y_min, y_max], ...]` (Wolfram `CoordinateBounds`).
 *
 * @param points - Non-empty 1-D or `N x D` array of coordinates
 * @param padding - Optional symmetric scalar padding or per-axis padding
 * @returns Array of `[min_j, max_j]` pairs, one per coordinate axis
 */
export function CoordinateBounds(
  points: readonly number[] | Float64Array | readonly (readonly number[] | Float64Array)[],
  padding: number | readonly number[] = 0
): [number, number][] {
  const [mins, maxs] = CoordinateBoundingBox(points, padding);
  return mins.map((lo, j) => [lo, maxs[j]]);
}

// ============================================================================
// Rows 5 & 6: CountDistinct and CountDistinctBy
// ============================================================================

/**
 * Count the number of distinct elements in `list` using structural equality (Wolfram `CountDistinct`).
 *
 * @param list - Array or typed array of elements
 * @returns Non-negative integer count of distinct elements
 */
export function CountDistinct<T>(list: readonly T[] | Float64Array): number {
  const items: unknown[] =
    list instanceof Float64Array ? Array.from(list) : Array.isArray(list) ? Array.from(list) : [];
  if (!Array.isArray(list) && !(list instanceof Float64Array)) {
    throw new TypeError('CountDistinct: input must be an array or Float64Array');
  }
  const seen = new Set<string>();
  for (const item of items) seen.add(stableKey(item));
  return seen.size;
}

/**
 * Count the number of distinct values of `fn(x)` across `list` (Wolfram `CountDistinctBy`).
 *
 * @param list - Array of elements
 * @param fn - Key projection function
 * @returns Non-negative integer count of distinct projected keys
 */
export function CountDistinctBy<T>(
  list: readonly T[],
  fn: (item: T, index: number) => unknown
): number {
  if (!Array.isArray(list)) throw new TypeError('CountDistinctBy: list must be an array');
  if (typeof fn !== 'function') throw new TypeError('CountDistinctBy: fn must be a function');
  const seen = new Set<string>();
  for (let i = 0; i < list.length; i++) seen.add(stableKey(fn(list[i], i)));
  return seen.size;
}

// ============================================================================
// Row 20: FindKClique (Wolfram graph k-clique search)
// ============================================================================

/** Graph input for {@link FindKClique}: adjacency matrix or undirected edge list. */
export type CliqueGraphInput =
  | readonly (readonly number[])[]
  | {
      vertices?: readonly (string | number)[];
      edges: readonly (readonly [string | number, string | number])[];
    };

/** Options for {@link FindKClique}. */
export interface FindKCliqueOptions {
  /** Maximum number of cliques to return (`1` default; pass `Infinity` for all `k`-cliques). */
  maxCliques?: number;
}

/**
 * Find one or more `k`-cliques in an undirected graph (Wolfram `FindKClique`).
 *
 * Accepts either an `N x N` symmetric adjacency matrix (returning 0-based vertex indices)
 * or `{ vertices?, edges }` (returning vertex labels).
 *
 * @param graph - Adjacency matrix or `{ vertices?, edges }` descriptor
 * @param k - Positive integer clique size
 * @param opts - Optional `{ maxCliques }` (`1` returns the first clique or `[]`; `> 1` returns all found cliques)
 * @returns Array of `k`-cliques (each a sorted list of vertices)
 */
export function FindKClique(
  graph: CliqueGraphInput,
  k: number,
  opts?: FindKCliqueOptions
): (string | number)[][] {
  if (!Number.isInteger(k) || k < 1) {
    throw new RangeError(`FindKClique: k must be a positive integer (got ${String(k)})`);
  }
  const maxCliques = opts?.maxCliques ?? 1;
  if (typeof maxCliques !== 'number' || maxCliques < 1) {
    throw new RangeError('FindKClique: maxCliques must be >= 1');
  }

  let labels: (string | number)[];
  let adj: Set<number>[];

  if (Array.isArray(graph)) {
    const n = graph.length;
    labels = Array.from({ length: n }, (_, i) => i);
    adj = Array.from({ length: n }, () => new Set<number>());
    for (let i = 0; i < n; i++) {
      if (!Array.isArray(graph[i]) || graph[i].length !== n) {
        throw new RangeError('FindKClique: adjacency matrix must be square');
      }
      for (let j = 0; j < n; j++) {
        if (i !== j && graph[i][j] !== 0) {
          adj[i].add(j);
          adj[j].add(i);
        }
      }
    }
  } else if (isPlainObject(graph) && Array.isArray(graph.edges)) {
    const vSet = new Map<string, string | number>();
    if (graph.vertices) {
      for (const v of graph.vertices) vSet.set(`${typeof v}:${String(v)}`, v);
    }
    for (const [u, v] of graph.edges) {
      vSet.set(`${typeof u}:${String(u)}`, u);
      vSet.set(`${typeof v}:${String(v)}`, v);
    }
    labels = [...vSet.values()];
    const idxOf = new Map(labels.map((v, i) => [`${typeof v}:${String(v)}`, i]));
    adj = Array.from({ length: labels.length }, () => new Set<number>());
    for (const [u, v] of graph.edges) {
      const iu = idxOf.get(`${typeof u}:${String(u)}`)!;
      const iv = idxOf.get(`${typeof v}:${String(v)}`)!;
      if (iu !== iv) {
        adj[iu].add(iv);
        adj[iv].add(iu);
      }
    }
  } else {
    throw new TypeError('FindKClique: graph must be a square adjacency matrix or { edges } object');
  }

  const results: (string | number)[][] = [];
  const n = labels.length;
  const current: number[] = [];

  const backtrack = (candidates: number[]): void => {
    if (results.length >= maxCliques) return;
    if (current.length === k) {
      results.push(current.map((idx) => labels[idx]));
      return;
    }
    const need = k - current.length;
    if (candidates.length < need) return;

    for (let i = 0; i <= candidates.length - need; i++) {
      const v = candidates[i];
      const nextCand: number[] = [];
      for (let j = i + 1; j < candidates.length; j++) {
        if (adj[v].has(candidates[j])) nextCand.push(candidates[j]);
      }
      current.push(v);
      backtrack(nextCand);
      current.pop();
      if (results.length >= maxCliques) return;
    }
  };

  backtrack(Array.from({ length: n }, (_, i) => i));
  return results;
}

// ============================================================================
// Row 24: GrowCutComponents (Wolfram cellular-automaton image segmentation)
// ============================================================================

/** Options for {@link GrowCutComponents}. */
export interface GrowCutOptions {
  /** Maximum cellular automaton iterations (default `200`). */
  maxIterations?: number;
  /** Neighborhood connectivity: `4` or `8` (default `8`). */
  connectivity?: 4 | 8;
}

/**
 * GrowCut cellular-automaton seeded image segmentation (Wolfram `GrowCutComponents`).
 *
 * Implements Vezhnevets & Konouchine (2005): pixels with non-zero seed labels (`> 0`)
 * start with strength `1` and iteratively conquer neighboring pixels with attack strength
 * `g(||I_p - I_q||) * theta_q` where `g(d) = 1 - d / maxDist`.
 *
 * @param image - 2-D numeric intensity grid (`H x W`)
 * @param seeds - `H x W` integer label grid (`0` = unlabeled, positive integers = foreground/background classes)
 * @param opts - Optional `{ maxIterations, connectivity }`
 * @returns Segmented `H x W` integer label matrix
 */
export function GrowCutComponents(
  image: readonly (readonly number[])[],
  seeds: readonly (readonly number[])[],
  opts?: GrowCutOptions
): number[][] {
  if (!Array.isArray(image) || image.length === 0 || !Array.isArray(image[0])) {
    throw new TypeError('GrowCutComponents: image must be a non-empty 2-D numeric matrix');
  }
  const H = image.length;
  const W = image[0].length;
  if (
    !Array.isArray(seeds) ||
    seeds.length !== H ||
    seeds.some((r) => !Array.isArray(r) || r.length !== W)
  ) {
    throw new RangeError('GrowCutComponents: seeds must match image dimensions');
  }
  const maxIter = opts?.maxIterations ?? 200;
  const conn = opts?.connectivity ?? 8;
  if (conn !== 4 && conn !== 8) {
    throw new RangeError('GrowCutComponents: connectivity must be 4 or 8');
  }

  let minI = Infinity;
  let maxI = -Infinity;
  for (let r = 0; r < H; r++) {
    if (image[r].length !== W) throw new RangeError('GrowCutComponents: image must be rectangular');
    for (let c = 0; c < W; c++) {
      const v = image[r][c];
      if (v < minI) minI = v;
      if (v > maxI) maxI = v;
    }
  }
  const maxDiff = Math.max(1e-12, maxI - minI);

  let labels: number[][] = seeds.map((row: readonly number[]) =>
    row.map((v: number) => Math.trunc(v))
  );
  let strength: number[][] = seeds.map((row: readonly number[]) =>
    row.map((v: number) => (v !== 0 ? 1 : 0))
  );

  const offsets =
    conn === 4
      ? [
          [-1, 0],
          [1, 0],
          [0, -1],
          [0, 1],
        ]
      : [
          [-1, -1],
          [-1, 0],
          [-1, 1],
          [0, -1],
          [0, 1],
          [1, -1],
          [1, 0],
          [1, 1],
        ];

  for (let iter = 0; iter < maxIter; iter++) {
    let changed = false;
    const nextLabels = labels.map((r) => r.slice());
    const nextStrength = strength.map((r) => r.slice());

    for (let r = 0; r < H; r++) {
      for (let c = 0; c < W; c++) {
        let bestL = labels[r][c];
        let bestS = strength[r][c];
        const ip = image[r][c];
        for (const [dr, dc] of offsets) {
          const nr = r + dr;
          const nc = c + dc;
          if (nr < 0 || nr >= H || nc < 0 || nc >= W) continue;
          const sq = strength[nr][nc];
          if (sq <= bestS) continue;
          const g = 1 - Math.abs(ip - image[nr][nc]) / maxDiff;
          const attack = g * sq;
          if (attack > bestS) {
            bestS = attack;
            bestL = labels[nr][nc];
            changed = true;
          }
        }
        nextLabels[r][c] = bestL;
        nextStrength[r][c] = bestS;
      }
    }
    labels = nextLabels;
    strength = nextStrength;
    if (!changed) break;
  }
  return labels;
}

// ============================================================================
// Row 41: LongestCommonSubsequence (Wolfram parity)
// ============================================================================

/**
 * Longest common subsequence of two strings or two arrays (Wolfram `LongestCommonSubsequence`).
 *
 * @param a - First string or array
 * @param b - Second string or array
 * @returns Longest common subsequence (string when inputs are strings, array otherwise)
 */
export function LongestCommonSubsequence(a: string, b: string): string;
export function LongestCommonSubsequence<T>(a: readonly T[], b: readonly T[]): T[];
export function LongestCommonSubsequence<T>(
  a: string | readonly T[],
  b: string | readonly T[]
): string | T[] {
  const isStr = typeof a === 'string' && typeof b === 'string';
  if (!isStr && (!Array.isArray(a) || !Array.isArray(b))) {
    throw new TypeError(
      'LongestCommonSubsequence: arguments must both be strings or both be arrays'
    );
  }
  const seqA: readonly unknown[] = isStr ? Array.from(a) : (a as readonly T[]);
  const seqB: readonly unknown[] = isStr ? Array.from(b) : (b as readonly T[]);
  const m = seqA.length;
  const n = seqB.length;
  const keysA = seqA.map(stableKey);
  const keysB = seqB.map(stableKey);

  const dp = Array.from({ length: m + 1 }, () => new Int32Array(n + 1));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      if (keysA[i] === keysB[j]) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
      }
    }
  }

  const out: unknown[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (keysA[i] === keysB[j]) {
      out.push(seqA[i]);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i++;
    } else {
      j++;
    }
  }
  return isStr ? (out as string[]).join('') : (out as T[]);
}

// ============================================================================
// Rows 43, 45, 52, 81, 90: MaximalBy, MinimalBy, OrderingBy, SortBy, TakeLargest
// ============================================================================

/**
 * Return elements of `list` that maximize `fn(x)` (Wolfram `MaximalBy`).
 *
 * When `n` is omitted, returns all elements achieving the global maximum (in input order).
 * When `n` is provided, returns the `n` elements with the largest values of `fn(x)`.
 *
 * @param list - Input array
 * @param fn - Key projection function
 * @param n - Optional count of top elements to return
 * @returns Array of maximal elements
 */
export function MaximalBy<T>(
  list: readonly T[],
  fn: (item: T, index: number) => unknown,
  n?: number
): T[] {
  if (!Array.isArray(list)) throw new TypeError('MaximalBy: list must be an array');
  if (typeof fn !== 'function') throw new TypeError('MaximalBy: fn must be a function');
  if (list.length === 0) return [];
  const keyed = list.map((item, i) => ({ item, key: fn(item, i), i }));
  if (n !== undefined) {
    if (!Number.isInteger(n) || n < 0)
      throw new RangeError('MaximalBy: n must be a non-negative integer');
    keyed.sort((a, b) => compareKeys(b.key, a.key) || a.i - b.i);
    return keyed.slice(0, n).map((e) => e.item);
  }
  let best = keyed[0].key;
  for (let i = 1; i < keyed.length; i++) {
    if (compareKeys(keyed[i].key, best) > 0) best = keyed[i].key;
  }
  return keyed.filter((e) => compareKeys(e.key, best) === 0).map((e) => e.item);
}

/**
 * Return elements of `list` that minimize `fn(x)` (Wolfram `MinimalBy`).
 *
 * When `n` is omitted, returns all elements achieving the global minimum (in input order).
 * When `n` is provided, returns the `n` elements with the smallest values of `fn(x)`.
 *
 * @param list - Input array
 * @param fn - Key projection function
 * @param n - Optional count of bottom elements to return
 * @returns Array of minimal elements
 */
export function MinimalBy<T>(
  list: readonly T[],
  fn: (item: T, index: number) => unknown,
  n?: number
): T[] {
  if (!Array.isArray(list)) throw new TypeError('MinimalBy: list must be an array');
  if (typeof fn !== 'function') throw new TypeError('MinimalBy: fn must be a function');
  if (list.length === 0) return [];
  const keyed = list.map((item, i) => ({ item, key: fn(item, i), i }));
  if (n !== undefined) {
    if (!Number.isInteger(n) || n < 0)
      throw new RangeError('MinimalBy: n must be a non-negative integer');
    keyed.sort((a, b) => compareKeys(a.key, b.key) || a.i - b.i);
    return keyed.slice(0, n).map((e) => e.item);
  }
  let best = keyed[0].key;
  for (let i = 1; i < keyed.length; i++) {
    if (compareKeys(keyed[i].key, best) < 0) best = keyed[i].key;
  }
  return keyed.filter((e) => compareKeys(e.key, best) === 0).map((e) => e.item);
}

/** Options for {@link OrderingBy}. */
export interface OrderingByOptions {
  /** Return 1-based Wolfram indices instead of 0-based JavaScript indices (default `false`). */
  oneBased?: boolean;
  /** Number of leading indices to return (negative takes trailing indices). */
  n?: number;
}

/**
 * Return the index permutation that stably sorts `list` by key `fn(x)` (Wolfram `OrderingBy`).
 *
 * @param list - Input array
 * @param fn - Key projection function
 * @param opts - Optional `{ oneBased, n }`
 * @returns Array of indices (0-based by default)
 */
export function OrderingBy<T>(
  list: readonly T[],
  fn: (item: T, index: number) => unknown,
  opts?: OrderingByOptions
): number[] {
  if (!Array.isArray(list)) throw new TypeError('OrderingBy: list must be an array');
  if (typeof fn !== 'function') throw new TypeError('OrderingBy: fn must be a function');
  const oneBased = opts?.oneBased ?? false;
  const keyed = list.map((item, i) => ({ key: fn(item, i), i }));
  keyed.sort((a, b) => compareKeys(a.key, b.key) || a.i - b.i);
  let indices = keyed.map((e) => (oneBased ? e.i + 1 : e.i));
  if (opts?.n !== undefined) {
    const n = opts.n;
    if (!Number.isInteger(n)) throw new RangeError('OrderingBy: n must be an integer');
    indices = n >= 0 ? indices.slice(0, n) : indices.slice(n);
  }
  return indices;
}

/**
 * Stably sort `list` by a key projection function or list of tie-breaking key functions
 * (Wolfram `SortBy`).
 *
 * @param list - Input array
 * @param fnOrFns - Key projection function or array of key functions
 * @param comparator - Optional custom comparator on projected keys
 * @returns New sorted array
 */
export function SortBy<T>(
  list: readonly T[],
  fnOrFns: ((item: T, index: number) => unknown) | readonly ((item: T, index: number) => unknown)[],
  comparator?: (a: unknown, b: unknown) => number
): T[] {
  if (!Array.isArray(list)) throw new TypeError('SortBy: list must be an array');
  const fns = Array.isArray(fnOrFns)
    ? (fnOrFns as readonly ((item: T, index: number) => unknown)[])
    : [fnOrFns as (item: T, index: number) => unknown];
  if (fns.length === 0 || fns.some((f) => typeof f !== 'function')) {
    throw new TypeError('SortBy: second argument must be a function or array of functions');
  }
  const cmp = comparator ?? compareKeys;
  const keyed = list.map((item, i) => ({ item, keys: fns.map((f) => f(item, i)), i }));
  keyed.sort((a, b) => {
    for (let k = 0; k < fns.length; k++) {
      const c = cmp(a.keys[k], b.keys[k]);
      if (c !== 0) return c;
    }
    return a.i - b.i;
  });
  return keyed.map((e) => e.item);
}

/** Options for {@link TakeLargest}. */
export interface TakeLargestOptions<T = number> {
  /** Optional key extractor for non-numeric elements. */
  by?: (item: T) => number;
  /** If `true`, allow `n > list.length` (returns all sorted elements instead of throwing). */
  allowPartial?: boolean;
}

/**
 * Take the `n` largest elements from `list` in descending order (Wolfram `TakeLargest`).
 *
 * @param list - Array or `Float64Array`
 * @param n - Non-negative integer count of elements to take
 * @param opts - Optional `{ by, allowPartial }`
 * @returns Array of the `n` largest elements in descending order
 */
export function TakeLargest<T = number>(
  list: readonly T[] | ArrayLike<T>,
  n: number,
  opts?: TakeLargestOptions<T>
): T[] {
  if (!Array.isArray(list) && !(list instanceof Float64Array)) {
    throw new TypeError('TakeLargest: list must be an array or Float64Array');
  }
  if (!Number.isInteger(n) || n < 0) {
    throw new RangeError(`TakeLargest: n must be a non-negative integer (got ${String(n)})`);
  }
  const allowPartial = opts?.allowPartial ?? false;
  if (!allowPartial && n > list.length) {
    throw new RangeError(
      `TakeLargest: cannot take ${n} elements from list of length ${list.length}`
    );
  }
  const by = opts?.by;
  const keyed: { item: T; key: unknown; i: number }[] = [];
  for (let i = 0; i < list.length; i++) {
    const item = list[i];
    keyed.push({ item, key: by ? by(item) : item, i });
  }
  keyed.sort((a, b) => compareKeys(b.key, a.key) || a.i - b.i);
  return keyed.slice(0, Math.min(n, keyed.length)).map((e) => e.item);
}

// ============================================================================
// Row 66: RegularExpression (Wolfram regex descriptor)
// ============================================================================

/** Compiled regular expression descriptor returned by {@link RegularExpression}. */
export interface RegularExpressionObject {
  readonly kind: 'RegularExpression';
  readonly pattern: string;
  readonly flags: string;
  readonly regex: RegExp;
  test: (input: string) => boolean;
  match: (input: string) => string[];
  replace: (input: string, replacement: string) => string;
}

/**
 * Create a validated regular expression pattern object (Wolfram `RegularExpression`).
 *
 * @param pattern - Regular expression pattern string
 * @param flags - Optional JavaScript `RegExp` flags (default `''`)
 * @returns A {@link RegularExpressionObject}
 */
export function RegularExpression(pattern: string, flags = ''): RegularExpressionObject {
  if (typeof pattern !== 'string') {
    throw new TypeError('RegularExpression: pattern must be a string');
  }
  if (typeof flags !== 'string') {
    throw new TypeError('RegularExpression: flags must be a string');
  }
  const regex = new RegExp(pattern, flags);
  const globalFlags = flags.includes('g') ? flags : `${flags}g`;
  const globalRegex = new RegExp(pattern, globalFlags);
  return {
    kind: 'RegularExpression',
    pattern,
    flags,
    regex,
    test: (input: string) => new RegExp(pattern, flags).test(input),
    match: (input: string) => {
      const hits: string[] = [];
      const re = new RegExp(pattern, globalFlags);
      for (const m of input.matchAll(re)) hits.push(m[0]);
      return hits;
    },
    replace: (input: string, replacement: string) => input.replace(globalRegex, replacement),
  };
}

// ============================================================================
// Row 71: SemanticImport (Wolfram browser-safe typed table parser)
// ============================================================================

/** Inferred column data type for {@link SemanticImport}. */
export type SemanticColumnType = 'number' | 'boolean' | 'date' | 'string' | 'mixed';

/** Options for {@link SemanticImport}. */
export interface SemanticImportOptions {
  /** Delimiter character (`','` default, or `'\t'` / `';'`; auto-detected for JSON). */
  delimiter?: string;
  /** Whether the first row contains column headers (default `true`). */
  header?: boolean;
  /** Format override (`'csv' | 'tsv' | 'json'`). */
  format?: 'csv' | 'tsv' | 'json';
}

/** Parsed typed dataset returned by {@link SemanticImport}. */
export interface SemanticImportResult {
  columns: string[];
  types: Record<string, SemanticColumnType>;
  rows: (number | boolean | string | null)[][];
  records: Record<string, number | boolean | string | null>[];
}

function parseCell(raw: string): {
  value: number | boolean | string | null;
  kind: SemanticColumnType | 'null';
} {
  const s = raw.trim();
  if (
    s === '' ||
    s.toLowerCase() === 'null' ||
    s.toLowerCase() === 'na' ||
    s.toLowerCase() === 'nan'
  ) {
    return { value: null, kind: 'null' };
  }
  if (s === 'true' || s === 'TRUE') return { value: true, kind: 'boolean' };
  if (s === 'false' || s === 'FALSE') return { value: false, kind: 'boolean' };
  if (/^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(s)) {
    const n = Number(s);
    if (Number.isFinite(n)) return { value: n, kind: 'number' };
  }
  if (/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}(:\d{2})?(\.\d+)?(Z|[+-]\d{2}:?\d{2})?)?$/.test(s)) {
    return { value: s, kind: 'date' };
  }
  return { value: s, kind: 'string' };
}

function parseDelimitedLine(line: string, delim: string): string[] {
  const cells: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === delim) {
      cells.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  cells.push(cur);
  return cells;
}

/**
 * Browser-safe structured data importer with automatic column type inference
 * (Wolfram `SemanticImport`).
 *
 * Parses CSV, TSV, or JSON array-of-objects text into typed rows, records, and inferred
 * column types (`'number'`, `'boolean'`, `'date'`, `'string'`, `'mixed'`).
 *
 * @param text - Structured CSV, TSV, or JSON string
 * @param opts - Optional `{ delimiter, header, format }`
 * @returns A {@link SemanticImportResult}
 */
export function SemanticImport(text: string, opts?: SemanticImportOptions): SemanticImportResult {
  if (typeof text !== 'string') {
    throw new TypeError('SemanticImport: input must be a string');
  }
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return { columns: [], types: {}, rows: [], records: [] };
  }
  const format =
    opts?.format ?? (trimmed.startsWith('[') || trimmed.startsWith('{') ? 'json' : 'csv');

  if (format === 'json') {
    const parsed: unknown = JSON.parse(trimmed);
    const items = Array.isArray(parsed) ? parsed : [parsed];
    const colSet = new Set<string>();
    for (const item of items) {
      if (isPlainObject(item)) {
        for (const k of Object.keys(item)) colSet.add(k);
      }
    }
    const columns = [...colSet];
    const rows: (number | boolean | string | null)[][] = [];
    const records: Record<string, number | boolean | string | null>[] = [];
    const colKinds: Set<SemanticColumnType>[] = columns.map(() => new Set());
    for (const item of items) {
      if (!isPlainObject(item)) continue;
      const row: (number | boolean | string | null)[] = [];
      const rec: Record<string, number | boolean | string | null> = {};
      for (let j = 0; j < columns.length; j++) {
        const col = columns[j];
        const raw = item[col];
        let val: number | boolean | string | null;
        if (raw === null || raw === undefined) {
          val = null;
        } else if (typeof raw === 'number' || typeof raw === 'boolean') {
          val = raw;
          colKinds[j].add(typeof raw === 'number' ? 'number' : 'boolean');
        } else {
          const p = parseCell(String(raw));
          val = p.value;
          if (p.kind !== 'null') colKinds[j].add(p.kind);
        }
        row.push(val);
        rec[col] = val;
      }
      rows.push(row);
      records.push(rec);
    }
    const types: Record<string, SemanticColumnType> = {};
    for (let j = 0; j < columns.length; j++) {
      types[columns[j]] =
        colKinds[j].size === 0 ? 'string' : colKinds[j].size === 1 ? [...colKinds[j]][0] : 'mixed';
    }
    return { columns, types, rows, records };
  }

  const delim = opts?.delimiter ?? (format === 'tsv' ? '\t' : ',');
  const hasHeader = opts?.header ?? true;
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const rawRows = lines.map((l) => parseDelimitedLine(l, delim));
  const columns = hasHeader
    ? rawRows[0].map((c) => c.trim())
    : rawRows[0].map((_, j) => `col${j + 1}`);
  const dataLines = hasHeader ? rawRows.slice(1) : rawRows;
  const colKinds: Set<SemanticColumnType>[] = columns.map(() => new Set());
  const rows: (number | boolean | string | null)[][] = [];
  const records: Record<string, number | boolean | string | null>[] = [];

  for (const rawRow of dataLines) {
    const row: (number | boolean | string | null)[] = [];
    const rec: Record<string, number | boolean | string | null> = {};
    for (let j = 0; j < columns.length; j++) {
      const cell = parseCell(rawRow[j] ?? '');
      row.push(cell.value);
      rec[columns[j]] = cell.value;
      if (cell.kind !== 'null') colKinds[j].add(cell.kind);
    }
    rows.push(row);
    records.push(rec);
  }
  const types: Record<string, SemanticColumnType> = {};
  for (let j = 0; j < columns.length; j++) {
    types[columns[j]] =
      colKinds[j].size === 0 ? 'string' : colKinds[j].size === 1 ? [...colKinds[j]][0] : 'mixed';
  }
  return { columns, types, rows, records };
}

// ============================================================================
// Rows 72 & 73: SequenceCases and SequencePosition (Wolfram parity)
// ============================================================================

/** Options for {@link SequenceCases} and {@link SequencePosition}. */
export interface SequenceMatchOptions {
  /** Allow overlapping matches (default `false`). */
  overlaps?: boolean;
  /** Window length when matching with a predicate function `(window) => boolean`. */
  windowLength?: number;
  /** Return 1-based inclusive `[start, end]` positions (for {@link SequencePosition}, default `false`). */
  oneBased?: boolean;
}

/**
 * Find `[start, end]` positions of all contiguous subsequences matching `pattern`
 * (Wolfram `SequencePosition`).
 *
 * Returns 0-based inclusive `[start, end]` index pairs by default (set `{ oneBased: true }` for
 * Wolfram 1-based indexing).
 *
 * @param list - Target array or string
 * @param pattern - Subsequence array/string, `RegExp` / `RegularExpressionObject`, or window predicate
 * @param opts - Optional `{ overlaps, windowLength, oneBased }`
 * @returns Array of `[start, end]` index pairs
 */
export function SequencePosition<T>(
  list: string | readonly T[],
  pattern:
    string | readonly T[] | RegExp | RegularExpressionObject | ((window: readonly T[]) => boolean),
  opts?: SequenceMatchOptions
): [number, number][] {
  const overlaps = opts?.overlaps ?? false;
  const oneBased = opts?.oneBased ?? false;
  const shift = oneBased ? 1 : 0;
  const positions: [number, number][] = [];

  if (typeof list === 'string') {
    if (typeof pattern === 'string') {
      if (pattern.length === 0) throw new RangeError('SequencePosition: pattern must be non-empty');
      let pos = 0;
      while (pos <= list.length - pattern.length) {
        const hit = list.indexOf(pattern, pos);
        if (hit === -1) break;
        positions.push([hit + shift, hit + pattern.length - 1 + shift]);
        pos = overlaps ? hit + 1 : hit + pattern.length;
      }
      return positions;
    }
    const reSrc =
      pattern instanceof RegExp
        ? pattern
        : isPlainObject(pattern) && pattern.kind === 'RegularExpression'
          ? (pattern as RegularExpressionObject).regex
          : null;
    if (reSrc !== null) {
      const flags = reSrc.flags.includes('g') ? reSrc.flags : `${reSrc.flags}g`;
      const re = new RegExp(reSrc.source, flags);
      let m = re.exec(list);
      while (m !== null) {
        if (m[0].length > 0) {
          positions.push([m.index + shift, m.index + m[0].length - 1 + shift]);
          if (overlaps) re.lastIndex = m.index + 1;
        } else {
          re.lastIndex++;
        }
        m = re.exec(list);
      }
      return positions;
    }
    throw new TypeError('SequencePosition: string input requires a string or regex pattern');
  }

  if (!Array.isArray(list)) {
    throw new TypeError('SequencePosition: list must be an array or string');
  }

  if (typeof pattern === 'function') {
    const winLen = opts?.windowLength;
    if (winLen === undefined || !Number.isInteger(winLen) || winLen < 1) {
      throw new RangeError(
        'SequencePosition: predicate pattern requires a positive integer windowLength'
      );
    }
    let i = 0;
    while (i <= list.length - winLen) {
      const slice = list.slice(i, i + winLen);
      if (pattern(slice)) {
        positions.push([i + shift, i + winLen - 1 + shift]);
        i = overlaps ? i + 1 : i + winLen;
      } else {
        i++;
      }
    }
    return positions;
  }

  if (!Array.isArray(pattern) || pattern.length === 0) {
    throw new RangeError('SequencePosition: array pattern must be non-empty');
  }
  const pKeys = pattern.map(stableKey);
  const lKeys = list.map(stableKey);
  const plen = pKeys.length;
  let i = 0;
  while (i <= lKeys.length - plen) {
    let ok = true;
    for (let j = 0; j < plen; j++) {
      if (lKeys[i + j] !== pKeys[j]) {
        ok = false;
        break;
      }
    }
    if (ok) {
      positions.push([i + shift, i + plen - 1 + shift]);
      i = overlaps ? i + 1 : i + plen;
    } else {
      i++;
    }
  }
  return positions;
}

/**
 * Extract all contiguous subsequences matching `pattern` (Wolfram `SequenceCases`).
 *
 * @param list - Target array or string
 * @param pattern - Subsequence array/string, `RegExp` / `RegularExpressionObject`, or window predicate
 * @param opts - Optional `{ overlaps, windowLength }`
 * @returns Array of matched substrings or subarrays
 */
export function SequenceCases(
  list: string,
  pattern: string | RegExp | RegularExpressionObject,
  opts?: SequenceMatchOptions
): string[];
export function SequenceCases<T>(
  list: readonly T[],
  pattern: readonly T[] | ((window: readonly T[]) => boolean),
  opts?: SequenceMatchOptions
): T[][];
export function SequenceCases<T>(
  list: string | readonly T[],
  pattern:
    string | readonly T[] | RegExp | RegularExpressionObject | ((window: readonly T[]) => boolean),
  opts?: SequenceMatchOptions
): string[] | T[][] {
  const pos = SequencePosition(list, pattern, { ...opts, oneBased: false });
  if (typeof list === 'string') {
    return pos.map(([s, e]) => list.slice(s, e + 1));
  }
  return pos.map(([s, e]) => list.slice(s, e + 1));
}

// ============================================================================
// Row 74: ServiceExecute (Wolfram browser-safe local service dispatcher)
// ============================================================================

/** Service handler callback for {@link ServiceExecute}. */
export type ServiceHandler = (
  request: string,
  params: Readonly<Record<string, unknown>>
) => unknown;

/**
 * Execute a named request against a service descriptor or built-in deterministic local service
 * (Wolfram `ServiceExecute`).
 *
 * Browser-safe: performs no network or filesystem I/O. Accepts either a custom service object
 * `{ name, execute }` or built-in service `'Statistics'` (`'Summary'`, `'Quantiles'`).
 *
 * @param service - Service name (`'Statistics'`) or `{ name, execute }` service descriptor
 * @param request - Operation name to invoke on the service
 * @param params - Optional parameters object
 * @returns Service response value
 */
export function ServiceExecute(
  service: string | { name: string; execute: ServiceHandler },
  request: string,
  params: Readonly<Record<string, unknown>> = {}
): unknown {
  if (typeof request !== 'string' || request.length === 0) {
    throw new TypeError('ServiceExecute: request must be a non-empty string');
  }
  if (!isPlainObject(params)) {
    throw new TypeError('ServiceExecute: params must be a plain object');
  }
  if (isPlainObject(service) && typeof service.execute === 'function') {
    return service.execute(request, params);
  }
  if (service === 'Statistics') {
    const raw = params.data;
    if (!Array.isArray(raw) && !(raw instanceof Float64Array)) {
      throw new TypeError('ServiceExecute(Statistics): params.data must be a numeric array');
    }
    const vals = numberVector('ServiceExecute data', raw);
    if (vals.length === 0)
      throw new RangeError('ServiceExecute(Statistics): data must be non-empty');
    if (request === 'Summary') {
      const s = vals.slice().sort((a, b) => a - b);
      const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
      const mid = s.length >> 1;
      const median = s.length % 2 === 1 ? s[mid] : 0.5 * (s[mid - 1] + s[mid]);
      return { count: vals.length, min: s[0], max: s[s.length - 1], mean, median };
    }
    if (request === 'DistinctCount') {
      return CountDistinct(vals);
    }
    throw new TypeError(`ServiceExecute(Statistics): unknown request "${request}"`);
  }
  throw new TypeError(`ServiceExecute: unknown or unsupported service "${String(service)}"`);
}

// ============================================================================
// Row 77: SmithWatermanSimilarity (Wolfram local sequence alignment)
// ============================================================================

/** Options for {@link SmithWatermanSimilarity}. */
export interface SmithWatermanOptions {
  /** Score for matching elements (default `1`). */
  matchScore?: number;
  /** Penalty/score for mismatched elements (default `-1`). */
  mismatchScore?: number;
  /** Linear gap penalty (default `-1`, should be negative). */
  gapPenalty?: number;
  /** If `true`, return full alignment traceback object instead of scalar score. */
  returnAlignment?: boolean;
}

/** Detailed Smith-Waterman alignment result when `{ returnAlignment: true }`. */
export interface SmithWatermanAlignment {
  score: number;
  startA: number;
  endA: number;
  startB: number;
  endB: number;
  alignA: (string | unknown)[];
  alignB: (string | unknown)[];
}

/**
 * Smith-Waterman local sequence alignment similarity score (Wolfram `SmithWatermanSimilarity`).
 *
 * @param a - First string or sequence array
 * @param b - Second string or sequence array
 * @param opts - Optional `{ matchScore, mismatchScore, gapPenalty, returnAlignment }`
 * @returns Optimal local alignment score (or {@link SmithWatermanAlignment} when `returnAlignment: true`)
 */
export function SmithWatermanSimilarity(
  a: string | readonly unknown[],
  b: string | readonly unknown[],
  opts?: SmithWatermanOptions & { returnAlignment?: false }
): number;
export function SmithWatermanSimilarity(
  a: string | readonly unknown[],
  b: string | readonly unknown[],
  opts: SmithWatermanOptions & { returnAlignment: true }
): SmithWatermanAlignment;
export function SmithWatermanSimilarity(
  a: string | readonly unknown[],
  b: string | readonly unknown[],
  opts?: SmithWatermanOptions
): number | SmithWatermanAlignment {
  const isStr = typeof a === 'string' && typeof b === 'string';
  if (!isStr && (!Array.isArray(a) || !Array.isArray(b))) {
    throw new TypeError('SmithWatermanSimilarity: inputs must both be strings or both be arrays');
  }
  const matchScore = opts?.matchScore ?? 1;
  const mismatchScore = opts?.mismatchScore ?? -1;
  const gapPenalty = opts?.gapPenalty ?? -1;
  const returnAlignment = opts?.returnAlignment ?? false;

  const seqA: readonly unknown[] = isStr ? Array.from(a) : (a as readonly unknown[]);
  const seqB: readonly unknown[] = isStr ? Array.from(b) : (b as readonly unknown[]);
  const m = seqA.length;
  const n = seqB.length;
  const keysA = seqA.map(stableKey);
  const keysB = seqB.map(stableKey);

  const H = Array.from({ length: m + 1 }, () => new Float64Array(n + 1));
  let bestScore = 0;
  let bestI = 0;
  let bestJ = 0;

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const sub = keysA[i - 1] === keysB[j - 1] ? matchScore : mismatchScore;
      const diag = H[i - 1][j - 1] + sub;
      const up = H[i - 1][j] + gapPenalty;
      const left = H[i][j - 1] + gapPenalty;
      const val = Math.max(0, diag, up, left);
      H[i][j] = val;
      if (val > bestScore) {
        bestScore = val;
        bestI = i;
        bestJ = j;
      }
    }
  }

  if (!returnAlignment) return bestScore;

  const alignA: unknown[] = [];
  const alignB: unknown[] = [];
  let i = bestI;
  let j = bestJ;
  while (i > 0 && j > 0 && H[i][j] > 0) {
    const sub = keysA[i - 1] === keysB[j - 1] ? matchScore : mismatchScore;
    if (Math.abs(H[i][j] - (H[i - 1][j - 1] + sub)) < 1e-12) {
      alignA.push(seqA[i - 1]);
      alignB.push(seqB[j - 1]);
      i--;
      j--;
    } else if (Math.abs(H[i][j] - (H[i - 1][j] + gapPenalty)) < 1e-12) {
      alignA.push(seqA[i - 1]);
      alignB.push(null);
      i--;
    } else {
      alignA.push(null);
      alignB.push(seqB[j - 1]);
      j--;
    }
  }
  alignA.reverse();
  alignB.reverse();
  return {
    score: bestScore,
    startA: i,
    endA: bestI,
    startB: j,
    endB: bestJ,
    alignA,
    alignB,
  };
}
