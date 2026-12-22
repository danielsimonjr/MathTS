export { haversine, EARTH_RADIUS_KM, slerp } from './transforms/geodesy.js';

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
} from './transforms/quaternion.js';

export * from './kernels.generated.js';
export * from './transforms/sym3.js';
export * from './transforms/mat4.js';
export * from './intersections/frustum.js';

export {
  boundingBox,
  procrustes,
  kdTreeKNN,
  kdTreeRadius,
} from './hulls-tessellation/point-sets.js';
export type { ProcrustesResult } from './hulls-tessellation/point-sets.js';

export {
  rayTriangleIntersect,
  rayPlaneIntersect,
  segmentSegmentClosest,
} from './intersections/intersect3d.js';
export type { RayHit, SegmentClosestResult } from './intersections/intersect3d.js';

export { convexHull } from './hulls-tessellation/hull.js';
export type { ConvexHullResult } from './hulls-tessellation/hull.js';
export { delaunay } from './hulls-tessellation/delaunay.js';
export type { DelaunayResult } from './hulls-tessellation/delaunay.js';
export { voronoi } from './hulls-tessellation/voronoi.js';
export type { VoronoiResult } from './hulls-tessellation/voronoi.js';
export { alphaShape } from './hulls-tessellation/alpha-shape.js';
export type { AlphaShapeResult } from './hulls-tessellation/alpha-shape.js';
export { sphericalVoronoi } from './hulls-tessellation/spherical-voronoi.js';
export type { SphericalVoronoiResult } from './hulls-tessellation/spherical-voronoi.js';
export { halfspaceIntersection } from './intersections/halfspace-intersection.js';
export type { HalfspaceIntersectionResult } from './intersections/halfspace-intersection.js';
export { massProperties, MASS_PROPERTY_SHAPES } from './polygons-predicates/mass-properties.js';
export type {
  MassProperties2D,
  MassProperties3D,
  MassPropertyShape,
  MassPropertyShapeRecord,
} from './polygons-predicates/mass-properties.js';

export {
  orient2D,
  orient3D,
  inCircle,
  pointInTriangle,
  barycentricCoordinates,
  polygonIsConvex,
} from './polygons-predicates/predicates.js';
export { polygonClip, minkowskiSum, earClipping } from './polygons-predicates/polygon-ops.js';
export {
  douglasPeucker,
  hausdorffDistance,
  frechetDistance,
  closestPair,
  minimumEnclosingCircle,
  catmullRom,
  arcLength,
  curvature,
} from './polygons-predicates/curves.js';

export * from './shapes.js';

export {
  solidRegionQ,
  spatialObservationRegionQ,
  sphere,
  sphericalShell,
  sssTriangle,
  tetrahedron,
  torus,
  triangleCenter,
  tube,
  windingCount,
  windingPolygon,
} from './regions/p4-shapes-winding.js';
export type {
  SpatialRegionObject,
  SphereSurfaceRegion,
  SphericalShellRegion,
  TetrahedronRegion,
  TorusSurfaceRegion,
  TriangleCenterName,
  TriangleGeometry,
  TriangleVertexCenterSpec,
  TubeRegion,
  WindingCountOptions,
  WindingPolygonRegion,
  WindingPolygonRule,
} from './regions/p4-shapes-winding.js';

export {
  smoothMesh,
  subdivisionRegion,
  triangulateMesh,
  truncatedPolyhedron,
  uniformPolyhedron,
} from './regions/p4-meshes-polyhedra.js';
export type {
  SmoothMeshOptions,
  SpatialMeshCells,
  SpatialMeshObject,
  SpatialPolyhedronObject,
  SubdivisionRegionObject,
  SubdivisionScheme,
  TriangulateMeshOptions,
  UniformPolyhedronName,
  UniformPolyhedronOptions,
} from './regions/p4-meshes-polyhedra.js';

export {
  sokalSneathDissimilarity,
  spatialBoundaryCorrection,
  spatialPointSelect,
  squaredEuclideanDistance,
  transformationFunction,
  transformationMatrix,
  travelDistance,
  travelTime,
  unconstrainedParameters,
  yuleDissimilarity,
} from './regions/p4-spatial-distances-transforms.js';
export type {
  NamedTransformSpec,
  SpatialBoundaryCorrectionMethod,
  SpatialBoundaryCorrectionResult,
  SpatialPointCollection,
  TransformationFunctionObject,
  TravelDistanceOptions,
  TravelMode,
  TravelTimeOptions,
  TravelWaypoint,
  UnconstrainedParametersObject,
} from './regions/p4-spatial-distances-transforms.js';
