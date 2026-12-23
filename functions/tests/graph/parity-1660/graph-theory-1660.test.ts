/**
 * Graph theory functions of #1660 against NetworkX 3.7, NumPy 2.5.5, SymPy 1.14 and brute force.
 *
 * The expected values are in `graph-theory-1660-ref.json`, written by `graph-theory-1660-ref.py`.
 * NetworkX is the engine where it has the function (complement, products, distances, density,
 * reciprocity, neighbor degrees, connectivity, k-core, matching, minimum-cost flow, isomorphism,
 * layouts, families). The script uses brute force over subsets, permutations, flows or colorings
 * for lambda sets, LS sets, k-plexes, k-clubs, k-clans, vertex components, cuts, partitions,
 * Tutte and flow polynomials. A result that is not unique (a cut, a matching, a
 * tour) is checked for validity and for the optimal value.
 */
import { describe, expect, it } from 'vitest';
import {
  digraph,
  edgeChromaticNumber,
  edgeContract,
  edgeCycleMatrix,
  edgeWeight,
  findEdgeCover,
  findEdgeCut,
  findEdgeIndependentPaths,
  findFundamentalCycles,
  findGraphPartition,
  findHamiltonianPath,
  findIndependentEdgeSet,
  findIsomorphicSubgraph,
  findKClan,
  findKClub,
  findKPlex,
  findMaximumCut,
  findMinimumCostFlow,
  findPath,
  findPostmanTour,
  findSubgraphIsomorphism,
  findVertexCut,
  findVertexIndependentPaths,
  flowPolynomial,
  graph,
  graphAutomorphismGroup,
  graphCenter,
  graphComplement,
  graphDensity,
  graphJoin,
  graphLayout,
  graphLinkEfficiency,
  graphPeriphery,
  graphPower,
  graphProduct,
  graphRadius,
  graphReciprocity,
  gridGraph,
  groupOrder,
  hararyGraph,
  hasEdge,
  hitsCentrality,
  hypercubeGraph,
  incidenceMatrix,
  isEdgeTransitiveGraph,
  isEulerianGraph,
  isIsomorphicSubgraph,
  isKEdgeConnectedGraph,
  isKVertexConnectedGraph,
  isVertexTransitiveGraph,
  kCoreComponents,
  kEdgeConnectedComponents,
  kVertexConnectedComponents,
  knightTourGraph,
  lambdaComponents,
  lineGraph,
  linkRankCentrality,
  localClusteringCoefficient,
  luccioSamiComponents,
  meanClusteringCoefficient,
  meanDegreeConnectivity,
  meanGraphDistance,
  meanNeighborDegree,
  petersenGraph,
  torusGraph,
  tuttePolynomial,
  vertexConnectivity,
  vertexEccentricity,
  type Graph,
  type GraphProductKind,
} from '../../../src/index.js';
import ref from './graph-theory-1660-ref.json' with { type: 'json' };

type Row = readonly number[];

interface GraphRecord {
  directed: boolean;
  n: number;
  edges: number[][];
  complement: number[][];
  line: number[][];
  power2: number[][];
  density: number;
  eccentricity: (number | null)[];
  weighted_eccentricity: (number | null)[];
  radius: number | null;
  center: number[];
  periphery: number[];
  mean_distance: number | null;
  mean_weighted_distance: number | null;
  eulerian: boolean;
  core2: number[][];
  core3: number[][];
  edge_components: Record<string, number[][]>;
  vertex_components: Record<string, number[][]>;
  lambda: number[][];
  ls: number[][];
  edge_connectivity: number;
  weighted_cut: number;
  vertex_connectivity: number;
  chromatic_index: number;
  matching: number;
  matching_weight: number | null;
  covered: boolean;
  plex: number[];
  club: number[];
  clan: number[];
  max_cut: number[];
  bisection: number;
  thirds: number;
  hamiltonian_path: boolean;
  postman: number | null;
  cycle_rank: number;
  average_neighbor_degree: number[];
  average_neighbor_degree_weighted: number[];
  local_clustering: number[];
  degree_connectivity?: number[];
  reciprocity?: number;
  authority: number[];
  hub: number[];
  link_rank: number[];
  st: {
    edge: number;
    weighted: number;
    vertex: number;
    shortest: number | null;
    paths_2_to_4: number;
    max_flow_cost: number;
  };
  automorphisms: number;
  vertex_transitive: boolean;
  edge_transitive: boolean;
  tutte?: number[][];
  flows?: number[];
  contract_first: number[][];
}

const records: Record<string, GraphRecord> = ref.graphs;
const finite = (x: number | null): number => x ?? Infinity;

function build({ directed, n, edges }: Pick<GraphRecord, 'directed' | 'n' | 'edges'>): Graph {
  const list = edges.map(([from, to, weight = 1]) => ({ from, to, weight }));
  return directed ? digraph(list, { numNodes: n }) : graph(list, { numNodes: n });
}

/** Sorted endpoint pairs. */
function pairs(g: Graph): number[][] {
  return g.edges.map((e) => [e.from, e.to]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
}

function expectClose(actual: Row, expected: Row, tolerance: number): void {
  expect(actual).toHaveLength(expected.length);
  actual.forEach((x, i) => {
    if (x === expected[i]) return;
    expect(Math.abs(x - expected[i])).toBeLessThanOrEqual(
      tolerance * Math.max(1, Math.abs(expected[i]))
    );
  });
}

/** Test that a walk uses existing edges only. */
function isWalk(g: Graph, walk: Row): boolean {
  return walk.slice(1).every((v, i) => hasEdge(g, [walk[i], v]));
}

/** Vertices reachable from `s` without some vertices and edges; plain search on the edge list. */
function reachable(g: Graph, s: number, noVertex: Row = [], noEdge: Row[] = []): Set<number> {
  const seen = new Set([s]);
  const cut = noEdge.map((e) => e.join());
  for (const v of seen) {
    for (const { from, to } of g.edges) {
      if (cut.includes([from, to].join())) continue;
      if (from === v && !noVertex.includes(to)) seen.add(to);
      if (!g.directed && to === v && !noVertex.includes(from)) seen.add(from);
    }
  }
  return seen;
}

function isConnectedWithout(g: Graph, noVertex: Row = [], noEdge: Row[] = []): boolean {
  const left = g.nodes.map((v) => v.id).filter((v) => !noVertex.includes(v));
  return left.every((s) => reachable(g, s, noVertex, noEdge).size === left.length);
}

const cutWeight = (g: Graph, parts: readonly Row[], weighted = true): number => {
  const part = (v: number): number => parts.findIndex((p) => p.includes(v));
  return g.edges
    .filter((e) => part(e.from) !== part(e.to))
    .reduce((acc, e) => acc + (weighted ? e.weight : 1), 0);
};

describe.each(Object.entries(records))('#1660 graph %s', (_name, r) => {
  const g = build(r);
  const vertices = g.nodes.map((v) => v.id);

  it('derives other graphs', () => {
    expect(pairs(graphComplement(g))).toEqual(r.complement);
    expect(pairs(graphPower(g, 1))).toEqual(pairs(g));
    expect(pairs(graphPower(g, 2))).toEqual(r.power2);
    expect(pairs(lineGraph(g))).toEqual(r.line);
    expect(pairs(edgeContract(g, 0))).toEqual(r.contract_first);
  });

  it('measures distances', () => {
    const hops = { weighted: false };
    expect(vertexEccentricity(g, hops)).toEqual(r.eccentricity.map(finite));
    expect(vertexEccentricity(g)).toEqual(r.weighted_eccentricity.map(finite));
    expect(graphRadius(g, hops)).toBe(finite(r.radius));
    expect(graphCenter(g, hops)).toEqual(r.center);
    expect(graphPeriphery(g, hops)).toEqual(r.periphery);
    const mean = finite(r.mean_distance);
    expectClose([meanGraphDistance(g, hops)], [mean], 1e-12);
    expectClose([meanGraphDistance(g)], [finite(r.mean_weighted_distance)], 1e-12);
    expectClose([graphLinkEfficiency(g)], [1 - mean / r.edges.length], 1e-12);
  });

  it('measures degrees and clustering', () => {
    expectClose([graphDensity(g)], [r.density], 1e-12);
    expect(isEulerianGraph(g)).toBe(r.eulerian);
    expectClose(localClusteringCoefficient(g), r.local_clustering, 1e-12);
    const mean = r.local_clustering.reduce((a, b) => a + b, 0) / r.n;
    expectClose([meanClusteringCoefficient(g)], [mean], 1e-12);
    // NetworkX uses the out-degree of the successors as its default for a directed graph.
    const direction = r.directed ? 'out' : 'all';
    expectClose(meanNeighborDegree(g, { direction }), r.average_neighbor_degree, 1e-12);
    expectClose(
      meanNeighborDegree(g, { direction, weighted: true }),
      r.average_neighbor_degree_weighted,
      1e-12
    );
    if (r.degree_connectivity !== undefined) {
      expectClose(meanDegreeConnectivity(g), r.degree_connectivity, 1e-12);
    }
    expectClose([graphReciprocity(g)], [r.reciprocity ?? 1], 1e-12);
  });

  it('computes HITS and link-rank centrality', async () => {
    const { authority, hub } = hitsCentrality(g);
    expectClose(authority, r.authority, 1e-9);
    expectClose(hub, r.hub, 1e-9);
    expectClose(await linkRankCentrality(g), r.link_rank, 1e-9);
  });

  it('finds cores and components', () => {
    expect(kCoreComponents(g, 2)).toEqual(r.core2);
    expect(kCoreComponents(g, 3)).toEqual(r.core3);
    for (const k of [1, 2, 3]) {
      expect(kEdgeConnectedComponents(g, k)).toEqual(r.edge_components[k]);
      expect(kVertexConnectedComponents(g, k)).toEqual(r.vertex_components[k]);
      expect(isKEdgeConnectedGraph(g, k)).toBe(r.edge_connectivity >= k);
      expect(isKVertexConnectedGraph(g, k)).toBe(r.vertex_connectivity >= k);
    }
    expect(lambdaComponents(g)).toEqual(r.lambda);
    expect(lambdaComponents(g, [0])).toEqual(r.lambda.filter((s) => s.includes(0)));
    expect(luccioSamiComponents(g)).toEqual(r.ls);
  });

  it('finds minimum cuts', () => {
    const cut = findEdgeCut(g, { weighted: false });
    expect(cut).toHaveLength(r.edge_connectivity);
    expect(isConnectedWithout(g, [], cut)).toBe(false);
    const heavy = findEdgeCut(g);
    const weight = heavy.reduce((acc, e) => acc + edgeWeight(g, e), 0);
    expect(weight).toBe(r.weighted_cut);
    expect(isConnectedWithout(g, [], heavy)).toBe(false);

    expect(vertexConnectivity(g)).toBe(r.vertex_connectivity);
    const separator = findVertexCut(g);
    expect(separator).toHaveLength(r.vertex_connectivity);
    if (r.vertex_connectivity < r.n - 1) expect(isConnectedWithout(g, separator)).toBe(false);
  });

  it('finds cuts and disjoint paths between two vertices', () => {
    const [s, t] = [0, r.n - 1];
    const cut = findEdgeCut(g, s, t);
    expect(cut.reduce((acc, e) => acc + edgeWeight(g, e), 0)).toBe(r.st.weighted);
    expect(reachable(g, s, [], cut).has(t)).toBe(false);

    const edgePaths = findEdgeIndependentPaths(g, s, t);
    expect(edgePaths).toHaveLength(r.st.edge);
    const used = edgePaths.flatMap((p) =>
      p.slice(1).map((v, i) => (r.directed || p[i] < v ? [p[i], v] : [v, p[i]]).join())
    );
    expect(new Set(used).size).toBe(used.length);

    const vertexPaths = findVertexIndependentPaths(g, s, t);
    expect(vertexPaths).toHaveLength(r.st.vertex);
    expect(vertexConnectivity(g, s, t)).toBe(r.st.vertex);
    const inner = vertexPaths.flatMap((p) => p.slice(1, -1));
    expect(new Set(inner).size).toBe(inner.length);
    for (const p of [...edgePaths, ...vertexPaths]) {
      expect([p[0], p[p.length - 1]]).toEqual([s, t]);
      expect(isWalk(g, p)).toBe(true);
    }
    if (hasEdge(g, [s, t])) {
      expect(() => findVertexCut(g, s, t)).toThrow(RangeError);
    } else {
      const separator = findVertexCut(g, s, t);
      expect(separator).toHaveLength(r.st.vertex);
      expect(reachable(g, s, separator).has(t)).toBe(false);
    }
  });

  it('finds paths with length bounds', () => {
    const [s, t] = [0, r.n - 1];
    const shortest = findPath(g, s, t);
    expect(shortest.map((p) => p.length - 1)).toEqual(
      r.st.shortest === null ? [] : [r.st.shortest]
    );
    const all = findPath(g, s, t, { minLength: 2, maxLength: 4, maxPaths: Infinity });
    expect(all).toHaveLength(r.st.paths_2_to_4);
    expect(new Set(all.map((p) => p.join())).size).toBe(all.length);
    for (const p of all) {
      expect(isWalk(g, p) && new Set(p).size === p.length).toBe(true);
      expect(p.length - 1).toBeGreaterThanOrEqual(2);
      expect(p.length - 1).toBeLessThanOrEqual(4);
    }
  });

  it('finds a minimum-cost maximum flow', () => {
    const costs = r.edges.map((_, i) => ((3 * i) % 5) + 1);
    const { cost, value, flow, edgeFlows } = findMinimumCostFlow(g, 0, r.n - 1, { costs });
    expect(value).toBe(r.st.weighted);
    expect(cost).toBe(r.st.max_flow_cost);
    edgeFlows.forEach((f, i) => expect(Math.abs(f)).toBeLessThanOrEqual(r.edges[i][2]));
    for (const v of vertices) {
      const net = vertices.reduce((acc, u) => acc + flow[v][u] - flow[u][v], 0);
      expect(net).toBe(v === 0 ? value : v === r.n - 1 ? 0 - value : 0);
    }
  });

  it('finds matchings, covers and colorings', () => {
    const matching = findIndependentEdgeSet(g);
    expect(matching).toHaveLength(r.matching);
    expect(new Set(matching.flat()).size).toBe(2 * r.matching);
    if (r.matching_weight !== null) {
      const heavy = findIndependentEdgeSet(g, { weighted: true });
      expect(new Set(heavy.flat()).size).toBe(2 * heavy.length);
      expect(heavy.reduce((acc, e) => acc + edgeWeight(g, e), 0)).toBe(r.matching_weight);
    }
    const cover = findEdgeCover(g);
    expect(cover).toHaveLength(r.covered ? r.n - r.matching : 0);
    if (r.covered) expect(new Set(cover.flat()).size).toBe(r.n);
    expect(edgeChromaticNumber(g)).toBe(r.chromatic_index);
  });

  it('finds the largest cohesive groups', () => {
    [1, 2, 3].forEach((k, i) => {
      expect(findKPlex(g, k)).toHaveLength(r.plex[i]);
      expect(findKClub(g, k)).toHaveLength(r.club[i]);
      expect(findKClan(g, k)).toHaveLength(r.clan[i]);
    });
  });

  it('finds the maximum cut and the best partitions', () => {
    const weighted = findMaximumCut(g);
    expect(weighted.value).toBe(r.max_cut[0]);
    expect(cutWeight(g, weighted.partition)).toBe(r.max_cut[0]);
    expect(findMaximumCut(g, { weighted: false }).value).toBe(r.max_cut[1]);

    const halves = findGraphPartition(g);
    expect(halves.map((p) => p.length)).toEqual([Math.ceil(r.n / 2), Math.floor(r.n / 2)]);
    expect(cutWeight(g, halves)).toBe(r.bisection);
    const thirds = findGraphPartition(g, 3, { exact: true });
    expect(thirds.flat().sort((a, b) => a - b)).toEqual(vertices);
    expect(cutWeight(g, thirds)).toBe(r.thirds);
  });

  it('finds Hamiltonian paths and postman tours', () => {
    const path = findHamiltonianPath(g);
    expect(path).toHaveLength(r.hamiltonian_path ? r.n : 0);
    expect(new Set(path).size).toBe(path.length);
    expect(isWalk(g, path)).toBe(true);

    const tour = findPostmanTour(g);
    if (r.postman === null) {
      expect(tour).toEqual([]);
      return;
    }
    expect(tour[0]).toBe(tour[tour.length - 1]);
    const steps = tour.slice(1).map((v, i): [number, number] => [tour[i], v]);
    expect(steps.reduce((acc, e) => acc + edgeWeight(g, e), 0)).toBe(r.postman);
    const walked = new Set(
      steps.flatMap(([a, b]) => (r.directed ? [`${a},${b}`] : [`${a},${b}`, `${b},${a}`]))
    );
    expect(g.edges.every((e) => walked.has(`${e.from},${e.to}`))).toBe(true);
  });

  it('gives a basis of the cycle space', () => {
    const matrix = edgeCycleMatrix(g);
    const cycles = findFundamentalCycles(g);
    expect(matrix).toHaveLength(r.cycle_rank);
    expect(cycles).toHaveLength(r.cycle_rank);
    cycles.forEach((cycle, row) => {
      cycle.forEach(([, to], i) => expect(cycle[(i + 1) % cycle.length][0]).toBe(to));
      expect(matrix[row].filter((x) => x !== 0)).toHaveLength(cycle.length);
      // Each cycle has an edge that no other cycle has, so the rows are independent.
      const own = matrix[row].some(
        (x, e) => x !== 0 && matrix.every((q, i) => i === row || q[e] === 0)
      );
      expect(own).toBe(true);
    });
    const incidence = incidenceMatrix(g);
    for (const line of incidence) {
      for (const row of matrix) {
        const total = line.reduce((acc, x, e) => acc + x * row[e], 0);
        expect(r.directed ? total : total % 2).toBe(0);
      }
    }
  });

  it('describes the automorphism group', () => {
    const group = graphAutomorphismGroup(g);
    expect(Number(groupOrder(group))).toBe(r.automorphisms);
    expect(isVertexTransitiveGraph(g)).toBe(r.vertex_transitive);
    expect(isEdgeTransitiveGraph(g)).toBe(r.edge_transitive);
  });
});

describe('#1660 Tutte and flow polynomials', () => {
  const small = Object.entries(records).filter(([, r]) => r.tutte !== undefined);

  it.each(small)('of %s', (_name, r) => {
    const g = build(r);
    expect(tuttePolynomial(g)).toEqual(r.tutte);
    expect(tuttePolynomial(g, 2, 2)).toBe(2 ** r.edges.length);
    const flow = flowPolynomial(g);
    r.flows?.forEach((count, i) => {
      expect(flowPolynomial(g, i + 1)).toBe(count);
      expect(flow.reduceRight((acc, c) => acc * (i + 1) + c, 0)).toBe(count);
    });
  });
});

describe('#1660 subgraph isomorphism (NetworkX VF2)', () => {
  const list = (n: number, edges: number[][], directed = false): Graph =>
    build({ n, edges, directed });
  const patterns: Record<string, Graph> = {
    triangle: list(3, [
      [0, 1],
      [1, 2],
      [0, 2],
    ]),
    path4: list(4, [
      [0, 1],
      [1, 2],
      [2, 3],
    ]),
    star4: list(4, [
      [0, 1],
      [0, 2],
      [0, 3],
    ]),
    square: list(4, [
      [0, 1],
      [1, 2],
      [2, 3],
      [0, 3],
    ]),
    dipath3: list(
      3,
      [
        [0, 1],
        [1, 2],
      ],
      true
    ),
    dicycle3: list(
      3,
      [
        [0, 1],
        [1, 2],
        [2, 0],
      ],
      true
    ),
  };
  const maxSolutions = Infinity;

  it.each(Object.entries(ref.subgraphs))('counts the copies in %s', (name, expected) => {
    const host = build(records[name]);
    for (const [key, counts] of Object.entries(expected)) {
      const pattern = patterns[key];
      const maps = findSubgraphIsomorphism(pattern, host, { maxSolutions });
      expect(maps).toHaveLength(counts.maps);
      for (const m of maps) {
        expect(pattern.edges.every((e) => hasEdge(host, [m[e.from], m[e.to]]))).toBe(true);
      }
      expect(findSubgraphIsomorphism(pattern, host, { induced: true, maxSolutions })).toHaveLength(
        counts.induced_maps
      );
      expect(findIsomorphicSubgraph(host, pattern, { maxSolutions })).toHaveLength(counts.copies);
      expect(findIsomorphicSubgraph(host, pattern, { induced: true, maxSolutions })).toHaveLength(
        counts.induced_copies
      );
      expect(isIsomorphicSubgraph(pattern, host)).toBe(counts.maps > 0);
    }
  });
});

describe('#1660 products, joins and families (NetworkX)', () => {
  const p3 = build({
    n: 3,
    directed: false,
    edges: [
      [0, 1],
      [1, 2],
    ],
  });
  const c4 = build({
    n: 4,
    directed: false,
    edges: [
      [0, 1],
      [0, 3],
      [1, 2],
      [2, 3],
    ],
  });

  it('multiplies graphs', () => {
    for (const [kind, edges] of Object.entries(ref.products.path3_cycle4)) {
      expect(pairs(graphProduct(p3, c4, kind as GraphProductKind)), kind).toEqual(edges);
    }
    const tournament = build({
      n: 3,
      directed: true,
      edges: [
        [0, 1],
        [0, 2],
        [1, 2],
      ],
    });
    const arc = build({ n: 2, directed: true, edges: [[0, 1]] });
    for (const [kind, edges] of Object.entries(ref.products.tournament3_arc)) {
      expect(pairs(graphProduct(tournament, arc, kind as GraphProductKind)), kind).toEqual(edges);
    }
    expect(graphProduct(p3, c4).nodes[5].attributes?.pair).toEqual([1, 1]);
  });

  it('joins graphs', () => {
    expect(pairs(graphJoin(p3, c4))).toEqual(ref.join_path3_cycle4);
  });

  it('builds grids, tori and hypercubes', () => {
    const { families } = ref;
    expect(pairs(gridGraph([3, 4]))).toEqual(families.grid_3_4);
    expect(pairs(gridGraph([2, 3, 2]))).toEqual(families.grid_2_3_2);
    expect(pairs(torusGraph([3, 4]))).toEqual(families.torus_3_4);
    expect(pairs(torusGraph([3, 3, 3]))).toEqual(families.torus_3_3_3);
    for (const [d, edges] of Object.entries(families.hypercube)) {
      expect(pairs(hypercubeGraph(Number(d)))).toEqual(edges);
    }
  });

  it('builds Harary and knight graphs', () => {
    const { families } = ref;
    for (const [key, edges] of Object.entries(families.harary)) {
      const [k, n] = key.split(',').map(Number);
      const g = hararyGraph(k, n);
      // The fewest edges for connectivity k; the labels can differ from NetworkX.
      expect(g.edges).toHaveLength(edges.length);
      expect(vertexConnectivity(g)).toBe(k);
      expect(isIsomorphicSubgraph(g, build({ n, directed: false, edges }))).toBe(true);
    }
    expect(pairs(knightTourGraph(3, 4))).toEqual(families.knight_3_4);
    expect(pairs(knightTourGraph(5, 5))).toEqual(families.knight_5_5);
  });

  it('knows the groups of the Petersen graph and the 4-cube', () => {
    expect(groupOrder(graphAutomorphismGroup(petersenGraph()))).toBe(120n);
    expect(groupOrder(graphAutomorphismGroup(hypercubeGraph(4)))).toBe(384n);
  });
});

describe('#1660 layouts (NetworkX drawing.layout)', () => {
  const { layouts } = ref;
  const g = build({ n: 9, directed: false, edges: layouts.edges });
  const close = (actual: Row[], expected: Row[], tolerance: number): void =>
    actual.forEach((p, i) => expectClose(p, expected[i], tolerance));

  it('matches the spring layout from the same start', () => {
    const initial = layouts.initial as [number, number][];
    // 50 force iterations amplify rounding.
    close(graphLayout(g, { method: 'spring', initial }), layouts.spring, 1e-9);
  });

  it('matches the circular and bipartite layouts', () => {
    close(graphLayout(g, { method: 'circular' }), layouts.circular, 1e-6);
    const k34 = build({
      n: 7,
      directed: false,
      edges: [0, 1, 2].flatMap((a) => [3, 4, 5, 6].map((b) => [a, b])),
    });
    close(graphLayout(k34, { method: 'bipartite' }), layouts.bipartite_k34, 1e-9);
  });

  it('matches the spectral layout up to the sign of each axis', () => {
    const p7 = build({ n: 7, directed: false, edges: [0, 1, 2, 3, 4, 5].map((v) => [v, v + 1]) });
    const actual = graphLayout(p7, { method: 'spectral' });
    [0, 1].forEach((axis) => {
      const expected = layouts.spectral_path7.map((p) => p[axis]);
      const sign = Math.sign(actual[0][axis] * expected[0]);
      expectClose(
        actual.map((p) => sign * p[axis]),
        expected,
        1e-9
      );
    });
  });
});
