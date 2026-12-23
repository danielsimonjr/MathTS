/**
 * Graph and network functions part 2 (#1660). Edge access and predicates, combinations of graphs,
 * cuts and connectivity, matchings and flows, searches, automorphisms, polynomials, measures,
 * families, layout and presentation.
 *
 * @packageDocumentation
 */

export type { EdgePair, GraphDistanceOptions, GraphEdgeRef } from './graph-internals.js';

export {
  edgeContract,
  edgeDelete,
  edgeIndex,
  edgeList,
  edgeRules,
  edgeTaggedGraph,
  edgeTags,
  edgeWeight,
  hasEdge,
  incidenceList,
  indexEdgeTaggedGraph,
  indexGraph,
  isEdgeCover,
  isEdgeTaggedGraph,
  isEdgeWeightedGraph,
  isEmptyGraph,
  isEulerianGraph,
  isGraph,
  isIndependentEdgeSet,
  isIndependentVertexSet,
  isLoopFreeGraph,
  setEdgeWeight,
  type EdgeTag,
  type EdgeTaggedGraphOptions,
  type GraphContractOptions,
  type TaggedEdgeSpec,
} from './edge-accessors.js';

export {
  graphComplement,
  graphDifference,
  graphDisjointUnion,
  graphIntersection,
  graphJoin,
  graphPower,
  graphProduct,
  graphSum,
  lineGraph,
  type GraphProductKind,
} from './graph-combinators.js';

export {
  findEdgeCut,
  findEdgeIndependentPaths,
  findVertexCut,
  findVertexIndependentPaths,
  isKEdgeConnectedGraph,
  isKVertexConnectedGraph,
  kCoreComponents,
  kEdgeConnectedComponents,
  kVertexConnectedComponents,
  lambdaComponents,
  luccioSamiComponents,
  type EdgeCutOptions,
  type KCoreOptions,
} from './cuts-connectivity.js';

export {
  findEdgeCover,
  findIndependentEdgeSet,
  findPostmanTour,
  maximumBipartiteMatching,
  type IndependentEdgeSetOptions,
  type MaximumBipartiteMatchingOptions,
} from './matching-tours.js';

export {
  findMinimumCostFlow,
  type MinimumCostFlowOptions,
  type MinimumCostFlowResult,
} from './min-cost-flow.js';

export {
  findGraphPartition,
  findMaximumCut,
  type GraphPartitionOptions,
  type MaximumCutOptions,
  type MaximumCutResult,
} from './graph-partition.js';

export {
  findHamiltonianPath,
  findIsomorphicSubgraph,
  findPath,
  findSubgraphIsomorphism,
  isIsomorphicSubgraph,
  type FindPathOptions,
  type HamiltonianPathOptions,
  type SubgraphIsomorphismOptions,
} from './path-subgraph-search.js';

export {
  edgeChromaticNumber,
  findKClan,
  findKClub,
  findKPlex,
} from './cohesive-coloring-search.js';

export {
  edgeCycleMatrix,
  findFundamentalCycles,
  flowPolynomial,
  type GraphPolynomialOptions,
} from './cycles-polynomials.js';

export { graphAutomorphismGroup, isEdgeTransitiveGraph } from './automorphisms.js';

export {
  graphCenter,
  graphDensity,
  graphHub,
  graphLinkEfficiency,
  graphPeriphery,
  graphRadius,
  graphReciprocity,
  hitsCentrality,
  linkRankCentrality,
  localClusteringCoefficient,
  meanClusteringCoefficient,
  meanDegreeConnectivity,
  meanGraphDistance,
  meanNeighborDegree,
  type HitsCentralityResult,
  type NeighborDegreeOptions,
  type NeighborDirection,
} from './graph-measures.js';

export {
  expressionGraph,
  gridGraph,
  hararyGraph,
  hypercubeGraph,
  incidenceGraph,
  kirchhoffGraph,
  knightTourGraph,
} from './graph-families.js';

export {
  graphLayout,
  type GraphLayoutMethod,
  type GraphLayoutOptions,
  type GraphPoint,
} from './graph-layout.js';

export {
  edgeLabels,
  edgeShapeFunction,
  edgeStyle,
  graphHighlight,
  graphHighlightStyle,
  setEdgeLabels,
  setEdgeShapeFunction,
  setEdgeStyle,
  setGraphHighlight,
  setGraphHighlightStyle,
  type EdgeLabelRule,
  type EdgeShapeFunction,
  type EdgeStyleSpec,
  type GraphHighlightInput,
  type GraphHighlightSpec,
  type GraphHighlightStyleSpec,
  type GraphShapePrimitive,
  type VertexStyleSpec,
} from './graph-presentation.js';
