/**
 * Exact planarity testing (`isPlanarGraph`, Mathematica `PlanarGraphQ`) and
 * combinatorial planar dual construction (`dualPlanarGraph`, Mathematica
 * `DualPlanarGraph`) via the Demoucron–Malgrange–Pertuiset (DMP) embedding
 * algorithm and half-edge rotation-system face tracing (#1659).
 *
 * @packageDocumentation
 */

import { biconnectedComponents } from './biconnected-dominators.js';
import { Graph } from './graph-object.js';
import { asGraphObject } from './graph-ops.js';
import {
  extractSquareAdjacency,
  hasFiniteEdge,
  type GraphEdge,
  type GraphInput,
  type GraphNode,
} from './types.js';

/** Canonical undirected edge key for `u < v`. */
function edgeKey(u: number, v: number): string {
  return u < v ? `${u}:${v}` : `${v}:${u}`;
}

/** Find a simple cycle inside a biconnected simple graph with `k >= 3` vertices. */
function findInitialCycle(k: number, adj: readonly (readonly number[])[]): number[] {
  const parent = new Int32Array(k).fill(-1);
  const depth = new Int32Array(k).fill(-1);
  const stack: number[] = [0];
  const iter = new Int32Array(k);
  depth[0] = 0;

  while (stack.length > 0) {
    const u = stack[stack.length - 1];
    if (iter[u] < adj[u].length) {
      const v = adj[u][iter[u]++];
      if (v === parent[u]) continue;
      if (depth[v] === -1) {
        parent[v] = u;
        depth[v] = depth[u] + 1;
        stack.push(v);
      } else if (depth[v] < depth[u]) {
        // Back-edge u -> v produces simple cycle from v down to u
        const cycle: number[] = [];
        let cur = u;
        while (cur !== v) {
          cycle.push(cur);
          cur = parent[cur];
        }
        cycle.push(v);
        cycle.reverse();
        return cycle;
      }
    } else {
      stack.pop();
    }
  }
  return [];
}

/**
 * Demoucron–Malgrange–Pertuiset (DMP) exact planarity test and face embedding
 * on a simple biconnected component with `k >= 3` vertices (`0..k-1`).
 *
 * Returns an oriented list of face boundary vertex cycles (where every edge
 * `{u, v}` appears once as `u -> v` and once as `v -> u` across all faces),
 * or `null` iff the component is non-planar.
 */
function dmpEmbedBiconnected(
  k: number,
  localEdges: readonly [number, number][]
): number[][] | null {
  const m = localEdges.length;
  if (k <= 2) return null;
  if (m > 3 * k - 6) return null;

  const adj: number[][] = Array.from({ length: k }, () => []);
  const adjSet: Set<number>[] = Array.from({ length: k }, () => new Set<number>());
  for (const [u, v] of localEdges) {
    adj[u].push(v);
    adj[v].push(u);
    adjSet[u].add(v);
    adjSet[v].add(u);
  }

  // Triangle-free Euler bound: if no triangle exists and m > 2k - 4, non-planar (catches K_{3,3} immediately)
  let hasTriangle = false;
  outerTri: for (const [u, v] of localEdges) {
    for (const w of adj[u]) {
      if (w !== v && adjSet[v].has(w)) {
        hasTriangle = true;
        break outerTri;
      }
    }
  }
  if (!hasTriangle && m > 2 * k - 4) return null;

  const initialCycle = findInitialCycle(k, adj);
  if (initialCycle.length < 3) return null;

  const inH = new Uint8Array(k);
  const embedded = new Set<string>();
  for (let i = 0; i < initialCycle.length; i++) {
    const u = initialCycle[i];
    const v = initialCycle[(i + 1) % initialCycle.length];
    inH[u] = 1;
    embedded.add(edgeKey(u, v));
  }

  const faces: number[][] = [initialCycle.slice(), initialCycle.slice().reverse()];
  const faceSets: Set<number>[] = faces.map((f) => new Set(f));

  interface Fragment {
    readonly kind: 'chord' | 'component';
    readonly attachments: number[];
    readonly chord?: [number, number];
    readonly comp?: Set<number>;
  }

  while (embedded.size < m) {
    const fragments: Fragment[] = [];

    // 1. Chord fragments: non-embedded edges with both endpoints in H
    for (const [u, v] of localEdges) {
      if (inH[u] && inH[v] && !embedded.has(edgeKey(u, v))) {
        fragments.push({ kind: 'chord', attachments: [u, v], chord: [u, v] });
      }
    }

    // 2. Component fragments: connected components of B \ V(H) and their attachment vertices in V(H)
    const seenOut = new Uint8Array(k);
    for (let s = 0; s < k; s++) {
      if (inH[s] || seenOut[s]) continue;
      const comp = new Set<number>([s]);
      const attachSet = new Set<number>();
      const queue: number[] = [s];
      seenOut[s] = 1;
      for (let h = 0; h < queue.length; h++) {
        const u = queue[h];
        for (const v of adj[u]) {
          if (inH[v]) {
            attachSet.add(v);
          } else if (!seenOut[v]) {
            seenOut[v] = 1;
            comp.add(v);
            queue.push(v);
          }
        }
      }
      fragments.push({
        kind: 'component',
        attachments: [...attachSet],
        comp,
      });
    }

    if (fragments.length === 0) break;

    // Evaluate admissible faces for every fragment
    let chosenFrag: Fragment | null = null;
    let chosenFaceIdx = -1;
    let minAdmissible = Infinity;

    for (const frag of fragments) {
      let admCount = 0;
      let firstAdm = -1;
      for (let fi = 0; fi < faces.length; fi++) {
        const fSet = faceSets[fi];
        let allIn = true;
        for (const a of frag.attachments) {
          if (!fSet.has(a)) {
            allIn = false;
            break;
          }
        }
        if (allIn) {
          if (firstAdm === -1) firstAdm = fi;
          admCount++;
        }
      }
      if (admCount === 0) return null; // Obstruction found: graph is non-planar!
      if (admCount < minAdmissible) {
        minAdmissible = admCount;
        chosenFrag = frag;
        chosenFaceIdx = firstAdm;
        if (admCount === 1) break; // Forced embedding
      }
    }

    if (chosenFrag === null || chosenFaceIdx === -1) return null;

    // Extract a path P inside chosenFrag connecting two distinct attachments a, b
    let path: number[];
    if (chosenFrag.kind === 'chord') {
      path = [chosenFrag.chord![0], chosenFrag.chord![1]];
    } else {
      const a = chosenFrag.attachments[0];
      const b = chosenFrag.attachments[1];
      const comp = chosenFrag.comp!;
      // BFS inside comp from neighbors of a to a neighbor of b
      const pred = new Int32Array(k).fill(-1);
      const q: number[] = [];
      for (const w of adj[a]) {
        if (comp.has(w) && pred[w] === -1) {
          pred[w] = a;
          q.push(w);
        }
      }
      let targetInComp = -1;
      for (let h = 0; h < q.length; h++) {
        const u = q[h];
        if (adjSet[u].has(b)) {
          targetInComp = u;
          break;
        }
        for (const w of adj[u]) {
          if (comp.has(w) && pred[w] === -1) {
            pred[w] = u;
            q.push(w);
          }
        }
      }
      if (targetInComp === -1) return null;
      path = [b];
      let cur = targetInComp;
      while (cur !== a) {
        path.push(cur);
        cur = pred[cur];
      }
      path.push(a);
      path.reverse();
    }

    // Split chosenFace along path P = [a, x1, ..., xr, b]
    const face = faces[chosenFaceIdx];
    const a = path[0];
    const b = path[path.length - 1];
    const ia = face.indexOf(a);
    const ib = face.indexOf(b);
    const flen = face.length;

    const arc1: number[] = [];
    for (let idx = ia; ; idx = (idx + 1) % flen) {
      arc1.push(face[idx]);
      if (idx === ib) break;
    }
    const arc2: number[] = [];
    for (let idx = ib; ; idx = (idx + 1) % flen) {
      arc2.push(face[idx]);
      if (idx === ia) break;
    }

    const inner = path.slice(1, -1);
    const face1 = [...arc1, ...inner.slice().reverse()];
    const face2 = [...arc2, ...inner];

    faces[chosenFaceIdx] = face1;
    faceSets[chosenFaceIdx] = new Set(face1);
    faces.push(face2);
    faceSets.push(new Set(face2));

    for (let i = 0; i < path.length; i++) {
      inH[path[i]] = 1;
      if (i + 1 < path.length) {
        embedded.add(edgeKey(path[i], path[i + 1]));
      }
    }
  }

  return faces;
}

/** Build a simple undirected graph representation for planarity checking. */
export function buildSimpleUndirected(adj: readonly (readonly number[])[]): Graph {
  const n = adj.length;
  const nodes: GraphNode[] = Array.from({ length: n }, (_, id) => ({ id }));
  const edges: GraphEdge[] = [];
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (hasFiniteEdge(adj[i][j]) || hasFiniteEdge(adj[j][i])) {
        edges.push({ from: i, to: j, weight: 1 });
      }
    }
  }
  return new Graph(nodes, edges, false);
}

/**
 * Compute a planar combinatorial rotation system (cyclic neighbor list around
 * every vertex) for a simple undirected graph, or return `null` if non-planar.
 */
export function computePlanarRotationSystem(simple: Graph): number[][] | null {
  const n = simple.nodes.length;
  const rotation: number[][] = Array.from({ length: n }, () => []);
  if (simple.edges.length === 0) return rotation;

  const { components } = biconnectedComponents(simple);

  for (const comp of components) {
    const verts = comp.vertices;
    const k = verts.length;
    if (k <= 1) continue;
    if (k === 2) {
      // Bridge edge
      const [u, v] = comp.edges[0];
      rotation[u].push(v);
      rotation[v].push(u);
      continue;
    }

    const globalToLocal = new Map<number, number>();
    for (let i = 0; i < k; i++) globalToLocal.set(verts[i], i);
    const localEdges: [number, number][] = comp.edges.map(([u, v]) => [
      globalToLocal.get(u)!,
      globalToLocal.get(v)!,
    ]);

    const localFaces = dmpEmbedBiconnected(k, localEdges);
    if (localFaces === null) return null;

    // Extract cyclic neighbor order around each vertex in this biconnected component
    const nextAfter: Map<number, number>[] = Array.from(
      { length: k },
      () => new Map<number, number>()
    );
    for (const face of localFaces) {
      const flen = face.length;
      for (let i = 0; i < flen; i++) {
        const prev = face[(i - 1 + flen) % flen];
        const v = face[i];
        const next = face[(i + 1) % flen];
        nextAfter[v].set(prev, next);
      }
    }

    for (let lv = 0; lv < k; lv++) {
      const mp = nextAfter[lv];
      if (mp.size === 0) continue;
      const startNbr = mp.keys().next().value!;
      const ordered: number[] = [];
      let cur = startNbr;
      for (let step = 0; step < mp.size; step++) {
        ordered.push(verts[cur]);
        cur = mp.get(cur)!;
      }
      rotation[verts[lv]].push(...ordered);
    }
  }

  return rotation;
}

/**
 * Exact planarity test (Mathematica `PlanarGraphQ`).
 *
 * Decomposes the underlying simple undirected graph into biconnected components
 * and runs the exact Demoucron–Malgrange–Pertuiset (DMP) planarity embedding
 * algorithm on every block.
 *
 * @param input - Graph object or square adjacency matrix
 * @returns `true` iff the graph is planar
 */
export function isPlanarGraph(input: GraphInput): boolean {
  const { adj } = extractSquareAdjacency('isPlanarGraph', input);
  const simple = buildSimpleUndirected(adj);
  return computePlanarRotationSystem(simple) !== null;
}

/**
 * Construct the combinatorial dual of a planar graph (Mathematica `DualPlanarGraph`).
 *
 * Computes a valid planar embedding via DMP and traces every face using the
 * half-edge rotation system. Each face becomes a vertex of the dual graph, and
 * each edge of the primal graph becomes an undirected edge joining the two
 * faces on either side of it (forming a self-loop for bridges and parallel
 * edges when two faces share multiple boundary edges).
 *
 * Throws `RangeError` if the input graph is not planar.
 *
 * @param input - Planar graph object or square adjacency matrix
 * @returns Undirected dual {@link Graph} (vertex `attributes.face` lists boundary vertices)
 */
export function dualPlanarGraph(input: GraphInput): Graph {
  const g = asGraphObject('dualPlanarGraph', input);
  const n = g.nodes.length;
  if (n === 0) return new Graph();

  const adj = g.toAdjacency();
  const simple = buildSimpleUndirected(adj);
  const rotation = computePlanarRotationSystem(simple);
  if (rotation === null) {
    throw new RangeError('dualPlanarGraph: input graph is not planar');
  }

  if (simple.edges.length === 0) {
    // Edgeless graph on >= 1 vertices has 1 face (the plane) and 0 dual edges
    return new Graph([{ id: 0, attributes: { face: [] } }], [], false);
  }

  // Build next-in-rotation lookup: for each vertex v, index of each neighbor in rotation[v]
  const nextInRot: Map<number, number>[] = rotation.map((ring) => {
    const mp = new Map<number, number>();
    const len = ring.length;
    for (let i = 0; i < len; i++) {
      mp.set(ring[i], ring[(i + 1) % len]);
    }
    return mp;
  });

  // Identify connected components of the simple graph so disconnected components share one outer face
  const compId = new Int32Array(n).fill(-1);
  let numComps = 0;
  for (let s = 0; s < n; s++) {
    if (compId[s] !== -1) continue;
    const q: number[] = [s];
    compId[s] = numComps;
    for (let h = 0; h < q.length; h++) {
      const u = q[h];
      for (const v of rotation[u]) {
        if (compId[v] === -1) {
          compId[v] = numComps;
          q.push(v);
        }
      }
    }
    numComps++;
  }

  // Trace half-edge faces via rotation system
  const halfEdgeFace = new Map<string, number>();
  const rawFaces: { vertices: number[]; comp: number }[] = [];

  for (let u = 0; u < n; u++) {
    for (const v of rotation[u]) {
      const startKey = `${u}->${v}`;
      if (halfEdgeFace.has(startKey)) continue;
      const fid = rawFaces.length;
      const faceVerts: number[] = [];
      let curU = u;
      let curV = v;
      for (;;) {
        const key = `${curU}->${curV}`;
        if (halfEdgeFace.has(key)) break;
        halfEdgeFace.set(key, fid);
        faceVerts.push(curU);
        const nextW = nextInRot[curV].get(curU)!;
        curU = curV;
        curV = nextW;
      }
      rawFaces.push({ vertices: faceVerts, comp: compId[u] });
    }
  }

  // Merge one outer face (longest boundary) per connected component into a single shared outer face
  const faceRemap = new Array<number>(rawFaces.length);
  const compOuter = new Map<number, number>();
  for (let fi = 0; fi < rawFaces.length; fi++) {
    const c = rawFaces[fi].comp;
    const existing = compOuter.get(c);
    if (
      existing === undefined ||
      rawFaces[fi].vertices.length > rawFaces[existing].vertices.length
    ) {
      compOuter.set(c, fi);
    }
  }

  const outerFaces = new Set(compOuter.values());
  let sharedOuterId = -1;
  const mergedFaces: number[][] = [];
  for (let fi = 0; fi < rawFaces.length; fi++) {
    if (outerFaces.has(fi)) {
      if (sharedOuterId === -1) {
        sharedOuterId = mergedFaces.length;
        mergedFaces.push(rawFaces[fi].vertices);
      } else {
        mergedFaces[sharedOuterId] = [...mergedFaces[sharedOuterId], ...rawFaces[fi].vertices];
      }
      faceRemap[fi] = sharedOuterId;
    } else {
      faceRemap[fi] = mergedFaces.length;
      mergedFaces.push(rawFaces[fi].vertices);
    }
  }

  const dualNodes: GraphNode[] = mergedFaces.map((verts, id) => ({
    id,
    attributes: { face: verts },
  }));

  const dualEdges: GraphEdge[] = [];
  for (const e of simple.edges) {
    const f1 = faceRemap[halfEdgeFace.get(`${e.from}->${e.to}`)!];
    const f2 = faceRemap[halfEdgeFace.get(`${e.to}->${e.from}`)!];
    dualEdges.push({ from: f1, to: f2, weight: 1 });
  }

  return new Graph(dualNodes, dualEdges, false);
}
