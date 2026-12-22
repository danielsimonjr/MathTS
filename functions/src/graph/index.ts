/**
 * Graph traversal, centrality, optimization and community detection.
 *
 * @packageDocumentation
 */

export {
  bfs,
  dfs,
  floydWarshall,
  bellmanFord,
  closenessCentrality,
  harmonicCentrality,
} from './traversal-centrality.js';
export type { BellmanFordResult } from './traversal-centrality.js';

export { maxFlow, minCut, astar, hungarian } from './optimization.js';
export type { MaxFlowResult, MinCutResult, AStarResult, HungarianResult } from './optimization.js';

export {
  graphColoring,
  maxClique,
  louvainCommunities,
  katzCentrality,
  isIsomorphic,
} from './community-coloring.js';

export { UndirectedEdge } from './p3-core.js';
export type {
  P3CsrMatrixInput,
  P3EdgeAggregation,
  P3EdgeInput,
  P3EdgeLike,
  P3Graph,
  P3GraphEdge,
  P3GraphInput,
  P3GraphNode,
  P3MatrixInput,
  P3ToAdjacencyOptions,
  P3VertexRef,
  UndirectedEdgeOptions,
  UndirectedEdgeSpec,
} from './p3-core.js';

export {
  min_weight_full_bipartite_matching,
  reconstruct_path,
  reverse_cuthill_mckee,
  structural_rank,
  yen,
} from './p3-csgraph.js';
export type {
  BipartiteMatchingResult,
  MinWeightFullBipartiteMatchingOptions,
  YenOptions,
  YenResult,
} from './p3-csgraph.js';

export {
  MeshConnectivityGraph,
  MoleculeGraph,
  MorphologicalGraph,
  NearestNeighborGraph,
  NeighborhoodGraph,
  NestGraph,
  PathGraph,
  PetersenGraph,
  RelationGraph,
  ReverseGraph,
  SimpleGraph,
  StarGraph,
  TaggedNestGraph,
  TorusGraph,
  TransitiveClosureGraph,
  TransitiveReductionGraph,
  TreeGraph,
  TuranGraph,
  UndirectedGraph,
  VertexInComponentGraph,
  VertexOutComponentGraph,
  WeightedAdjacencyGraph,
  WeightedAdjacencyMatrix,
  WheelGraph,
} from './p3-generators.js';
export type {
  FamilyUndirectedOptions,
  MeshConnectivityGraphOptions,
  MeshConnectivitySpec,
  MoleculeAtomSpec,
  MoleculeBondSpec,
  MoleculeSpec,
  MorphologicalGraphOptions,
  NearestNeighborGraphOptions,
  NeighborhoodGraphOptions,
  NestGraphOptions,
  PathGraphOptions,
  RadialFamilyGraphOptions,
  RelationGraphOptions,
  SimpleGraphP3Options,
  TaggedNestTarget,
  TransitiveClosureOptions,
  UndirectedGraphOptions,
  WeightedAdjacencyGraphOptions,
  WeightedAdjacencyMatrixOptions,
} from './p3-generators.js';

export {
  MixedGraphQ,
  MultigraphQ,
  PathGraphQ,
  PlanarFaceList,
  PlanarGraph,
  SimpleGraphQ,
  TreeGraphQ,
  TuttePolynomial,
  UndirectedGraphQ,
  VertexQ,
  VertexTransitiveGraphQ,
  VertexWeightedGraphQ,
  WeaklyConnectedGraphQ,
  WeightedGraphQ,
} from './p3-predicates-planarity.js';
export type { TuttePolynomialResult, TuttePolynomialTerm } from './p3-predicates-planarity.js';

export {
  VertexAdd,
  VertexCapacity,
  VertexContract,
  VertexCoordinates,
  VertexCount,
  VertexDelete,
  VertexInDegree,
  VertexIndex,
  VertexLabels,
  VertexList,
  VertexNormals,
  VertexOutDegree,
  VertexReplace,
  VertexShape,
  VertexShapeFunction,
  VertexSize,
  VertexStyle,
  VertexWeight,
} from './p3-vertex-ops.js';
export type {
  VertexAddSpec,
  VertexContractOptions,
  VertexPropertyValues,
  VertexReplaceRules,
  VertexShapeRenderer,
} from './p3-vertex-ops.js';

export {
  RadialityCentrality,
  ShortestPathFunction,
  StatusCentrality,
  VertexChromaticNumber,
  VertexComponent,
  VertexConnectivity,
  VertexCoverQ,
  VertexEccentricity,
  VertexInComponent,
  VertexOutComponent,
  WeaklyConnectedGraphComponents,
} from './p3-connectivity-coloring.js';
export type {
  RadialityCentralityOptions,
  RadialityMode,
  ShortestPathFunctionOptions,
  ShortestPathLookup,
  StatusCentralityOptions,
} from './p3-connectivity-coloring.js';

export {
  VertexCorrelationSimilarity,
  VertexCosineSimilarity,
  VertexDiceSimilarity,
  VertexJaccardSimilarity,
} from './p3-similarity.js';
