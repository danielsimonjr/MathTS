/**
 * Typed Geometry Functions
 *
 * Pure TypeScript implementations of geometric operations including
 * angles, products, areas, spatial queries, transforms, distances,
 * and intersections. The 2-D convex hull's coordinate sort consults the argsort
 * bridge for large n; `wasmPolicyAllows` has no argsort band (`policy.ts`).
 *
 * @packageDocumentation
 */

export { angle2D, angle3D } from './shapes/angles.js';
export { cross3D, dot3D } from './shapes/products.js';
export { triangleArea, polygonArea } from './shapes/areas.js';
export { convexHull2D, pointInPolygon } from './shapes/spatial-queries.js';
export {
  rotateVector2D,
  rotateVector3D,
  reflectVector,
  projectVector,
} from './shapes/transforms.js';
export { distance2D, distance3D, distanceND, distancePointToLine2D } from './shapes/distances.js';
export { intersectLines2D, intersectSegments2D } from './shapes/intersections.js';
export {
  type Shape,
  area,
  centroid,
  coordinateTransform,
  polygonPerimeter,
  manhattanDistance,
  chebyshevDistance,
  minkowskiDistance,
  delaunayTriangulation,
  voronoiDiagram,
  type KDTreeNode,
  kdTree,
  kdTreeNearest,
  nearestNeighbor,
} from './shapes/extended.js';
export { type HullFace3D, convexHull3D } from './shapes/convex-hull-3d.js';
export { distanceMatrix } from './shapes/distance-matrix.js';
