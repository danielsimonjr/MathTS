/**
 * Deterministic seeded random graph generators and named graph families (#1659):
 * - {@link randomGraph} (Erdős–Rényi G(n,m), Bernoulli G(n,p), Barabási–Albert, Watts–Strogatz)
 * - {@link buckyballGraph} (truncated icosahedron C_60)
 * - {@link butterflyGraph} (base-b order-n butterfly network)
 * - {@link cayleyGraph} (cyclic, dihedral, symmetric, abelian, permutation, or custom finite group)
 * - {@link circulantGraph}
 * - {@link completeGraph} (complete K_n and complete multipartite K_{n1,n2,...})
 * - {@link completeKaryTree}
 * - {@link cycleGraph}
 * - {@link deBruijnGraph}
 *
 * @packageDocumentation
 */

import { createSeededRng, type SeededRng } from '@danielsimonjr/mathts-core';
import { assertAllocSize } from '../../shared/limits.js';
import { Digraph, Graph } from './graph-object.js';
import {
  assertGraphFiniteNumber,
  assertGraphNonNegativeInt,
  assertGraphPositiveInt,
  type GraphEdge,
  type GraphNode,
} from './types.js';

const DEFAULT_MAX_GROUP_ORDER = 10_000;

// =============================================================================
// randomGraph (Mathematica `RandomGraph`)
// =============================================================================

/** Distribution / model specification for {@link randomGraph}. */
export type RandomGraphSpec =
  | {
      /** Uniform Erdős–Rényi `G(n, m)` model (exactly `m` distinct edges). */
      readonly model?: 'erdosRenyi';
      /** Number of vertices. */
      readonly n: number;
      /** Exact number of edges. */
      readonly m: number;
    }
  | {
      /** Gilbert / Bernoulli `G(n, p)` model (each edge included independently with probability `p`). */
      readonly model: 'bernoulli';
      /** Number of vertices. */
      readonly n: number;
      /** Edge probability in `[0, 1]`. */
      readonly p: number;
    }
  | {
      /** Barabási–Albert preferential attachment model. */
      readonly model: 'barabasiAlbert';
      /** Final number of vertices (`n >= m + 1`). */
      readonly n: number;
      /** Edges attached by each arriving vertex (`1 <= m < n`). */
      readonly m: number;
    }
  | {
      /** Watts–Strogatz small-world model. */
      readonly model: 'wattsStrogatz';
      /** Number of vertices. */
      readonly n: number;
      /** Initial even ring-lattice degree (`0 <= k < n`, `k` even). */
      readonly k: number;
      /** Edge rewiring probability in `[0, 1]`. */
      readonly p: number;
    };

/** Options for {@link randomGraph}. */
export interface RandomGraphOptions {
  /** Generate a directed {@link Digraph} instead of an undirected {@link Graph}. Default `false`. */
  readonly directed?: boolean;
  /** Deterministic seed passed to `createSeededRng` (default `0`). */
  readonly seed?: number | string;
  /** Explicit seeded RNG instance (takes precedence over `seed`). */
  readonly rng?: SeededRng;
}

function makeNodes(n: number): GraphNode[] {
  return Array.from({ length: n }, (_, id) => ({ id }));
}

function erdosRenyiGNM(n: number, m: number, directed: boolean, rng: SeededRng): Graph {
  assertGraphNonNegativeInt('randomGraph', 'n', n);
  assertGraphNonNegativeInt('randomGraph', 'm', m);
  const maxEdges = directed ? n * (n - 1) : (n * (n - 1)) / 2;
  if (m > maxEdges) {
    throw new RangeError(
      `randomGraph: m (${m}) exceeds maximum simple edges (${maxEdges}) for n=${n}`
    );
  }
  assertAllocSize('randomGraph', [n]);
  assertAllocSize('randomGraph', [m]);

  const edges: GraphEdge[] = [];
  if (m === 0) {
    return directed ? new Digraph(makeNodes(n), edges) : new Graph(makeNodes(n), edges, false);
  }

  // Sparse rejection sampling when density < 0.5; full pool partial Fisher-Yates otherwise
  if (m * 2 < maxEdges) {
    const chosen = new Set<string>();
    while (edges.length < m) {
      const u = Math.floor(rng.next() * n);
      let v = Math.floor(rng.next() * (n - 1));
      if (v >= u) v++;
      const a = !directed && u > v ? v : u;
      const b = !directed && u > v ? u : v;
      const key = `${a}:${b}`;
      if (!chosen.has(key)) {
        chosen.add(key);
        edges.push({ from: a, to: b, weight: 1 });
      }
    }
  } else {
    assertAllocSize('randomGraph', [maxEdges]);
    const pool: Array<[number, number]> = [];
    for (let i = 0; i < n; i++) {
      const startJ = directed ? 0 : i + 1;
      for (let j = startJ; j < n; j++) {
        if (i !== j) pool.push([i, j]);
      }
    }
    for (let i = 0; i < m; i++) {
      const pick = i + Math.floor(rng.next() * (pool.length - i));
      const tmp = pool[i];
      pool[i] = pool[pick];
      pool[pick] = tmp;
      edges.push({ from: pool[i][0], to: pool[i][1], weight: 1 });
    }
  }

  return directed ? new Digraph(makeNodes(n), edges) : new Graph(makeNodes(n), edges, false);
}

function bernoulliGNP(n: number, p: number, directed: boolean, rng: SeededRng): Graph {
  assertGraphNonNegativeInt('randomGraph', 'n', n);
  assertGraphFiniteNumber('randomGraph', 'p', p);
  if (p < 0 || p > 1) {
    throw new RangeError('randomGraph: probability p must be in [0, 1]');
  }
  assertAllocSize('randomGraph', [n, n]);
  const edges: GraphEdge[] = [];
  for (let i = 0; i < n; i++) {
    const startJ = directed ? 0 : i + 1;
    for (let j = startJ; j < n; j++) {
      if (i !== j && rng.next() < p) {
        edges.push({ from: i, to: j, weight: 1 });
      }
    }
  }
  return directed ? new Digraph(makeNodes(n), edges) : new Graph(makeNodes(n), edges, false);
}

function barabasiAlbertGraph(n: number, m: number, rng: SeededRng): Graph {
  assertGraphPositiveInt('randomGraph', 'n', n);
  assertGraphPositiveInt('randomGraph', 'm', m);
  if (m >= n) {
    throw new RangeError(`randomGraph: barabasiAlbert requires 1 <= m < n (got m=${m}, n=${n})`);
  }
  assertAllocSize('randomGraph', [n]);

  // Start with a complete graph on m + 1 vertices (or star on m + 1)
  const edges: GraphEdge[] = [];
  const repeatedNodes: number[] = [];
  const m0 = m + 1;
  for (let i = 0; i < m0; i++) {
    for (let j = i + 1; j < m0; j++) {
      edges.push({ from: i, to: j, weight: 1 });
      repeatedNodes.push(i, j);
    }
  }

  for (let newNode = m0; newNode < n; newNode++) {
    const targets = new Set<number>();
    while (targets.size < m) {
      const candidate = repeatedNodes[Math.floor(rng.next() * repeatedNodes.length)];
      targets.add(candidate);
    }
    for (const t of targets) {
      edges.push({ from: t, to: newNode, weight: 1 });
      repeatedNodes.push(t, newNode);
    }
  }

  return new Graph(makeNodes(n), edges, false);
}

function wattsStrogatzGraph(n: number, k: number, p: number, rng: SeededRng): Graph {
  assertGraphPositiveInt('randomGraph', 'n', n);
  assertGraphNonNegativeInt('randomGraph', 'k', k);
  assertGraphFiniteNumber('randomGraph', 'p', p);
  if (k >= n || k % 2 !== 0) {
    throw new RangeError(
      `randomGraph: wattsStrogatz requires even k with 0 <= k < n (got k=${k}, n=${n})`
    );
  }
  if (p < 0 || p > 1) {
    throw new RangeError('randomGraph: rewiring probability p must be in [0, 1]');
  }
  assertAllocSize('randomGraph', [n]);

  const half = k / 2;
  const edgeSet = new Set<string>();
  const keyOf = (a: number, b: number): string => (a < b ? `${a}:${b}` : `${b}:${a}`);

  for (let u = 0; u < n; u++) {
    for (let d = 1; d <= half; d++) {
      const v = (u + d) % n;
      edgeSet.add(keyOf(u, v));
    }
  }

  for (let d = 1; d <= half; d++) {
    for (let u = 0; u < n; u++) {
      const v = (u + d) % n;
      const oldKey = keyOf(u, v);
      if (!edgeSet.has(oldKey)) continue;
      if (rng.next() < p) {
        // Find all available non-neighbor targets of u
        const avail: number[] = [];
        for (let w = 0; w < n; w++) {
          if (w !== u && !edgeSet.has(keyOf(u, w))) avail.push(w);
        }
        if (avail.length > 0) {
          const w = avail[Math.floor(rng.next() * avail.length)];
          edgeSet.delete(oldKey);
          edgeSet.add(keyOf(u, w));
        }
      }
    }
  }

  const edges: GraphEdge[] = [];
  for (const key of edgeSet) {
    const sep = key.indexOf(':');
    edges.push({ from: Number(key.slice(0, sep)), to: Number(key.slice(sep + 1)), weight: 1 });
  }
  return new Graph(makeNodes(n), edges, false);
}

/**
 * Generate a deterministic seeded random graph (Mathematica `RandomGraph`).
 *
 * Uses `@danielsimonjr/mathts-core`'s `createSeededRng` (never `Math.random()`).
 *
 * Call forms:
 * - `randomGraph(n, m[, options])` — Erdős–Rényi `G(n, m)`
 * - `randomGraph({ model: 'erdosRenyi', n, m }[, options])`
 * - `randomGraph({ model: 'bernoulli', n, p }[, options])`
 * - `randomGraph({ model: 'barabasiAlbert', n, m }[, options])`
 * - `randomGraph({ model: 'wattsStrogatz', n, k, p }[, options])`
 */
export function randomGraph(n: number, m: number, options?: RandomGraphOptions): Graph;
export function randomGraph(spec: RandomGraphSpec, options?: RandomGraphOptions): Graph;
export function randomGraph(
  nOrSpec: number | RandomGraphSpec,
  mOrOptions?: number | RandomGraphOptions,
  maybeOptions?: RandomGraphOptions
): Graph {
  if (typeof nOrSpec === 'number') {
    if (typeof mOrOptions !== 'number') {
      throw new TypeError('randomGraph: expected (n, m, options?) or (spec, options?)');
    }
    const opts = maybeOptions ?? {};
    const rng = opts.rng ?? createSeededRng(opts.seed ?? 0);
    return erdosRenyiGNM(nOrSpec, mOrOptions, opts.directed ?? false, rng);
  }

  if (typeof nOrSpec !== 'object' || nOrSpec === null) {
    throw new TypeError('randomGraph: expected (n, m, options?) or a RandomGraphSpec object');
  }

  const opts = (mOrOptions as RandomGraphOptions | undefined) ?? {};
  const rng = opts.rng ?? createSeededRng(opts.seed ?? 0);
  const directed = opts.directed ?? false;
  const spec = nOrSpec;
  const model = spec.model ?? 'erdosRenyi';

  switch (model) {
    case 'erdosRenyi':
      return erdosRenyiGNM(spec.n, (spec as { m: number }).m, directed, rng);
    case 'bernoulli':
      return bernoulliGNP(spec.n, (spec as { p: number }).p, directed, rng);
    case 'barabasiAlbert':
      return barabasiAlbertGraph(spec.n, (spec as { m: number }).m, rng);
    case 'wattsStrogatz':
      return wattsStrogatzGraph(spec.n, (spec as { k: number }).k, (spec as { p: number }).p, rng);
    default:
      throw new TypeError(`randomGraph: unknown model "${String(model)}"`);
  }
}

// =============================================================================
// Named Graph Families (Mathematica parity)
// =============================================================================

/**
 * Construct the Buckyball graph (truncated icosahedron $C_{60}$, Mathematica
 * `BuckyballGraph`): 60 vertices, 90 edges, 3-regular, planar, Hamiltonian,
 * diameter 9.
 *
 * Each vertex stores its exact 3D truncated-icosahedron coordinates (edge
 * length 2) in `node.attributes.coordinates`.
 *
 * @returns Undirected 60-vertex Buckyball {@link Graph}
 */
export function buckyballGraph(): Graph {
  const phi = (1 + Math.sqrt(5)) / 2;
  const pts: Array<[number, number, number]> = [];
  const addEven = (x: number, y: number, z: number): void => {
    pts.push([x, y, z], [y, z, x], [z, x, y]);
  };

  for (const s1 of [-1, 1]) {
    for (const s2 of [-1, 1]) {
      addEven(0, s1 * 1, s2 * 3 * phi);
    }
  }
  for (const s1 of [-1, 1]) {
    for (const s2 of [-1, 1]) {
      for (const s3 of [-1, 1]) {
        addEven(s1 * 1, s2 * (2 + phi), s3 * 2 * phi);
        addEven(s1 * phi, s2 * 2, s3 * (2 * phi + 1));
      }
    }
  }

  const nodes: GraphNode[] = pts.map((coords, id) => ({
    id,
    attributes: { coordinates: coords },
  }));
  const edges: GraphEdge[] = [];
  for (let i = 0; i < pts.length; i++) {
    const [x1, y1, z1] = pts[i];
    for (let j = i + 1; j < pts.length; j++) {
      const dx = x1 - pts[j][0];
      const dy = y1 - pts[j][1];
      const dz = z1 - pts[j][2];
      const d2 = dx * dx + dy * dy + dz * dz;
      if (Math.abs(d2 - 4) < 1e-6) {
        edges.push({ from: i, to: j, weight: 1 });
      }
    }
  }
  return new Graph(nodes, edges, false);
}

/** Options shared by deterministic graph family constructors. */
export interface FamilyGraphOptions {
  /** Create a directed {@link Digraph} instead of an undirected {@link Graph}. Default `false`. */
  readonly directed?: boolean;
}

/**
 * Construct the base-`base` order-`n` butterfly network (Mathematica
 * `ButterflyGraph[n]` / `ButterflyGraph[n, b]`).
 *
 * Contains `(n + 1) * base^n` vertices `(word, level)` and `n * base^(n + 1)`
 * edges connecting `(w, i)` to `(w', i + 1)` whenever `w` and `w'` agree on all
 * digits except possibly digit `i`.
 *
 * @param n - Butterfly order (`n >= 1`)
 * @param base - Radix `b >= 2` (default `2`)
 * @param options - Optional `{ directed }`
 * @returns Constructed {@link Graph} or {@link Digraph}
 */
export function butterflyGraph(
  n: number,
  base: number = 2,
  options: FamilyGraphOptions = {}
): Graph {
  assertGraphPositiveInt('butterflyGraph', 'n', n);
  assertGraphPositiveInt('butterflyGraph', 'base', base);
  if (base < 2) {
    throw new RangeError('butterflyGraph: base must be an integer >= 2');
  }
  const rowsPerLevel = Math.pow(base, n);
  const numVertices = (n + 1) * rowsPerLevel;
  const numEdgesEst = n * rowsPerLevel * base;
  if (!Number.isSafeInteger(numVertices) || !Number.isSafeInteger(numEdgesEst)) {
    throw new RangeError(
      `butterflyGraph: size exceeds safe integer range for n=${n}, base=${base}`
    );
  }
  assertAllocSize('butterflyGraph', [numVertices]);
  assertAllocSize('butterflyGraph', [numEdgesEst]);

  const directed = options.directed ?? false;
  const decodeDigits = (w: number): number[] => {
    const digits = new Array<number>(n);
    let tmp = w;
    for (let pos = n - 1; pos >= 0; pos--) {
      digits[pos] = tmp % base;
      tmp = Math.floor(tmp / base);
    }
    return digits;
  };
  const encodeDigits = (digits: readonly number[]): number => {
    let acc = 0;
    for (let pos = 0; pos < n; pos++) acc = acc * base + digits[pos];
    return acc;
  };

  const nodes: GraphNode[] = new Array(numVertices);
  for (let level = 0; level <= n; level++) {
    for (let w = 0; w < rowsPerLevel; w++) {
      const id = level * rowsPerLevel + w;
      const wordStr = decodeDigits(w).join('');
      nodes[id] = {
        id,
        name: `${wordStr}:${level}`,
        attributes: { word: wordStr, level },
      };
    }
  }

  const edges: GraphEdge[] = [];
  for (let level = 0; level < n; level++) {
    for (let w = 0; w < rowsPerLevel; w++) {
      const from = level * rowsPerLevel + w;
      const digits = decodeDigits(w);
      for (let d = 0; d < base; d++) {
        digits[level] = d;
        const w2 = encodeDigits(digits);
        const to = (level + 1) * rowsPerLevel + w2;
        edges.push({ from, to, weight: 1 });
      }
    }
  }

  return directed ? new Digraph(nodes, edges) : new Graph(nodes, edges, false);
}

/** Group specification accepted by {@link cayleyGraph}. */
export type CayleyGroupSpec =
  | { readonly group: 'cyclic'; readonly n: number }
  | { readonly group: 'dihedral'; readonly n: number }
  | { readonly group: 'symmetric'; readonly n: number }
  | { readonly group: 'abelian'; readonly orders: readonly number[] }
  | {
      /** 0-based permutations of `0..degree-1` generating a finite permutation group. */
      readonly generators: readonly (readonly number[])[];
      /** Safety cap on generated group order (default `10_000`). */
      readonly maxOrder?: number;
    };

/** Options for {@link cayleyGraph}. */
export interface CayleyGraphOptions {
  /** Directed Cayley graph (`true` by default, matching Mathematica `CayleyGraph`). */
  readonly directed?: boolean;
}

function composePerm(a: readonly number[], b: readonly number[]): number[] {
  // Right-action composition: (a * b)[i] = b[a[i]]
  const d = a.length;
  const out = new Array<number>(d);
  for (let i = 0; i < d; i++) out[i] = b[a[i]];
  return out;
}

function validatePermutation(fn: string, perm: readonly number[], degree: number): void {
  if (!Array.isArray(perm) || perm.length !== degree) {
    throw new RangeError(`${fn}: every generator permutation must have length ${degree}`);
  }
  const seen = new Uint8Array(degree);
  for (const x of perm) {
    if (!Number.isSafeInteger(x) || x < 0 || x >= degree || seen[x]) {
      throw new RangeError(`${fn}: invalid permutation generator [${perm.join(', ')}]`);
    }
    seen[x] = 1;
  }
}

/**
 * Construct the Cayley graph of a finite group (Mathematica `CayleyGraph`).
 *
 * Accepts named finite groups (`cyclic`, `dihedral`, `symmetric`, `abelian`)
 * or arbitrary permutation group generators (`{ generators }`). Vertices are
 * labeled by group elements and edges carry `attributes.generator`.
 *
 * @param spec - Finite group specification or permutation generators
 * @param options - Optional `{ directed }` (default `true`, matching Mathematica)
 * @returns Constructed {@link Digraph} (default) or undirected {@link Graph}
 */
export function cayleyGraph(spec: CayleyGroupSpec, options: CayleyGraphOptions = {}): Graph {
  if (typeof spec !== 'object' || spec === null) {
    throw new TypeError('cayleyGraph: expected a group specification object');
  }
  const directed = options.directed ?? true;

  if ('group' in spec) {
    if (spec.group === 'cyclic') {
      assertGraphPositiveInt('cayleyGraph', 'n', spec.n);
      assertAllocSize('cayleyGraph', [spec.n]);
      const nodes: GraphNode[] = Array.from({ length: spec.n }, (_, id) => ({
        id,
        name: String(id),
        attributes: { element: id },
      }));
      const edges: GraphEdge[] = [];
      for (let i = 0; i < spec.n; i++) {
        edges.push({ from: i, to: (i + 1) % spec.n, weight: 1, attributes: { generator: 0 } });
      }
      return directed ? new Digraph(nodes, edges) : new Graph(nodes, edges, false);
    }

    if (spec.group === 'dihedral') {
      assertGraphPositiveInt('cayleyGraph', 'n', spec.n);
      if (spec.n < 2) {
        throw new RangeError('cayleyGraph: dihedral group requires n >= 2');
      }
      const order = 2 * spec.n;
      assertAllocSize('cayleyGraph', [order]);
      // Elements: r^k (0..n-1), s*r^k (n..2n-1); generators: r (idx 0), s (idx 1)
      const nodes: GraphNode[] = [];
      for (let k = 0; k < spec.n; k++) {
        nodes.push({ id: k, name: `r^${k}`, attributes: { element: `r^${k}` } });
      }
      for (let k = 0; k < spec.n; k++) {
        nodes.push({ id: spec.n + k, name: `s*r^${k}`, attributes: { element: `s*r^${k}` } });
      }
      const edges: GraphEdge[] = [];
      for (let k = 0; k < spec.n; k++) {
        // Right multiply by r: (r^k)*r = r^(k+1), (s*r^k)*r = s*r^(k+1)
        edges.push({ from: k, to: (k + 1) % spec.n, weight: 1, attributes: { generator: 0 } });
        edges.push({
          from: spec.n + k,
          to: spec.n + ((k + 1) % spec.n),
          weight: 1,
          attributes: { generator: 0 },
        });
        // Right multiply by s: (r^k)*s = s*r^(-k), (s*r^k)*s = r^(-k)
        const negK = (spec.n - k) % spec.n;
        edges.push({ from: k, to: spec.n + negK, weight: 1, attributes: { generator: 1 } });
        if (directed) {
          edges.push({ from: spec.n + k, to: negK, weight: 1, attributes: { generator: 1 } });
        }
      }
      return directed ? new Digraph(nodes, edges) : new Graph(nodes, edges, false);
    }

    if (spec.group === 'abelian') {
      const orders = spec.orders;
      if (!Array.isArray(orders) || orders.length === 0) {
        throw new TypeError(
          'cayleyGraph: abelian orders must be a non-empty array of positive integers'
        );
      }
      let total = 1;
      for (let i = 0; i < orders.length; i++) {
        assertGraphPositiveInt('cayleyGraph', `orders[${i}]`, orders[i]);
        total *= orders[i];
        if (!Number.isSafeInteger(total) || total > DEFAULT_MAX_GROUP_ORDER) {
          throw new RangeError(
            `cayleyGraph: abelian group order exceeds cap (${DEFAULT_MAX_GROUP_ORDER})`
          );
        }
      }
      const d = orders.length;
      const strides = new Array<number>(d).fill(1);
      for (let i = d - 2; i >= 0; i--) strides[i] = strides[i + 1] * orders[i + 1];

      const decode = (idx: number): number[] => {
        const tuple = new Array<number>(d);
        let rem = idx;
        for (let i = 0; i < d; i++) {
          tuple[i] = Math.floor(rem / strides[i]);
          rem %= strides[i];
        }
        return tuple;
      };

      const nodes: GraphNode[] = Array.from({ length: total }, (_, id) => {
        const tuple = decode(id);
        return { id, name: `(${tuple.join(',')})`, attributes: { element: tuple } };
      });
      const edges: GraphEdge[] = [];
      for (let id = 0; id < total; id++) {
        const tuple = decode(id);
        for (let g = 0; g < d; g++) {
          const next = tuple.slice();
          next[g] = (next[g] + 1) % orders[g];
          let to = 0;
          for (let i = 0; i < d; i++) to += next[i] * strides[i];
          edges.push({ from: id, to, weight: 1, attributes: { generator: g } });
        }
      }
      return directed ? new Digraph(nodes, edges) : new Graph(nodes, edges, false);
    }

    if (spec.group === 'symmetric') {
      assertGraphPositiveInt('cayleyGraph', 'n', spec.n);
      if (spec.n > 7) {
        throw new RangeError('cayleyGraph: symmetric group S_n capped at n <= 7 (5040 vertices)');
      }
      if (spec.n === 1) {
        return directed
          ? new Digraph([{ id: 0, name: '0', attributes: { element: [0] } }], [])
          : new Graph([{ id: 0, name: '0', attributes: { element: [0] } }], [], false);
      }
      // Standard generators for S_n: transposition (0 1) and n-cycle (0 1 ... n-1)
      const swap = Array.from({ length: spec.n }, (_, i) => (i === 0 ? 1 : i === 1 ? 0 : i));
      const cycle = Array.from({ length: spec.n }, (_, i) => (i + 1) % spec.n);
      const gens = spec.n === 2 ? [swap] : [swap, cycle];
      return cayleyGraph({ generators: gens }, options);
    }

    throw new TypeError('cayleyGraph: unsupported named group');
  }

  // Arbitrary permutation group closure via BFS from identity
  const gens = spec.generators;
  if (!Array.isArray(gens) || gens.length === 0) {
    throw new TypeError('cayleyGraph: generators must be a non-empty array of permutations');
  }
  const degree = gens[0].length;
  if (degree === 0) {
    throw new RangeError('cayleyGraph: permutation degree must be >= 1');
  }
  for (const g of gens) validatePermutation('cayleyGraph', g, degree);
  const maxOrder = spec.maxOrder ?? DEFAULT_MAX_GROUP_ORDER;
  assertGraphPositiveInt('cayleyGraph', 'maxOrder', maxOrder);

  const identity = Array.from({ length: degree }, (_, i) => i);
  const keyOf = (p: readonly number[]): string => p.join(',');
  const elements: number[][] = [identity];
  const elemToId = new Map<string, number>([[keyOf(identity), 0]]);
  const rawEdges: Array<{ from: number; to: number; generator: number }> = [];

  for (let head = 0; head < elements.length; head++) {
    const cur = elements[head];
    for (let gi = 0; gi < gens.length; gi++) {
      const next = composePerm(cur, gens[gi]);
      const k = keyOf(next);
      let toId = elemToId.get(k);
      if (toId === undefined) {
        if (elements.length >= maxOrder) {
          throw new RangeError(
            `cayleyGraph: generated group order exceeded maxOrder (${maxOrder})`
          );
        }
        toId = elements.length;
        elements.push(next);
        elemToId.set(k, toId);
      }
      rawEdges.push({ from: head, to: toId, generator: gi });
    }
  }

  const nodes: GraphNode[] = elements.map((el, id) => ({
    id,
    name: `[${el.join(',')}]`,
    attributes: { element: el },
  }));

  if (directed) {
    const edges: GraphEdge[] = rawEdges.map((e) => ({
      from: e.from,
      to: e.to,
      weight: 1,
      attributes: { generator: e.generator },
    }));
    return new Digraph(nodes, edges);
  }

  // Deduplicate undirected pairs
  const seenUndir = new Set<string>();
  const edges: GraphEdge[] = [];
  for (const e of rawEdges) {
    const a = Math.min(e.from, e.to);
    const b = Math.max(e.from, e.to);
    const k = `${a}:${b}`;
    if (!seenUndir.has(k)) {
      seenUndir.add(k);
      edges.push({ from: a, to: b, weight: 1, attributes: { generator: e.generator } });
    }
  }
  return new Graph(nodes, edges, false);
}

/**
 * Construct a circulant graph $C_n(j_1, j_2, \dots)$ (Mathematica
 * `CirculantGraph[n, jumps]`).
 *
 * Connects each vertex `i` to `(i + j) mod n` (and `(i - j) mod n` for
 * undirected graphs) for every jump `j`, deduplicating parallel edges.
 *
 * @param n - Number of vertices (`>= 0`)
 * @param jumps - Array of integer jump offsets (or a single integer jump)
 * @param options - Optional `{ directed }`
 * @returns Constructed {@link Graph} or {@link Digraph}
 */
export function circulantGraph(
  n: number,
  jumps: number | readonly number[],
  options: FamilyGraphOptions = {}
): Graph {
  assertGraphNonNegativeInt('circulantGraph', 'n', n);
  assertAllocSize('circulantGraph', [n]);
  const directed = options.directed ?? false;
  const jumpList = Array.isArray(jumps) ? jumps : [jumps];
  for (let i = 0; i < jumpList.length; i++) {
    if (typeof jumpList[i] !== 'number' || !Number.isSafeInteger(jumpList[i])) {
      throw new RangeError(`circulantGraph: jumps[${i}] must be an integer`);
    }
  }

  const nodes = makeNodes(n);
  if (n === 0) {
    return directed ? new Digraph(nodes, []) : new Graph(nodes, [], false);
  }

  const seen = new Set<string>();
  const edges: GraphEdge[] = [];
  for (let i = 0; i < n; i++) {
    for (const rawJump of jumpList) {
      const j = ((rawJump % n) + n) % n;
      if (j === 0) continue;
      const to = (i + j) % n;
      const a = !directed && i > to ? to : i;
      const b = !directed && i > to ? i : to;
      const key = `${a}:${b}`;
      if (!seen.has(key)) {
        seen.add(key);
        edges.push({ from: a, to: b, weight: 1 });
      }
    }
  }

  return directed ? new Digraph(nodes, edges) : new Graph(nodes, edges, false);
}

/**
 * Construct a complete graph $K_n$ or complete multipartite graph
 * $K_{n_1, n_2, \dots, n_r}$ (Mathematica `CompleteGraph[n]` /
 * `CompleteGraph[{n1, n2, ...}]`).
 *
 * @param nOrParts - Vertex count `n`, or array of partition sizes `[n1, n2, ...]`
 * @param options - Optional `{ directed }`
 * @returns Constructed {@link Graph} or {@link Digraph}
 */
export function completeGraph(
  nOrParts: number | readonly number[],
  options: FamilyGraphOptions = {}
): Graph {
  const directed = options.directed ?? false;

  if (typeof nOrParts === 'number') {
    assertGraphNonNegativeInt('completeGraph', 'n', nOrParts);
    const n = nOrParts;
    assertAllocSize('completeGraph', [n, n]);
    const nodes = makeNodes(n);
    const edges: GraphEdge[] = [];
    for (let i = 0; i < n; i++) {
      const startJ = directed ? 0 : i + 1;
      for (let j = startJ; j < n; j++) {
        if (i !== j) edges.push({ from: i, to: j, weight: 1 });
      }
    }
    return directed ? new Digraph(nodes, edges) : new Graph(nodes, edges, false);
  }

  if (!Array.isArray(nOrParts)) {
    throw new TypeError('completeGraph: expected a vertex count or array of partition sizes');
  }
  const parts = nOrParts;
  let total = 0;
  for (let i = 0; i < parts.length; i++) {
    assertGraphNonNegativeInt('completeGraph', `parts[${i}]`, parts[i]);
    total += parts[i];
  }
  assertAllocSize('completeGraph', [total, total]);

  const partOf = new Int32Array(total);
  let offset = 0;
  for (let p = 0; p < parts.length; p++) {
    for (let k = 0; k < parts[p]; k++) {
      partOf[offset++] = p;
    }
  }

  const nodes: GraphNode[] = Array.from({ length: total }, (_, id) => ({
    id,
    attributes: { partition: partOf[id] },
  }));
  const edges: GraphEdge[] = [];
  for (let i = 0; i < total; i++) {
    const startJ = directed ? 0 : i + 1;
    for (let j = startJ; j < total; j++) {
      if (partOf[i] !== partOf[j]) {
        edges.push({ from: i, to: j, weight: 1 });
      }
    }
  }
  return directed ? new Digraph(nodes, edges) : new Graph(nodes, edges, false);
}

/**
 * Construct a complete $k$-ary tree with `levels` levels (Mathematica
 * `CompleteKaryTree[n]` / `CompleteKaryTree[n, k]`).
 *
 * Has `(k^levels - 1) / (k - 1)` vertices (or `levels` vertices when `k === 1`).
 *
 * @param levels - Number of tree levels (`>= 1`)
 * @param k - Branching factor per internal node (`>= 1`, default `2` for binary tree)
 * @param options - Optional `{ directed }` (parent-to-child orientation when `true`)
 * @returns Constructed {@link Graph} or {@link Digraph}
 */
export function completeKaryTree(
  levels: number,
  k: number = 2,
  options: FamilyGraphOptions = {}
): Graph {
  assertGraphPositiveInt('completeKaryTree', 'levels', levels);
  assertGraphPositiveInt('completeKaryTree', 'k', k);
  const directed = options.directed ?? false;

  const numNodes = k === 1 ? levels : (Math.pow(k, levels) - 1) / (k - 1);
  if (!Number.isSafeInteger(numNodes)) {
    throw new RangeError(
      `completeKaryTree: vertex count overflows safe integers for levels=${levels}, k=${k}`
    );
  }
  assertAllocSize('completeKaryTree', [numNodes]);

  const nodes = makeNodes(numNodes);
  const edges: GraphEdge[] = [];
  for (let parent = 0; parent < numNodes; parent++) {
    for (let c = 1; c <= k; c++) {
      const child = k * parent + c;
      if (child >= numNodes) break;
      edges.push({ from: parent, to: child, weight: 1 });
    }
  }
  return directed ? new Digraph(nodes, edges) : new Graph(nodes, edges, false);
}

/**
 * Construct a cycle graph $C_n$ (Mathematica `CycleGraph[n]`).
 *
 * @param n - Number of vertices (`>= 0`)
 * @param options - Optional `{ directed }`
 * @returns Constructed {@link Graph} or {@link Digraph}
 */
export function cycleGraph(n: number, options: FamilyGraphOptions = {}): Graph {
  assertGraphNonNegativeInt('cycleGraph', 'n', n);
  assertAllocSize('cycleGraph', [n]);
  const directed = options.directed ?? false;
  const nodes = makeNodes(n);
  if (n === 0) {
    return directed ? new Digraph(nodes, []) : new Graph(nodes, [], false);
  }
  if (n === 1) {
    const edges: GraphEdge[] = [{ from: 0, to: 0, weight: 1 }];
    return directed ? new Digraph(nodes, edges) : new Graph(nodes, edges, false);
  }
  if (n === 2) {
    const edges: GraphEdge[] = directed
      ? [
          { from: 0, to: 1, weight: 1 },
          { from: 1, to: 0, weight: 1 },
        ]
      : [
          { from: 0, to: 1, weight: 1 },
          { from: 0, to: 1, weight: 1 },
        ];
    return directed ? new Digraph(nodes, edges) : new Graph(nodes, edges, false);
  }
  const edges: GraphEdge[] = [];
  for (let i = 0; i < n; i++) {
    edges.push({ from: i, to: (i + 1) % n, weight: 1 });
  }
  return directed ? new Digraph(nodes, edges) : new Graph(nodes, edges, false);
}

/** Options for {@link deBruijnGraph}. */
export interface DeBruijnGraphOptions {
  /**
   * Shift convention (Mathematica `DeBruijnGraph[m, n, type]`):
   * - `'leftShift'` (default): `(s_0, s_1, ..., s_{n-1}) -> (s_1, ..., s_{n-1}, c)`
   * - `'rightShift'`: `(s_0, ..., s_{n-2}, s_{n-1}) -> (c, s_0, ..., s_{n-2})`
   */
  readonly shift?: 'leftShift' | 'rightShift';
}

/**
 * Construct the $n$-dimensional De Bruijn directed graph over `m` symbols
 * (Mathematica `DeBruijnGraph[m, n]`).
 *
 * Contains $m^n$ vertices (all length-$n$ strings over the alphabet) and
 * $m^{n+1}$ directed edges, with every vertex having in-degree $m$ and
 * out-degree $m$.
 *
 * @param alphabetOrSize - Positive integer symbol count `m` or array of distinct symbol strings
 * @param n - Dimension / word length (`>= 1`)
 * @param options - Optional `{ shift: 'leftShift' | 'rightShift' }`
 * @returns Directed De Bruijn {@link Digraph}
 */
export function deBruijnGraph(
  alphabetOrSize: number | readonly string[],
  n: number,
  options: DeBruijnGraphOptions = {}
): Digraph {
  let symbols: string[];
  if (typeof alphabetOrSize === 'number') {
    assertGraphPositiveInt('deBruijnGraph', 'm', alphabetOrSize);
    symbols = Array.from({ length: alphabetOrSize }, (_, i) => String(i));
  } else if (Array.isArray(alphabetOrSize) && alphabetOrSize.length >= 1) {
    symbols = alphabetOrSize.map((s) => {
      if (typeof s !== 'string' || s.length === 0) {
        throw new TypeError('deBruijnGraph: alphabet symbols must be non-empty strings');
      }
      return s;
    });
    if (new Set(symbols).size !== symbols.length) {
      throw new RangeError('deBruijnGraph: alphabet symbols must be distinct');
    }
  } else {
    throw new TypeError('deBruijnGraph: expected positive integer m or non-empty symbol array');
  }
  assertGraphPositiveInt('deBruijnGraph', 'n', n);
  const shift = options.shift ?? 'leftShift';
  if (shift !== 'leftShift' && shift !== 'rightShift') {
    throw new TypeError(`deBruijnGraph: shift must be 'leftShift' or 'rightShift'`);
  }

  const m = symbols.length;
  const numVertices = Math.pow(m, n);
  const numEdges = numVertices * m;
  if (!Number.isSafeInteger(numVertices) || !Number.isSafeInteger(numEdges)) {
    throw new RangeError(`deBruijnGraph: size overflows safe integers for m=${m}, n=${n}`);
  }
  assertAllocSize('deBruijnGraph', [numVertices]);
  assertAllocSize('deBruijnGraph', [numEdges]);

  const highPlace = Math.pow(m, n - 1);
  const nodes: GraphNode[] = new Array(numVertices);
  for (let id = 0; id < numVertices; id++) {
    const word: string[] = new Array(n);
    let tmp = id;
    for (let pos = n - 1; pos >= 0; pos--) {
      word[pos] = symbols[tmp % m];
      tmp = Math.floor(tmp / m);
    }
    const label = word.join('');
    nodes[id] = { id, name: label, attributes: { word } };
  }

  const edges: GraphEdge[] = [];
  for (let id = 0; id < numVertices; id++) {
    for (let c = 0; c < m; c++) {
      const nextId =
        shift === 'leftShift' ? (id % highPlace) * m + c : c * highPlace + Math.floor(id / m);
      edges.push({ from: id, to: nextId, weight: 1, attributes: { symbol: symbols[c] } });
    }
  }

  return new Digraph(nodes, edges);
}
