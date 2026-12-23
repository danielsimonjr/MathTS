/**
 * Vertex coordinates for graph drawings (#1660).
 *
 * @packageDocumentation
 */

import { eigh } from '@danielsimonjr/mathts-matrix';
import type { Graph } from '../parity-1659/graph-object.js';
import { asGraphObject } from '../parity-1659/graph-ops.js';
import { isDAG } from '../parity-1659/structural-measures.js';
import {
  assertGraphFiniteNumber,
  assertGraphPositiveInt,
  resolveNodeIndex,
  type GraphInput,
  type GraphNodeRef,
} from '../parity-1659/types.js';
import { planarCoordinates } from '../parity-1661/planar-drawing.js';
import { isTreeObject } from './graph-families.js';
import { predecessorSets, simpleNeighborSets, successorSets } from './graph-internals.js';

/** Point `[x, y]` of a drawing; `y` grows upwards. */
export type GraphPoint = [number, number];

/** Layout methods of {@link graphLayout}. */
export type GraphLayoutMethod =
  'auto' | 'circular' | 'spring' | 'spectral' | 'bipartite' | 'layered' | 'planar';

/** Options for {@link graphLayout}. */
export interface GraphLayoutOptions {
  /** Layout method. The default `'auto'` uses `'layered'` for a tree or an acyclic directed graph and `'spring'` otherwise. */
  readonly method?: GraphLayoutMethod;
  /** `'spring'`: number of iterations (default 50). */
  readonly iterations?: number;
  /** `'spring'`: preferred distance between vertices (default `1 / sqrt(n)`). */
  readonly distance?: number;
  /** `'spring'`: start positions. The default is a sunflower spiral, so the result is repeatable. */
  readonly initial?: readonly (readonly [number, number])[];
  /** `'layered'`: vertex of the first layer for a graph with cycles or without direction (default 0). */
  readonly root?: GraphNodeRef;
}

/** Move the mean to the origin and scale the largest coordinate to 1. */
function rescale(points: readonly (readonly [number, number])[]): GraphPoint[] {
  const n = points.length;
  const mx = points.reduce((acc, p) => acc + p[0], 0) / n;
  const my = points.reduce((acc, p) => acc + p[1], 0) / n;
  const size = points.reduce((acc, [x, y]) => Math.max(acc, Math.abs(x - mx), Math.abs(y - my)), 0);
  const scale = size > 0 ? 1 / size : 1;
  return points.map(([x, y]) => [(x - mx) * scale, (y - my) * scale]);
}

/** Symmetric weight matrix: `A` for an undirected graph and `A + A^T` for a directed one. */
function symmetricWeights(g: Graph): number[][] {
  const a = g.toAdjacency();
  return g.directed ? a.map((row, i) => row.map((x, j) => x + a[j][i])) : a;
}

/** Force-directed placement of Fruchterman and Reingold. */
function springLayout(fn: string, g: Graph, options: GraphLayoutOptions): GraphPoint[] {
  const n = g.nodes.length;
  const iterations = options.iterations ?? 50;
  assertGraphPositiveInt(fn, 'iterations', iterations);
  const k = options.distance ?? Math.sqrt(1 / n);
  assertGraphFiniteNumber(fn, 'distance', k);
  if (k <= 0) throw new RangeError(`${fn}: distance must be positive`);
  const start = options.initial ?? sunflower(n);
  if (start.length !== n) throw new RangeError(`${fn}: initial must have one point per vertex`);
  const x = start.map((p) => p[0]);
  const y = start.map((p) => p[1]);
  for (const c of [...x, ...y]) assertGraphFiniteNumber(fn, 'initial', c);
  const a = symmetricWeights(g);
  const spread = (c: readonly number[]): number =>
    c.reduce((p, q) => Math.max(p, q)) - c.reduce((p, q) => Math.min(p, q));
  let step = Math.max(spread(x), spread(y)) * 0.1;
  const cooling = step / (iterations + 1);
  for (let round = 0; round < iterations; round++) {
    const moves: GraphPoint[] = [];
    let moved = 0;
    for (let i = 0; i < n; i++) {
      let fx = 0;
      let fy = 0;
      for (let j = 0; j < n; j++) {
        const dx = x[i] - x[j];
        const dy = y[i] - y[j];
        const d = Math.max(Math.hypot(dx, dy), 0.01);
        const force = (k * k) / (d * d) - (a[i][j] * d) / k;
        fx += dx * force;
        fy += dy * force;
      }
      const scale = step / Math.max(Math.hypot(fx, fy), 0.01);
      moves.push([fx * scale, fy * scale]);
      moved += (fx * scale) ** 2 + (fy * scale) ** 2;
    }
    moves.forEach(([dx, dy], i) => {
      x[i] += dx;
      y[i] += dy;
    });
    step -= cooling;
    if (Math.sqrt(moved) / n < 1e-4) break;
  }
  return rescale(x.map((value, i) => [value, y[i]]));
}

/** Evenly spread points without symmetry that could trap the iteration. */
function sunflower(n: number): GraphPoint[] {
  const turn = Math.PI * (3 - Math.sqrt(5));
  return Array.from({ length: n }, (_, i) => {
    const r = Math.sqrt((i + 0.5) / n);
    return [r * Math.cos(i * turn), r * Math.sin(i * turn)];
  });
}

/** Eigenvectors of the second and third smallest eigenvalue of the Laplacian matrix. */
function spectralLayout(g: Graph): GraphPoint[] {
  const n = g.nodes.length;
  if (n <= 2) return rescale(g.nodes.map((nd) => [nd.id, 0]));
  const a = symmetricWeights(g);
  const laplacian = a.map((row, i) => {
    const total = row.reduce((p, q) => p + q, 0);
    return row.map((x, j) => (i === j ? total : 0) - x);
  });
  const { vectors } = eigh(laplacian);
  // Fix the sign, so that the first clearly non-zero entry of each vector is positive.
  const signs = [1, 2].map((k) => Math.sign(vectors.find((row) => Math.abs(row[k]) > 1e-9)![k]));
  return rescale(vectors.map((row) => [row[1] * signs[0], row[2] * signs[1]]));
}

function bipartiteLayout(fn: string, g: Graph): GraphPoint[] {
  const links = simpleNeighborSets(g);
  const side = new Int8Array(g.nodes.length).fill(-1);
  for (let s = 0; s < side.length; s++) {
    if (side[s] !== -1) continue;
    side[s] = 0;
    const stack = [s];
    while (stack.length > 0) {
      const u = stack.pop()!;
      for (const v of links[u]) {
        if (side[v] === side[u]) throw new RangeError(`${fn}: the graph is not bipartite`);
        if (side[v] === -1) {
          side[v] = 1 - side[u];
          stack.push(v);
        }
      }
    }
  }
  const count = [0, 0];
  for (const s of side) count[s]++;
  const placed = [0, 0];
  return rescale(
    Array.from(side, (s) => {
      const height = count[s] === 1 ? 0 : placed[s]++ / (count[s] - 1);
      return [(s * 4) / 3, height];
    })
  );
}

/** Layers from top to bottom, each ordered by the mean position of the neighbours. */
function layeredLayout(fn: string, g: Graph, options: GraphLayoutOptions): GraphPoint[] {
  const n = g.nodes.length;
  const depth = new Array<number>(n).fill(0);
  const links = simpleNeighborSets(g);
  if (options.root === undefined && g.directed && isDAG(g)) {
    // Longest path from a source.
    const next = successorSets(g);
    const waiting = predecessorSets(g).map((s) => s.size);
    const queue = [...waiting.keys()].filter((v) => waiting[v] === 0);
    for (let head = 0; head < queue.length; head++) {
      for (const v of next[queue[head]]) {
        depth[v] = Math.max(depth[v], depth[queue[head]] + 1);
        if (--waiting[v] === 0) queue.push(v);
      }
    }
  } else {
    const first = options.root === undefined ? 0 : resolveNodeIndex(fn, g, options.root);
    const seen = new Uint8Array(n);
    for (const s of [first, ...depth.keys()]) {
      if (seen[s] === 1) continue;
      seen[s] = 1;
      const queue = [s];
      for (let head = 0; head < queue.length; head++) {
        for (const v of links[queue[head]]) {
          if (seen[v] === 1) continue;
          seen[v] = 1;
          depth[v] = depth[queue[head]] + 1;
          queue.push(v);
        }
      }
    }
  }
  const layers: number[][] = Array.from(
    { length: depth.reduce((a, b) => Math.max(a, b), 0) + 1 },
    () => []
  );
  depth.forEach((d, v) => layers[d].push(v));
  const x = new Array<number>(n);
  const place = (layer: readonly number[]): void => {
    layer.forEach((v, i) => {
      x[v] = i - (layer.length - 1) / 2;
    });
  };
  layers.forEach(place);
  for (let sweep = 0; sweep < 8; sweep++) {
    const down = sweep % 2 === 0;
    for (const layer of down ? layers.slice(1) : layers.slice(0, -1).reverse()) {
      const key = new Map(
        layer.map((v) => {
          const near = [...links[v]].filter((w) =>
            down ? depth[w] < depth[v] : depth[w] > depth[v]
          );
          const mean = near.reduce((acc, w) => acc + x[w], 0) / near.length;
          return [v, near.length === 0 ? x[v] : mean];
        })
      );
      layer.sort((a, b) => key.get(a)! - key.get(b)! || x[a] - x[b]);
      place(layer);
    }
  }
  return x.map((value, v) => [value, 0 - depth[v]]);
}

/**
 * Coordinates for a drawing of the graph (Wolfram `GraphLayout`).
 *
 * - `'circular'`: on the unit circle in vertex order, counterclockwise from `[1, 0]`.
 * - `'spring'`: force-directed placement of Fruchterman and Reingold.
 * - `'spectral'`: eigenvectors of the Laplacian matrix.
 * - `'bipartite'`: the two classes of a bipartite graph in two columns.
 * - `'layered'`: layers one unit apart; an edge of an acyclic directed graph points down.
 * - `'planar'`: integer coordinates without edge crossings; see `planarGraph`.
 *
 * Spring, spectral and bipartite layouts have mean 0 and largest coordinate 1. `vertexCoordinates`
 * reads stored coordinates and `setVertexCoordinates` stores them.
 *
 * @param input - Graph object or square adjacency matrix
 * @param options - Method and its parameters
 * @returns One `[x, y]` point per vertex
 * @throws RangeError if the graph is not bipartite or not planar and the method needs that
 *
 * @example
 * graphLayout(cycleGraph(4), { method: 'circular' }); // [[1, 0], [0, 1], [-1, 0], [0, -1]] up to rounding
 */
export function graphLayout(input: GraphInput, options: GraphLayoutOptions = {}): GraphPoint[] {
  const fn = 'graphLayout';
  const g = asGraphObject(fn, input);
  const n = g.nodes.length;
  const method = options.method ?? 'auto';
  if (n === 0) return [];
  switch (method) {
    case 'auto':
      return (g.directed && isDAG(g)) || isTreeObject(g)
        ? layeredLayout(fn, g, options)
        : springLayout(fn, g, options);
    case 'circular':
      if (n === 1) return [[0, 0]];
      return g.nodes.map(({ id }) => {
        const angle = (2 * Math.PI * id) / n;
        return [Math.cos(angle), Math.sin(angle)];
      });
    case 'spring':
      return springLayout(fn, g, options);
    case 'spectral':
      return spectralLayout(g);
    case 'bipartite':
      return bipartiteLayout(fn, g);
    case 'layered':
      return layeredLayout(fn, g, options);
    case 'planar':
      return planarCoordinates(fn, g);
    default:
      throw new TypeError(`${fn}: unknown method "${String(method)}"`);
  }
}
