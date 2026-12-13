export { haversine, EARTH_RADIUS_KM, slerp } from './geodesy.js';

export {
  quaternionMultiply,
  quaternionConjugate,
  quaternionNormalize,
  quaternionInverse,
  quaternionFromAxisAngle,
  quaternionRotate,
  quaternionToRotationMatrix,
  quaternionSlerp,
  quaternionToEuler,
  quaternionLog,
  quaternionExp,
  quaternionPow,
  quaternionToAxisAngle,
  quaternionFromRotationMatrix,
  quaternionFromEuler,
} from './quaternion.js';

export * from './kernels.generated.js';
export * from './sym3.js';
export * from './mat4.js';
export * from './frustum.js';

export {
  boundingBox,
  procrustes,
  kdTreeKNN,
  kdTreeRadius,
  setIsSuperset,
  setEqual,
  setDisjoint,
} from './point-sets.js';
export type { ProcrustesResult } from './point-sets.js';

export { rayTriangleIntersect, rayPlaneIntersect, segmentSegmentClosest } from './intersect3d.js';
export type { RayHit, SegmentClosestResult } from './intersect3d.js';

export { convexHull } from './hull.js';
export type { ConvexHullResult } from './hull.js';
export { delaunay } from './delaunay.js';
export type { DelaunayResult } from './delaunay.js';
export { voronoi } from './voronoi.js';
export type { VoronoiResult } from './voronoi.js';
export { alphaShape } from './alpha-shape.js';
export type { AlphaShapeResult } from './alpha-shape.js';
export { sphericalVoronoi } from './spherical-voronoi.js';
export type { SphericalVoronoiResult } from './spherical-voronoi.js';
export { halfspaceIntersection } from './halfspace-intersection.js';
export type { HalfspaceIntersectionResult } from './halfspace-intersection.js';
export { massProperties, MASS_PROPERTY_SHAPES } from './mass-properties.js';
export type {
  MassProperties2D,
  MassProperties3D,
  MassPropertyShape,
  MassPropertyShapeRecord,
} from './mass-properties.js';

export {
  orient2D,
  orient3D,
  inCircle,
  pointInTriangle,
  barycentricCoordinates,
  polygonIsConvex,
} from './predicates.js';
export { polygonClip, minkowskiSum, earClipping } from './polygon-ops.js';
export {
  douglasPeucker,
  hausdorffDistance,
  frechetDistance,
  closestPair,
  minimumEnclosingCircle,
  catmullRom,
  arcLength,
  curvature,
} from './curves.js';
