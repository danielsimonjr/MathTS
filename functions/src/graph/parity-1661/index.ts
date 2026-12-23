/**
 * Graph and network functions part 3 (#1661). Vertex access and predicates, components and
 * neighbourhoods, similarities, conversions, graphs from functions, points, meshes, images and
 * molecules, planar drawings, and the remaining `scipy.sparse.csgraph` functions.
 *
 * @packageDocumentation
 */

export {
  hasVertex,
  isVertexCover,
  isVertexWeightedGraph,
  isWeightedGraph,
  setVertexCapacity,
  setVertexWeight,
  vertexAdd,
  vertexCapacity,
  vertexContract,
  vertexCount,
  vertexDelete,
  vertexInDegree,
  vertexIndex,
  vertexList,
  vertexOutDegree,
  vertexReplace,
  vertexWeight,
} from './vertex-accessors.js';

export {
  isWeaklyConnectedGraph,
  neighborhoodGraph,
  vertexComponent,
  vertexCorrelationSimilarity,
  vertexCosineSimilarity,
  vertexDiceSimilarity,
  vertexInComponent,
  vertexInComponentGraph,
  vertexJaccardSimilarity,
  vertexOutComponent,
  vertexOutComponentGraph,
  weaklyConnectedGraphComponents,
  type NeighborhoodDistance,
} from './vertex-neighborhoods.js';

export {
  isMixedGraph,
  isPathGraph,
  isSimpleGraph,
  isTreeGraph,
  isUndirectedGraph,
  reverseGraph,
  simpleGraph,
  transitiveClosureGraph,
  transitiveReductionGraph,
  undirectedEdge,
  undirectedGraph,
  weightedAdjacencyGraph,
  weightedAdjacencyMatrix,
  type UndirectedEdgeSpec,
  type UndirectedGraphOptions,
  type WeightedAdjacencyGraphOptions,
} from './graph-conversions.js';

export {
  meshConnectivityGraph,
  nearestNeighborGraph,
  nestGraph,
  relationGraph,
  shortestPathFunction,
  taggedNestGraph,
  vertexNormals,
  type FaceMesh,
  type GeneratedGraphOptions,
  type GraphMeshInput,
  type NearestNeighborGraphOptions,
  type PointMetric,
  type ShortestPathFunction,
  type ShortestPathFunctionOptions,
  type TaggedNestFunctions,
  type VertexNormalsOptions,
} from './generated-graphs.js';

export {
  minWeightFullBipartiteMatching,
  reverseCuthillMckee,
  structuralRank,
  yen,
  type FullBipartiteMatchingOptions,
  type FullBipartiteMatchingResult,
  type ReverseCuthillMckeeOptions,
  type YenOptions,
  type YenResult,
} from './csgraph-reordering.js';

export {
  setVertexCoordinates,
  setVertexLabels,
  setVertexShape,
  setVertexShapeFunction,
  setVertexSize,
  setVertexStyle,
  vertexCoordinates,
  vertexLabels,
  vertexShape,
  vertexShapeFunction,
  vertexSize,
  vertexStyle,
  type VertexLabelRule,
  type VertexShapeFunction,
  type VertexShapeSpec,
  type VertexSizeSpec,
} from './vertex-presentation.js';

export { morphologicalGraph, type MorphologicalGraphOptions } from './morphological-graph.js';

export {
  moleculeGraph,
  type BondOrder,
  type MoleculeAtom,
  type MoleculeGraphOptions,
  type MoleculeSpec,
} from './molecule-graph.js';

export { planarFaceList, planarGraph } from './planar-drawing.js';

// Implemented next to the #1660 functions that they share their code with.
export {
  pathGraph,
  petersenGraph,
  starGraph,
  torusGraph,
  treeGraph,
  turanGraph,
  wheelGraph,
} from '../parity-1660/graph-families.js';
export {
  radialityCentrality,
  statusCentrality,
  vertexEccentricity,
  type RadialityCentralityOptions,
  type StatusCentralityOptions,
} from '../parity-1660/graph-measures.js';
export { isVertexTransitiveGraph } from '../parity-1660/automorphisms.js';
export { tuttePolynomial } from '../parity-1660/cycles-polynomials.js';
export { vertexChromaticNumber } from '../parity-1660/cohesive-coloring-search.js';
export { vertexConnectivity } from '../parity-1660/cuts-connectivity.js';
