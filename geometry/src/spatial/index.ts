/**
 * Spatial computational geometry barrel: N-D `ConvexHull`/`convhulln`,
 * `Delaunay`/`delaunayn`, `Voronoi`/`voronoin`, `KDTree`/`cKDTree`, and
 * SciPy/Mathematica distance metrics.
 *
 * @packageDocumentation
 */

export {
  ConvexHull,
  convhulln,
  type ConvexHullOptions,
  type ConvhullnResult,
} from './convex-hull.js';
export { Delaunay, delaunayn, type VertexNeighborVertices } from './delaunay-nd.js';
export { Voronoi, voronoin, type VoronoinResult } from './voronoi-nd.js';
export {
  KDTree,
  cKDTree,
  type KDTreeQueryOptions,
  type KDTreeSingleResult,
  type KDTreeVectorResult,
  type KDTreeBatchResult,
  type SparseDistanceMatrix,
} from './kdtree.js';
export {
  BrayCurtisDistance,
  CanberraDistance,
  CorrelationDistance,
  CosineDistance,
} from './distances.js';
