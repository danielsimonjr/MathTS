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
  BallRegion,
  BoundaryMeshRegionObject,
  CSGOperation,
  CSGRegionObject,
  CSGTreeNode,
  CircleRegion,
  DiscreteMeshRegionObject,
  GeometricRegionSpec,
  LinearFractionalTransformObject,
  MeshCells,
  PlanarPolygonRegionObject,
  RegionKind,
  SolidPolyhedronRegionObject,
  SphereRegion,
  TriangleRegion,
} from './regions/region-types.js';

export {
  affineHalfSpace,
  affineSpace,
  annulus,
  boundaryMeshRegionQ,
  boundedRegionQ,
  canonicalizeRegion,
  cone,
  conicHullRegion,
  constantRegionQ,
  convexRegionQ,
  csgRegion,
  csgRegionQ,
  csgRegionTree,
  cuboid,
  cylinder,
  diskSegment,
  ellipsoid,
  emptyRegion,
  filledTorus,
  fullRegion,
  halfPlane,
  hyperplane,
  infinitePlane,
  inverseTransformedRegion,
} from './regions/region-primitives.js';
export type {
  AffineHalfSpaceRegion,
  AffineSpaceRegion,
  AnnulusRegion,
  ConeRegion,
  ConicHullRegionObject,
  CuboidRegion,
  CylinderRegion,
  DiskSegmentRegion,
  EllipsoidRegion,
  EmptyRegionObject,
  FilledTorusRegion,
  FullRegionObject,
  HalfPlaneRegion,
  HyperplaneRegion,
  InfinitePlaneRegion,
  InverseTransformedRegionObject,
} from './regions/region-primitives.js';

export {
  aasTriangle,
  asaTriangle,
  canonicalizePolygon,
  circleThrough,
  circumscribedBall,
  circumsphere,
  collinearPoints,
  coplanarPoints,
  crossingCount,
  crossingPolygon,
  eulerAngles,
  innerPolygon,
  inscribedBall,
  insphere,
} from './regions/triangles-spheres-predicates.js';
export type {
  CrossingCountOptions,
  EulerOrderSpec,
} from './regions/triangles-spheres-predicates.js';

export {
  adjacentMeshCells,
  arrayMesh,
  augmentedPolyhedron,
  beveledPolyhedron,
  boundaryDiscretizeRegion,
  boundaryMesh,
  canonicalizePolyhedron,
  concaveHullMesh,
  connectedMeshComponents,
  convexPolyhedronQ,
  dimensionalMeshComponents,
  discretizeRegion,
  dualPolyhedron,
  eulerCharacteristic,
  findMeshDefects,
  gradientFittedMesh,
  innerPolyhedron,
} from './regions/meshes-polyhedra.js';
export type {
  AdjacentMeshCellsOptions,
  DualPolyhedronOptions,
  GradientFittedMeshOptions,
  MeshCellSpec,
  MeshDefectsResult,
  RegionDiscretizeOptions,
} from './regions/meshes-polyhedra.js';

export { cantorMesh, findCurvePath, hilbertCurve, kochCurve } from './regions/fractals-curves.js';
export type { FindCurvePathOptions } from './regions/fractals-curves.js';

export {
  binaryDistance,
  canonicalWarpingDistance,
  damerauLevenshteinDistance,
  diceDissimilarity,
  distanceTransform,
  featureDistance,
  geodesicClosing,
  geodesicDilation,
  geodesicErosion,
  geodesicOpening,
  geometricMeanFilter,
  jaccardDissimilarity,
} from './regions/distances-morphology.js';
export type {
  CanonicalWarpingOptions,
  DistanceTransformMetric,
  FeatureDistanceOptions,
  GeodesicMorphologyOptions,
} from './regions/distances-morphology.js';

export {
  astroAngularSeparation,
  astroPosition,
  geoBoundingBox,
  geoBounds,
  geoDestination,
  geoDirection,
  geoDisplacement,
  geoPosition,
  latitude,
  latitudeLongitude,
  longitude,
} from './regions/geodesy-astro.js';
export type {
  AstroFrame,
  AstroPositionObject,
  AstroPositionOptions,
  AstroSeparationOptions,
  GeoBoundingBoxResult,
  GeoDisplacementObject,
  GeoModel,
  GeoOptions,
  GeoPositionInput,
  GeoPositionObject,
} from './regions/geodesy-astro.js';

export {
  annotation,
  geometricAssertion,
  geometricSolveValues,
  geometricStep,
  geometricTest,
  geometricTransformation,
  inverseFunction,
  linearFractionalTransform,
} from './regions/scene-transforms.js';
export type {
  AffineTransformSpec,
  AnnotationObject,
  GeometricAssertionObject,
  GeometricAssertionOptions,
  GeometricConstructionSpec,
  GeometricPropertyName,
  GeometricSceneState,
  GeometricSolveOptions,
  GeometricSolveScene,
  GeometricStepObject,
  GeometricTransformInput,
  InverseFunctionOptions,
  InvertibleTransformSpec,
  LinearFractionalBlocks,
  TransformedRegionObject,
} from './regions/scene-transforms.js';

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
export * from './spatial/index.js';
export * from './triangulation/index.js';
export {
  Rotation,
  RigidTransform,
  type RotationQuatOptions,
  type RotationAngleOptions,
  type RotationApplyOptions,
  type RotationRandomOptions,
  type AlignVectorsResult,
} from './transforms/rotation.js';
export {
  AffineTransform,
  ScalingTransform,
  TranslationTransform,
  type GeometricTransform,
} from './transforms/affine-transforms.js';
export * from './polyshape/index.js';
export * from './regions/index.js';
export { circumcircle } from './polygons-predicates/circumcircle.js';
