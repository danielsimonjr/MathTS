/**
 * Straight-line drawings and faces of planar graphs (#1661).
 *
 * @packageDocumentation
 */

import { Graph } from '../parity-1659/graph-object.js';
import { asGraphObject } from '../parity-1659/graph-ops.js';
import {
  buildSimpleUndirected,
  computePlanarRotationSystem,
  dualPlanarGraph,
} from '../parity-1659/planarity.js';
import type { GraphInput } from '../parity-1659/types.js';
import { rebuildGraph } from '../parity-1660/graph-internals.js';

/**
 * Neighbours of each vertex in cyclic order. The face left of the half-edge `u -> v` continues
 * with `v -> w`, where `w` follows `u` in the ring of `v`.
 */
type Rotation = number[][];

function insertAfter(ring: number[], anchor: number, value: number): void {
  ring.splice(ring.indexOf(anchor) + 1, 0, value);
}

/** Join the components by one edge each. Any corner of a component can take such an edge. */
function connectComponents(rotation: Rotation): void {
  const n = rotation.length;
  const seen = new Uint8Array(n);
  let previous = -1;
  for (let s = 0; s < n; s++) {
    if (seen[s] === 1) continue;
    seen[s] = 1;
    const stack = [s];
    while (stack.length > 0) {
      for (const v of rotation[stack.pop()!]) {
        if (seen[v] === 0) {
          seen[v] = 1;
          stack.push(v);
        }
      }
    }
    if (previous !== -1) {
      rotation[previous].push(s);
      rotation[s].push(previous);
    }
    previous = s;
  }
}

/** Add edges until the connected plane graph has no cut vertex. */
function makeBiconnected(rotation: Rotation): void {
  const n = rotation.length;
  const parent = new Map<number, number>();
  const id = (u: number, v: number): number => (u < v ? u * n + v : v * n + u);
  const root = (x: number): number => {
    let r = x;
    while (parent.has(r)) r = parent.get(r)!;
    return r;
  };
  const merge = (x: number, y: number): void => {
    const a = root(x);
    const b = root(y);
    if (a !== b) parent.set(a, b);
  };
  // The edges of one biconnected component start in one class.
  for (const block of blockEdges(rotation)) {
    for (const e of block) merge(id(block[0][0], block[0][1]), id(e[0], e[1]));
  }
  for (let v = 0; v < n; v++) {
    const ring = rotation[v].slice();
    for (let i = 0; i + 1 < ring.length; i++) {
      const a = ring[i];
      const b = ring[i + 1];
      if (root(id(v, a)) === root(id(v, b))) continue;
      // Close the corner a - v - b with the triangle a, v, b.
      insertAfter(rotation[b], v, a);
      rotation[a].splice(rotation[a].indexOf(v), 0, b);
      merge(id(a, b), id(v, a));
      merge(id(v, a), id(v, b));
    }
  }
}

/** Edge sets of the biconnected components (Hopcroft and Tarjan, iterative). */
function blockEdges(rotation: Rotation): [number, number][][] {
  const n = rotation.length;
  const order = new Int32Array(n).fill(-1);
  const low = new Int32Array(n);
  const at = new Int32Array(n);
  const blocks: [number, number][][] = [];
  const edges: [number, number][] = [];
  let clock = 0;
  for (let s = 0; s < n; s++) {
    if (order[s] !== -1) continue;
    order[s] = low[s] = clock++;
    const path = [s];
    while (path.length > 0) {
      const u = path[path.length - 1];
      const up = path.length > 1 ? path[path.length - 2] : -1;
      if (at[u] < rotation[u].length) {
        const v = rotation[u][at[u]++];
        if (order[v] === -1) {
          edges.push([u, v]);
          order[v] = low[v] = clock++;
          path.push(v);
        } else if (v !== up && order[v] < order[u]) {
          edges.push([u, v]);
          low[u] = Math.min(low[u], order[v]);
        }
        continue;
      }
      path.pop();
      if (up === -1) continue;
      low[up] = Math.min(low[up], low[u]);
      if (low[u] < order[up]) continue;
      const block: [number, number][] = [];
      for (;;) {
        const e = edges.pop()!;
        block.push(e);
        if (e[0] === up && e[1] === u) break;
      }
      blocks.push(block);
    }
  }
  return blocks;
}

function traceFaces(rotation: Rotation): number[][] {
  const seen = new Set<string>();
  const faces: number[][] = [];
  const following = rotation.map(
    (ring) => new Map(ring.map((v, i) => [v, ring[(i + 1) % ring.length]]))
  );
  rotation.forEach((ring, s) => {
    for (const t of ring) {
      const face: number[] = [];
      let u = s;
      let v = t;
      while (!seen.has(`${u}:${v}`)) {
        seen.add(`${u}:${v}`);
        face.push(u);
        const w = following[v].get(u)!;
        u = v;
        v = w;
      }
      if (face.length > 0) faces.push(face);
    }
  });
  return faces;
}

/**
 * Add a vertex inside every face with more than three sides and join it to the corners. Returns
 * the outer triangle `[left, right, top]`, taken from the longest face.
 */
function triangulate(rotation: Rotation): [number, number, number] {
  let outer: [number, number, number] = [0, 1, 2];
  let longest = 0;
  for (const face of traceFaces(rotation)) {
    let apex = face[2];
    if (face.length > 3) {
      apex = rotation.length;
      rotation.push(face.slice().reverse());
      face.forEach((v, i) => {
        insertAfter(rotation[v], face[(i + face.length - 1) % face.length], apex);
      });
    }
    if (face.length > longest) {
      longest = face.length;
      outer = [face[0], face[1], apex];
    }
  }
  return outer;
}

/** One step of a canonical order: a vertex and its lower neighbours from left to right. */
interface CanonicalStep {
  readonly vertex: number;
  readonly below: readonly number[];
}

/** Canonical order of a triangulated plane graph (de Fraysseix, Pach and Pollack). */
function canonicalOrder(
  rotation: Rotation,
  outer: readonly [number, number, number]
): CanonicalStep[] {
  const [left, right, top] = outer;
  const removed = new Uint8Array(rotation.length);
  const steps: CanonicalStep[] = [];
  let contour = [left, top, right];
  for (let count = rotation.length; count > 2; count--) {
    const onContour = new Set(contour);
    // A contour vertex can go when its only contour neighbours are those beside it.
    const at = contour.findIndex((v, i) => {
      if (i === 0 || i === contour.length - 1) return false;
      let touching = 0;
      for (const w of rotation[v]) if (onContour.has(w)) touching++;
      return touching === 2;
    });
    const vertex = contour[at];
    removed[vertex] = 1;
    const ring = rotation[vertex].filter((w) => removed[w] === 0);
    const start = ring.indexOf(contour[at - 1]);
    let below = [...ring.slice(start), ...ring.slice(0, start)];
    if (below[below.length - 1] !== contour[at + 1])
      below = [below[0], ...below.slice(1).reverse()];
    steps.push({ vertex, below });
    contour = [...contour.slice(0, at), ...below.slice(1, -1), ...contour.slice(at + 1)];
  }
  return steps.reverse();
}

/** Integer coordinates by the shift method for a canonical order. */
function shiftCoordinates(
  size: number,
  left: number,
  right: number,
  steps: CanonicalStep[]
): [number, number][] {
  const x = new Float64Array(size);
  const y = new Float64Array(size);
  x[right] = 2;
  // `under[v]`: the vertices that move together with v.
  const under: number[][] = Array.from({ length: size }, (_, v) => [v]);
  let contour = [left, right];
  steps.forEach(({ vertex, below }, step) => {
    const from = contour.indexOf(below[0]);
    const to = from + below.length - 1;
    const p = below[0];
    const q = below[below.length - 1];
    if (step > 0) {
      for (let i = from + 1; i < contour.length; i++) {
        for (const v of under[contour[i]]) x[v] += i < to ? 1 : 2;
      }
    }
    x[vertex] = (x[p] + x[q] + y[q] - y[p]) / 2;
    y[vertex] = (x[q] - x[p] + y[q] + y[p]) / 2;
    for (const w of below.slice(1, -1)) under[vertex].push(...under[w]);
    contour = [...contour.slice(0, from + 1), vertex, ...contour.slice(to)];
  });
  return Array.from(x, (value, v) => [value, y[v]]);
}

/**
 * Coordinates of a straight-line drawing without crossings of the underlying simple graph.
 * All coordinates are non-negative integers.
 */
export function planarCoordinates(fn: string, g: Graph): [number, number][] {
  const n = g.nodes.length;
  const base = computePlanarRotationSystem(
    buildSimpleUndirected(g.toAdjacency({ weighted: false }))
  );
  if (base === null) throw new RangeError(`${fn}: the graph is not planar`);
  if (n < 3) return Array.from({ length: n }, (_, i) => [i, 0]);
  const rotation = base.map((ring) => ring.slice());
  connectComponents(rotation);
  makeBiconnected(rotation);
  const outer = triangulate(rotation);
  const steps = canonicalOrder(rotation, outer);
  return shiftCoordinates(rotation.length, outer[0], outer[1], steps).slice(0, n);
}

/**
 * Planar embedding of a graph (Wolfram `PlanarGraph`): the same graph with vertex coordinates for
 * which straight edges do not cross.
 *
 * The coordinates are integers from the shift method of de Fraysseix, Pach and Pollack. They are in
 * the vertex attribute `coordinates`; read them with `vertexCoordinates`. Loops and parallel edges
 * stay in the graph and do not affect the drawing.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns The graph with coordinates
 * @throws RangeError if the graph is not planar
 */
export function planarGraph(input: GraphInput): Graph {
  const g = asGraphObject('planarGraph', input);
  const points = planarCoordinates('planarGraph', g);
  return rebuildGraph(
    g,
    g.nodes.map((node) => ({
      ...node,
      attributes: { ...node.attributes, coordinates: points[node.id] },
    })),
    g.edges
  );
}

/**
 * Faces of a planar graph (Wolfram `PlanarFaceList`) in one planar embedding.
 *
 * Each face is the list of vertices on a walk around it. A walk passes a bridge twice, so vertices
 * can repeat. A connected graph with `n` vertices and `m` edges has `m - n + 2` faces, the outer one
 * included. The outer face of a disconnected graph lists the walks of all components one after the
 * other. Loops and parallel edges are ignored. A graph that is not 3-connected can have several
 * embeddings with different faces. The faces are those of `dualPlanarGraph`.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns Faces as vertex lists; `[[]]` for a graph without edges and `[]` without vertices
 * @throws RangeError if the graph is not planar
 *
 * @example
 * planarFaceList(cycleGraph(3)).length; // 2
 */
export function planarFaceList(input: GraphInput): number[][] {
  const g = asGraphObject('planarFaceList', input);
  if (
    computePlanarRotationSystem(buildSimpleUndirected(g.toAdjacency({ weighted: false }))) === null
  ) {
    throw new RangeError('planarFaceList: the graph is not planar');
  }
  return dualPlanarGraph(g).nodes.map((node) => [...(node.attributes!.face as readonly number[])]);
}
