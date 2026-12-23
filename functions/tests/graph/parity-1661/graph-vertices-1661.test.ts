/**
 * Graph functions of #1661 against NetworkX 3.7, python-igraph 1.0.0, SciPy 1.18.1, NumPy 2.5.5,
 * scikit-image 0.26.0 with sknw 0.15, and RDKit 2026.09.3.
 *
 * The expected values are in `graph-vertices-1661-ref.json`, written by
 * `graph-vertices-1661-ref.py`. Engines: NetworkX for components, neighborhoods, closures and
 * families; igraph for Jaccard and Dice; NumPy for cosine, correlation, status and normals; SciPy
 * for csgraph, Delaunay meshes and nearest neighbors; RDKit for molecules; `skimage` `thin` and
 * sknw for skeleton graphs. The chromatic number is a brute force over all colorings.
 */
import { describe, expect, it } from 'vitest';
import {
  arrayMesh,
  digraph,
  graph,
  isPathGraph,
  isTreeGraph,
  isWeaklyConnectedGraph,
  meshConnectivityGraph,
  MeshRegion,
  minWeightFullBipartiteMatching,
  moleculeGraph,
  morphologicalGraph,
  nearestNeighborGraph,
  neighborhoodGraph,
  petersenGraph,
  planarFaceList,
  planarGraph,
  radialityCentrality,
  reverseCuthillMckee,
  shortestPathFunction,
  starGraph,
  statusCentrality,
  structuralRank,
  transitiveClosureGraph,
  transitiveReductionGraph,
  turanGraph,
  undirectedGraph,
  vertexChromaticNumber,
  vertexComponent,
  vertexConnectivity,
  vertexContract,
  vertexCoordinates,
  vertexCorrelationSimilarity,
  vertexCosineSimilarity,
  vertexDelete,
  vertexDiceSimilarity,
  vertexInComponent,
  vertexInComponentGraph,
  vertexJaccardSimilarity,
  vertexNormals,
  vertexOutComponent,
  vertexOutComponentGraph,
  weaklyConnectedGraphComponents,
  weightedAdjacencyGraph,
  weightedAdjacencyMatrix,
  wheelGraph,
  yen,
  type Graph,
  type NearestNeighborGraphOptions,
  type VertexNormalsOptions,
} from '../../../src/index.js';
import ref from './graph-vertices-1661-ref.json' with { type: 'json' };

type Row = readonly number[];

interface GraphRecord {
  directed: boolean;
  n: number;
  edges: number[][];
  weights: number[][];
  deleted_1: number[][];
  contracted_0_2_3: number[][];
  component: number[][];
  in_component: number[][];
  out_component: number[][];
  out_within_2: number[][];
  out_exactly_2: number[][];
  in_component_graph_0: number[][];
  out_component_graph_0: number[][];
  neighborhood: number[][][];
  weak_components: number[][];
  connected: boolean;
  tree: boolean;
  path: boolean;
  jaccard: number[][];
  dice: number[][];
  cosine: number[][];
  correlation: number[][];
  radiality: number[];
  status: number[];
  chromatic_number: number;
  connectivity: number;
  distances: (number | null)[][];
  planar: boolean;
  faces: number | null;
  closure: number[][];
  reduction_size: number;
  reduction?: number[][];
  mutual?: number[][];
  undirected: number[][];
}

const records: Record<string, GraphRecord> = ref.graphs;

const sortRows = (rows: number[][]): number[][] =>
  rows.sort((a, b) => a[0] - b[0] || a[1] - b[1] || (a[2] ?? 0) - (b[2] ?? 0));
const pairs = (g: Graph): number[][] => sortRows(g.edges.map((e) => [e.from, e.to]));

function build({ directed, n, edges }: GraphRecord): Graph {
  const list = edges.map(([from, to, weight]) => ({ from, to, weight }));
  return directed ? digraph(list, { numNodes: n }) : graph(list, { numNodes: n });
}

function expectClose(actual: Row, expected: Row, tolerance: number): void {
  expect(actual).toHaveLength(expected.length);
  actual.forEach((x, i) => {
    expect(Math.abs(x - expected[i])).toBeLessThanOrEqual(
      tolerance * Math.max(1, Math.abs(expected[i]))
    );
  });
}

function expectMatrix(actual: readonly Row[], expected: readonly Row[], tolerance = 1e-12): void {
  expect(actual).toHaveLength(expected.length);
  actual.forEach((row, i) => expectClose(row, expected[i], tolerance));
}

/** Twice the signed area of a triangle; exact for the integer coordinates of a planar drawing. */
const turn = (a: Row, b: Row, c: Row): number =>
  (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);

/** Test whether two segments touch, apart from a common end point. */
function meet([a, b]: Row[], [c, d]: Row[]): boolean {
  const shared = [a, b].filter((p) => [c, d].some((q) => q[0] === p[0] && q[1] === p[1]));
  if (shared.length === 1) {
    const [p] = shared;
    const q = p === a ? b : a;
    const r = c[0] === p[0] && c[1] === p[1] ? d : c;
    const dot = (q[0] - p[0]) * (r[0] - p[0]) + (q[1] - p[1]) * (r[1] - p[1]);
    return turn(p, q, r) === 0 && dot > 0;
  }
  const s = (x: number): number => Math.sign(x);
  return s(turn(a, b, c)) !== s(turn(a, b, d)) && s(turn(c, d, a)) !== s(turn(c, d, b));
}

describe.each(Object.entries(records))('#1661 graph %s', (_name, r) => {
  const g = build(r);
  const vertices = g.nodes.map((v) => v.id);

  it('edits vertices', () => {
    expect(pairs(vertexDelete(g, 1))).toEqual(r.deleted_1);
    expect(pairs(vertexContract(g, [0, 2, 3]))).toEqual(r.contracted_0_2_3);
    expect(
      pairs(
        vertexContract(g, [
          [2, 0],
          [3, 2],
        ])
      )
    ).toEqual(r.contracted_0_2_3);
  });

  it('finds components around a vertex', () => {
    for (const v of vertices) {
      expect(vertexComponent(g, v)).toEqual(r.component[v]);
      expect(vertexInComponent(g, v)).toEqual(r.in_component[v]);
      expect(vertexOutComponent(g, v)).toEqual(r.out_component[v]);
      expect(vertexOutComponent(g, v, 2)).toEqual(r.out_within_2[v]);
      expect(vertexOutComponent(g, v, [2])).toEqual(r.out_exactly_2[v]);
      expect(pairs(neighborhoodGraph(g, v))).toEqual(r.neighborhood[v]);
    }
    const both = new Set([...r.out_within_2[0], ...r.out_within_2[1]]);
    expect(vertexOutComponent(g, [0, 1], 2)).toEqual([...both].sort((a, b) => a - b));
    expect(pairs(vertexInComponentGraph(g, 0))).toEqual(r.in_component_graph_0);
    expect(pairs(vertexOutComponentGraph(g, 0))).toEqual(r.out_component_graph_0);
  });

  it('splits into weakly connected components', () => {
    const parts = weaklyConnectedGraphComponents(g);
    expect(parts.map((p) => p.nodes.length)).toEqual(r.weak_components.map((c) => c.length));
    const inside = (c: number[]): number => r.edges.filter(([u]) => c.includes(u)).length;
    expect(parts.map((p) => p.edges.length)).toEqual(r.weak_components.map(inside));
    expect(isWeaklyConnectedGraph(g)).toBe(r.connected);
    expect(isTreeGraph(g)).toBe(r.tree);
    expect(isPathGraph(g)).toBe(r.path);
  });

  it('measures vertex similarity', () => {
    expectMatrix(vertexJaccardSimilarity(g), r.jaccard);
    expectMatrix(vertexDiceSimilarity(g), r.dice);
    expectMatrix(vertexCosineSimilarity(g), r.cosine);
    expectMatrix(vertexCorrelationSimilarity(g), r.correlation);
    expectClose(vertexJaccardSimilarity(g, 1), r.jaccard[1], 1e-12);
    expect(vertexDiceSimilarity(g, 1, 2)).toBeCloseTo(r.dice[1][2], 12);
  });

  it('measures radiality and status', () => {
    expectClose(radialityCentrality(g), r.radiality, 1e-12);
    expectClose(statusCentrality(g, { alpha: 0.1 }), r.status, 1e-12);
  });

  it('finds the chromatic number and the vertex connectivity', () => {
    expect(vertexChromaticNumber(g)).toBe(r.chromatic_number);
    expect(vertexConnectivity(g)).toBe(r.connectivity);
  });

  it('precomputes shortest paths', () => {
    const path = shortestPathFunction(g);
    for (const s of vertices) {
      for (const t of vertices) {
        const expected = r.distances[s][t] ?? Infinity;
        expect(path.distance(s, t)).toBe(expected);
        const p = path(s, t);
        if (expected === Infinity) {
          expect(p).toEqual([]);
          continue;
        }
        expect([p[0], p[p.length - 1]]).toEqual([s, t]);
        const length = p.slice(1).reduce((acc, v, i) => acc + (r.weights[p[i]][v] || Infinity), 0);
        expect(length).toBe(expected);
      }
    }
  });

  it('converts between kinds of graphs', () => {
    const closure = transitiveClosureGraph(g);
    expect(closure.directed).toBe(r.directed);
    expect(pairs(closure)).toEqual(r.closure);
    const reduction = transitiveReductionGraph(g);
    expect(reduction.directed).toBe(r.directed);
    expect(reduction.edges).toHaveLength(r.reduction_size);
    expect(pairs(transitiveClosureGraph(reduction))).toEqual(r.closure);
    if (r.reduction !== undefined) expect(pairs(reduction)).toEqual(r.reduction);
    expect(pairs(undirectedGraph(g))).toEqual(r.undirected);
    expect(pairs(undirectedGraph(g, { mutual: true }))).toEqual(r.mutual ?? r.undirected);
    expect(undirectedGraph(g, { keepParallelEdges: true }).edges).toHaveLength(r.edges.length);
  });

  it('converts to and from the weight matrix', () => {
    expect(weightedAdjacencyMatrix(g)).toEqual(r.weights);
    const back = weightedAdjacencyGraph(r.weights, { directed: r.directed });
    expect(sortRows(back.edges.map((e) => [e.from, e.to, e.weight]))).toEqual(
      sortRows([...r.edges])
    );
  });

  it('draws planar graphs without crossings', () => {
    if (!r.planar) {
      expect(() => planarGraph(g)).toThrow(RangeError);
      expect(() => planarFaceList(g)).toThrow(RangeError);
      return;
    }
    const at = vertexCoordinates(planarGraph(g));
    expect(at.flat().every(Number.isSafeInteger)).toBe(true);
    expect(new Set(at.map(String)).size).toBe(r.n);
    const lines = r.undirected.map(([u, v]) => [at[u], at[v]]);
    lines.forEach((a, i) => {
      for (const b of lines.slice(i + 1)) expect(meet(a, b)).toBe(false);
    });
    if (r.faces === null) return;
    // Euler's formula, and each side of each edge belongs to one face.
    const faces = planarFaceList(g);
    expect(faces).toHaveLength(r.faces);
    // The outer face of a disconnected graph is several closed walks in a row.
    if (!r.connected) return;
    const sides = faces.flatMap((f) =>
      f.length < 2 ? [] : f.map((v, i) => `${v},${f[(i + 1) % f.length]}`)
    );
    expect(new Set(sides)).toEqual(
      new Set(r.edges.flatMap(([u, v]) => [`${u},${v}`, `${v},${u}`]))
    );
    expect(sides).toHaveLength(2 * r.edges.length);
  });
});

describe('#1661 csgraph functions (SciPy)', () => {
  const { csgraph } = ref;

  it('finds the k shortest paths (yen)', () => {
    for (const { matrix, options, args, distances } of csgraph.yen) {
      const [source, sink, k] = args;
      expect(yen(matrix, source, sink, k, options)).toEqual(distances);
      const full = yen(matrix, source, sink, k, { ...options, returnPredecessors: true });
      expect(full.distances).toEqual(distances);
      expect(new Set(full.predecessors.map(String)).size).toBe(distances.length);
    }
    const { matrix, distances, predecessors } = csgraph.yen_predecessors;
    expect(yen(matrix, 0, 3, 5, { returnPredecessors: true })).toEqual({ distances, predecessors });
    expect(
      yen(
        graph({
          edges: [
            ['a', 'b', 2],
            ['b', 'c', 2],
          ],
        }),
        'c',
        'a',
        3
      )
    ).toEqual([4]);
    expect(() =>
      yen(
        [
          [0, 1],
          [-2, 0],
        ],
        0,
        1,
        1
      )
    ).toThrow(RangeError);
    expect(() => yen(matrix, 0, 3, 0)).toThrow(RangeError);
    expect(() => yen(matrix, 0, 9, 1)).toThrow(RangeError);
  });

  it('reduces the bandwidth (reverse_cuthill_mckee)', () => {
    for (const { matrix, bandwidth } of csgraph.rcm) {
      const p = reverseCuthillMckee(matrix);
      expect([...p].sort((a, b) => a - b)).toEqual([...matrix.keys()]);
      let width = 0;
      p.forEach((a, i) =>
        p.forEach((b, j) => {
          if (matrix[a][b] !== 0 || matrix[b][a] !== 0) width = Math.max(width, Math.abs(i - j));
        })
      );
      // The order of vertices of equal degree is not defined; the bandwidth is the result.
      expect(width).toBe(bandwidth);
    }
    expect(reverseCuthillMckee([])).toEqual([]);
  });

  it('computes the structural rank', () => {
    for (const { matrix, rank } of csgraph.ranks) expect(structuralRank(matrix)).toBe(rank);
    expect(structuralRank([])).toBe(0);
    expect(() => structuralRank([[1], [1, 2]])).toThrow(RangeError);
    expect(() => structuralRank([['1']] as never)).toThrow(TypeError);
  });

  it('finds full matchings of extreme weight', () => {
    for (const { matrix, min, max } of csgraph.matchings) {
      for (const [expected, maximize] of [
        [min, false],
        [max, true],
      ] as const) {
        if (expected === 'none') {
          expect(() => minWeightFullBipartiteMatching(matrix, { maximize })).toThrow(RangeError);
          continue;
        }
        const { rowInd, colInd } = minWeightFullBipartiteMatching(matrix, { maximize });
        const size = Math.min(matrix.length, matrix[0].length);
        expect(new Set(rowInd).size).toBe(size);
        expect(new Set(colInd).size).toBe(size);
        expect(rowInd).toEqual([...rowInd].sort((a, b) => a - b));
        const weights = rowInd.map((i, at) => matrix[i][colInd[at]]);
        expect(weights).not.toContain(0);
        expect(weights.reduce((a, b) => a + b, 0)).toBe(expected);
      }
    }
    expect(minWeightFullBipartiteMatching([])).toEqual({ rowInd: [], colInd: [] });
    expect(() => minWeightFullBipartiteMatching([[NaN]])).toThrow(RangeError);
  });
});

describe('#1661 families (NetworkX)', () => {
  it('builds Petersen, star, wheel and Turan graphs', () => {
    const { families } = ref;
    expect(pairs(petersenGraph())).toEqual(families.petersen);
    expect(pairs(starGraph(6))).toEqual(families.star6);
    expect(pairs(wheelGraph(7))).toEqual(families.wheel7);
    for (const [key, edges] of Object.entries(families.turan)) {
      const [n, parts] = key.split(',').map(Number);
      const g = turanGraph(n, parts);
      expect(g.nodes).toHaveLength(n);
      expect(pairs(g)).toEqual(edges);
    }
  });
});

describe('#1661 molecules (RDKit)', () => {
  it.each(ref.molecules)('reads $smiles', (m) => {
    const g = moleculeGraph(m.smiles);
    const read = (key: string): unknown[] => g.nodes.map((v) => v.attributes?.[key]);
    expect(read('element')).toEqual(m.elements);
    expect(read('charge')).toEqual(m.charges);
    expect(read('isotope').map((x) => x ?? 0)).toEqual(m.isotopes);
    expect(read('aromatic')).toEqual(m.aromatic);
    expect(read('hydrogens')).toEqual(m.hydrogens);
    const bonds = g.edges.map((e) => [e.from, e.to, e.attributes?.order as number]);
    expect(sortRows(bonds)).toEqual(sortRows(m.bonds));
    const full = moleculeGraph(m.smiles, { includeHydrogens: true });
    const hydrogens = m.hydrogens.reduce((a, b) => a + b, 0);
    expect(full.nodes).toHaveLength(m.elements.length + hydrogens);
    expect(full.edges).toHaveLength(m.bonds.length + hydrogens);
  });

  it('reads lists of atoms and bonds', () => {
    const g = moleculeGraph({
      atoms: ['C', { element: 'O', charge: -1 }, 'O'],
      bonds: [
        [0, 1],
        [0, 2, 2],
      ],
    });
    expect(g.nodes.map((v) => v.attributes?.hydrogens)).toEqual([1, 0, 0]);
    expect(() => moleculeGraph({ atoms: ['Xx'], bonds: [] })).toThrow(TypeError);
    expect(() => moleculeGraph({ atoms: ['C'], bonds: [[0, 1]] })).toThrow(RangeError);
    expect(() => moleculeGraph(7 as never)).toThrow(TypeError);
    expect(moleculeGraph('').nodes).toHaveLength(0);
    for (const s of ['C(', 'C)', 'C1CC', '[Zz]', 'C==C', 'C?', '=C', '[CH4', 'C%1']) {
      expect(() => moleculeGraph(s), s).toThrow(SyntaxError);
    }
  });
});

describe('#1661 morphologicalGraph (scikit-image thin, sknw)', () => {
  it.each(ref.images.map((image, i) => [i, image] as const))('image %i', (_i, r) => {
    const g = morphologicalGraph(r.image);
    // sknw draws a closed line without a branch as one vertex with a loop, too.
    const groups = g.nodes.map((v) => v.attributes?.pixels as number[][]);
    expect(groups.map((p) => p.map(String).sort()).sort()).toEqual(
      r.nodes.map((p) => p.map(String).sort()).sort()
    );
    expect(g.edges).toHaveLength(r.edges.length);
    const kept = [...groups.flat(), ...g.edges.flatMap((e) => e.attributes?.pixels as number[][])];
    const skeleton = r.skeleton.flatMap((row, i) =>
      row.flatMap((x, j) => (x === 0 ? [] : [`${i},${j}`]))
    );
    expect(kept.map(String).sort()).toEqual(skeleton.sort());
    expect(morphologicalGraph(r.skeleton, { thin: false }).nodes).toHaveLength(r.nodes.length);
  });

  it('handles empty images and bad input', () => {
    expect(morphologicalGraph([]).nodes).toHaveLength(0);
    expect(
      morphologicalGraph([
        [0, 0],
        [0, 0],
      ]).nodes
    ).toHaveLength(0);
    expect(morphologicalGraph([[5]], { threshold: 5 }).nodes).toHaveLength(0);
    expect(
      vertexCoordinates(
        morphologicalGraph([
          [0, 0],
          [1, 0],
        ])
      )
    ).toEqual([[0.5, 0.5]]);
    expect(() => morphologicalGraph([[NaN]])).toThrow(RangeError);
    expect(() => morphologicalGraph('image' as never)).toThrow(TypeError);
    expect(() => morphologicalGraph([[1]], { threshold: NaN })).toThrow(TypeError);
  });
});

describe('#1661 meshes and points (SciPy, NumPy)', () => {
  const { meshes, neighbors } = ref;

  it('connects the cells of a mesh', () => {
    const plane = { vertices: meshes.vertices, faces: meshes.triangles };
    expect(pairs(meshConnectivityGraph(plane))).toEqual(meshes.lines);
    const lines = meshConnectivityGraph(plane, 1);
    expect(lines.nodes).toHaveLength(meshes.lines.length);
    expect(lines.edges).toHaveLength(meshes.line_pairs);
    expect(pairs(meshConnectivityGraph(plane, 2))).toEqual(meshes.triangle_pairs);

    const solid = MeshRegion(meshes.solid_vertices, meshes.tetrahedra);
    expect(pairs(meshConnectivityGraph(solid, 3))).toEqual(meshes.tetrahedron_pairs);
    // Two unit cubes side by side: 12 points, 20 lines, 11 squares and one common square.
    const cubes = arrayMesh([[[1, 1]]]);
    expect(meshConnectivityGraph(cubes).nodes).toHaveLength(12);
    expect(meshConnectivityGraph(cubes).edges).toHaveLength(20);
    expect(meshConnectivityGraph(cubes, 2).nodes).toHaveLength(11);
    expect(pairs(meshConnectivityGraph(cubes, 3))).toEqual([[0, 1]]);
    expect(() => vertexNormals(solid)).toThrow(RangeError);
    expect(() => meshConnectivityGraph(plane, 4 as never)).toThrow(RangeError);
    expect(() => meshConnectivityGraph(null as never)).toThrow(TypeError);
  });

  it('averages the face normals at the vertices', () => {
    const mesh = { vertices: meshes.surface, faces: meshes.faces };
    for (const [weighting, expected] of Object.entries(meshes.normals)) {
      expectMatrix(vertexNormals(mesh, { weighting } as VertexNormalsOptions), expected);
    }
    const quad = {
      vertices: [
        [0, 0, 0],
        [2, 0, 0],
        [2, 1, 0],
        [0, 1, 0],
        [5, 5, 5],
      ],
      faces: [[0, 1, 2, 3]],
    };
    expect(vertexNormals(quad)).toEqual([
      [0, 0, 1],
      [0, 0, 1],
      [0, 0, 1],
      [0, 0, 1],
      [0, 0, 0],
    ]);
    expect(() => vertexNormals({ vertices: [[0, 0]], faces: [] })).toThrow(TypeError);
    expect(() => vertexNormals({ ...quad, faces: [[0, 1, 9]] })).toThrow(RangeError);
  });

  it('joins nearest neighbors', () => {
    const { points } = neighbors;
    for (const metric of ['euclidean', 'manhattan', 'chebyshev'] as const) {
      for (const k of [1, 3] as const) {
        const expected = neighbors[`${metric}${k}`];
        const options: NearestNeighborGraphOptions = { k, metric };
        expect(pairs(nearestNeighborGraph(points, { ...options, directed: true }))).toEqual(
          expected
        );
        const both = new Set(expected.map(([a, b]) => `${Math.min(a, b)},${Math.max(a, b)}`));
        expect(nearestNeighborGraph(points, options).edges).toHaveLength(both.size);
      }
    }
    expect(pairs(nearestNeighborGraph(points, { radius: 0.2 }))).toEqual(neighbors.radius);
    // Without k, equal distances are all kept.
    expect(pairs(nearestNeighborGraph([0, 1, 2, 4]))).toEqual([
      [0, 1],
      [1, 2],
      [2, 3],
    ]);
    expect(
      nearestNeighborGraph([
        [0, 0],
        [3, 4],
      ]).edges[0].weight
    ).toBe(5);
    expect(nearestNeighborGraph([]).nodes).toHaveLength(0);
    expect(() => nearestNeighborGraph([[0, 0], [1]])).toThrow(RangeError);
    expect(() => nearestNeighborGraph([NaN, 1])).toThrow(RangeError);
    expect(() => nearestNeighborGraph([0, 1], { metric: 'taxi' as never })).toThrow(TypeError);
  });
});
