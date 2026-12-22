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

export type {
  P3AffineTransformObject,
  P3MeshCellEntry,
  P3MeshCellMap,
  P3MeshObject,
  P3MeshOptionDescriptor,
  P3PolygonObject,
  P3PolyhedronObject,
  P3RegionObject,
} from './regions/p3-shared.js';

export {
  maxCellMeasure,
  meshCellCentroid,
  meshCellCount,
  meshCellHighlight,
  meshCellIndex,
  meshCellLabel,
  meshCellMarker,
  meshCellMeasure,
  meshCellQuality,
  meshCellShapeFunction,
  meshCellStyle,
  meshCells,
  meshCoordinates,
  meshPrimitives,
  meshQualityGoal,
  meshRefinementFunction,
  meshRegionQ,
  nearestMeshCells,
  reconstructionMesh,
  remesh,
  repairMesh,
  simplifyMesh,
} from './regions/p3-mesh-core.js';
export type {
  P3MeshInput,
  P3MeshPrimitive,
  P3MeshRefinementPredicate,
  P3NearestMeshCellResult,
  P3ReconstructionMeshOptions,
  P3RemeshOptions,
  P3RepairMeshOptions,
  P3SimplifyMeshOptions,
} from './regions/p3-mesh-core.js';

export {
  mengerMesh,
  midpoint,
  negativelyOrientedPoints,
  octahedron,
  outerPolygon,
  outerPolyhedron,
  parallelepiped,
  parallelogram,
  parametricRegion,
  peanoCurve,
  perpendicularBisector,
  polygonCoordinates,
  polyhedronCoordinates,
  polyhedronDecomposition,
  polyhedronGenus,
  positivelyOrientedPoints,
  prism,
  pyramid,
  randomPolygon,
  randomPolyhedron,
  rectangle,
  shellRegion,
  sierpinskiCurve,
  sierpinskiMesh,
  simplePolygonQ,
  simplePolyhedronQ,
} from './regions/p3-primitives-polyhedra.js';
export type {
  P3BisectorRegion,
  P3ParallelepipedRegion,
  P3ParallelogramRegion,
  P3ParametricRegionObject,
  P3ParametricRegionOptions,
  P3RandomPolygonOptions,
  P3RandomPolyhedronOptions,
  P3RectangleRegion,
  P3SpaceFillingCurveResult,
} from './regions/p3-primitives-polyhedra.js';

export {
  momentOfInertia,
  regionBoundary,
  regionBounds,
  regionCongruent,
  regionConvert,
  regionDilation,
  regionDisjoint,
  regionDistanceFunction,
  regionEmbeddingDimension,
  regionEqual,
  regionErosion,
  regionFarthestDistance,
  regionFit,
  regionHausdorffDistance,
  regionMemberFunction,
  regionMoment,
  regionNearestFunction,
  regionProduct,
  regionQ,
  regionResize,
  regionSimilar,
  regionSymmetricDifference,
  regionWithin,
  shortestCurveDistance,
} from './regions/p3-region-algebra.js';
export type {
  P3MomentOfInertiaOptions,
  P3RegionConvertTarget,
  P3RegionDistanceFn,
  P3RegionFitResult,
  P3RegionFitShape,
  P3RegionMemberFn,
  P3RegionNearestFn,
  P3RegionNumericOptions,
} from './regions/p3-region-algebra.js';

export {
  nearestFunction,
  pointDensityFunction,
  pointStatisticFunction,
  regionGaussianCurvature,
  regionMaxCurvature,
  regionMeanCurvature,
  regionMinCurvature,
  ripleyRassonRegion,
} from './regions/p3-curvature-spatial.js';
export type {
  P3NearestFn,
  P3NearestFunctionOptions,
  P3NearestMatch,
  P3NearestMetric,
  P3NearestQueryOptions,
  P3PointDensityFn,
  P3PointDensityOptions,
  P3PointStatisticFn,
  P3PointStatisticName,
  P3PointStatisticOptions,
  P3RipleyRassonPolyhedron,
  P3RipleyRassonRegion,
} from './regions/p3-curvature-spatial.js';

export {
  RigidTransform,
  RotationSpline,
  needlemanWunschSimilarity,
  normalizedSquaredEuclideanDistance,
  reflectionTransform,
  rescalingTransform,
  rogersTanimotoDissimilarity,
  rollPitchYawAngles,
  russellRaoDissimilarity,
  shearingTransform,
} from './regions/p3-transforms-distances.js';
export type {
  P3DualQuatOptions,
  P3NeedlemanWunschOptions,
  P3RotationInput,
} from './regions/p3-transforms-distances.js';
