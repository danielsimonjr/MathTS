/**
 * Graphs and networks parity suite part 2/3 (`#1660` / `FN-GRAPH-1-p2`):
 *
 * - Edge accessors, editing, metadata, and predicates (`edgeList`, `edgeRules`,
 *   `edgeIndex`, `edgeQ`, `edgeWeight`, `edgeWeightedGraphQ`, `edgeTags`,
 *   `edgeTaggedGraphQ`, `edgeLabels`, `edgeStyle`, `edgeShapeFunction`,
 *   `edgeContract`, `edgeDelete`, `graphQ`, `emptyGraphQ`, `loopFreeGraphQ`,
 *   `eulerianGraphQ`, `edgeCoverQ`, `independentEdgeSetQ`, `independentVertexSetQ`,
 *   `graphDensity`, `graphReciprocity`)
 * - Graph combinators, indexing, layout & highlight (`graphComplement`,
 *   `graphDifference`, `graphIntersection`, `graphDisjointUnion`, `graphJoin`,
 *   `graphSum`, `graphPower`, `graphProduct`, `lineGraph`, `indexGraph`,
 *   `indexEdgeTaggedGraph`, `graphHighlight`, `graphHighlightStyle`, `graphLayout`)
 * - Deterministic generators (`edgeTaggedGraph`, `gridGraph`, `hararyGraph`,
 *   `hypercubeGraph`, `knightTourGraph`, `kirchhoffGraph`, `incidenceGraph`,
 *   `incidenceList`, `expressionGraph`)
 * - SciPy `csgraph` parity (`johnson`, `maximumBipartiteMatching` /
 *   `maximum_bipartite_matching`)
 * - Distances, centralities, clustering & connectivity components (`graphRadius`,
 *   `graphCenter`, `graphPeriphery`, `meanGraphDistance`, `graphLinkEfficiency`,
 *   `graphHub`, `hitsCentrality`, `linkRankCentrality`, `localClusteringCoefficient`,
 *   `meanClusteringCoefficient`, `meanNeighborDegree`, `meanDegreeConnectivity`,
 *   `kCoreComponents`, `kEdgeConnectedComponents`, `kEdgeConnectedGraphQ`,
 *   `kVertexConnectedComponents`, `kVertexConnectedGraphQ`, `lambdaComponents`,
 *   `luccioSamiComponents`)
 * - Cuts, flows, paths, matching, covers, cycles, cohesive subgroups & polynomials
 *   (`findPath`, `findEdgeIndependentPaths`, `findVertexIndependentPaths`,
 *   `findEdgeCut`, `findVertexCut`, `findMinimumCostFlow`, `findIndependentEdgeSet`,
 *   `findEdgeCover`, `findPostmanTour`, `findFundamentalCycles`, `edgeCycleMatrix`,
 *   `findHamiltonianPath`, `findMaximumCut`, `findGraphPartition`,
 *   `edgeChromaticNumber`, `findKPlex`, `findKClub`, `findKClan`, `flowPolynomial`)
 * - Subgraph isomorphism, automorphisms & edge transitivity (`findSubgraphIsomorphism`,
 *   `findIsomorphicSubgraph`, `isomorphicSubgraphQ`, `graphAutomorphismGroup`,
 *   `edgeTransitiveGraphQ`)
 *
 * @packageDocumentation
 */

export type {
  GraphP2Edge,
  GraphP2EdgeAggregation,
  GraphP2EdgeSpec,
  GraphP2Input,
  GraphP2Node,
  GraphP2Object,
  GraphP2ToAdjacencyOptions,
  GraphP2VertexRef,
} from './p2-core.js';

export {
  edgeContract,
  edgeCoverQ,
  edgeDelete,
  edgeIndex,
  edgeLabels,
  edgeList,
  edgeQ,
  edgeRules,
  edgeShapeFunction,
  edgeStyle,
  edgeTaggedGraphQ,
  edgeTags,
  edgeWeight,
  edgeWeightedGraphQ,
  emptyGraphQ,
  eulerianGraphQ,
  graphDensity,
  graphQ,
  graphReciprocity,
  independentEdgeSetQ,
  independentVertexSetQ,
  loopFreeGraphQ,
  type GraphP2EdgeContractOptions,
  type GraphP2EdgeIndexOptions,
  type GraphP2EdgeListOptions,
  type GraphP2EdgeRule,
  type GraphP2EdgeShapeCallback,
  type GraphP2EdgeShapePreset,
} from './p2-edges-predicates.js';

export {
  edgeTaggedGraph,
  expressionGraph,
  gridGraph,
  hararyGraph,
  hypercubeGraph,
  incidenceGraph,
  incidenceList,
  kirchhoffGraph,
  knightTourGraph,
  type EdgeTaggedGraphOptions,
  type GraphP2GeneratorOptions,
  type IncidenceGraphOptions,
  type KirchhoffGraphOptions,
} from './p2-generators.js';

export {
  graphComplement,
  graphDifference,
  graphDisjointUnion,
  graphHighlight,
  graphHighlightStyle,
  graphIntersection,
  graphJoin,
  graphLayout,
  graphPower,
  graphProduct,
  graphSum,
  indexEdgeTaggedGraph,
  indexGraph,
  lineGraph,
  type GraphP2HighlightTarget,
  type GraphP2IntersectionOptions,
  type GraphP2LayoutMethod,
  type GraphP2LayoutOptions,
  type GraphP2LayoutResult,
  type GraphP2ProductType,
} from './p2-combinators.js';

export {
  csgraphJohnson as johnson,
  maximumBipartiteMatching,
  maximumBipartiteMatching as maximum_bipartite_matching,
  type BipartiteMatchingPermType,
  type GraphP2JohnsonOptions,
  type GraphP2JohnsonResult,
  type MaximumBipartiteMatchingOptions,
} from './p2-csgraph.js';

export {
  graphCenter,
  graphHub,
  graphLinkEfficiency,
  graphPeriphery,
  graphRadius,
  hitsCentrality,
  kCoreComponents,
  kEdgeConnectedComponents,
  kEdgeConnectedGraphQ,
  kVertexConnectedComponents,
  kVertexConnectedGraphQ,
  lambdaComponents,
  linkRankCentrality,
  localClusteringCoefficient,
  luccioSamiComponents,
  meanClusteringCoefficient,
  meanDegreeConnectivity,
  meanGraphDistance,
  meanNeighborDegree,
  type GraphP2DistanceOptions,
  type HitsCentralityOptions,
  type HitsCentralityResult,
  type LinkRankCentralityOptions,
} from './p2-measures-components.js';

export {
  findEdgeCover,
  findEdgeCut,
  findEdgeIndependentPaths,
  findIndependentEdgeSet,
  findMinimumCostFlow,
  findPath,
  findPostmanTour,
  findVertexCut,
  findVertexIndependentPaths,
  type FindEdgeCutOptions,
  type FindEdgeCutResult,
  type FindMinimumCostFlowOptions,
  type FindMinimumCostFlowResult,
  type FindPathLengthSpec,
  type FindPostmanTourResult,
  type MinCostEdgeFlow,
} from './p2-cuts-flows.js';

export {
  edgeChromaticNumber,
  edgeCycleMatrix,
  findFundamentalCycles,
  findGraphPartition,
  findHamiltonianPath,
  findKClan,
  findKClub,
  findKPlex,
  findMaximumCut,
  flowPolynomial,
  type CohesiveSubgroupOptions,
  type FindGraphPartitionOptions,
  type FindGraphPartitionResult,
  type FindMaximumCutOptions,
  type FindMaximumCutResult,
} from './p2-combinatorial.js';

export {
  edgeTransitiveGraphQ,
  findIsomorphicSubgraph,
  findSubgraphIsomorphism,
  graphAutomorphismGroup,
  isomorphicSubgraphQ,
  type GraphAutomorphismGroupResult,
  type GraphAutomorphismOptions,
  type SubgraphIsomorphismOptions,
} from './p2-isomorphism.js';
