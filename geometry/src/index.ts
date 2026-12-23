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

// Mesh, polygon and region queries, offsets and transforms (#1657)
export {
  maxCellMeasure,
  meshCellCentroid,
  meshCellCount,
  meshCellIndex,
  meshCellMeasure,
  meshCellQuality,
  meshCells,
  meshCoordinates,
  meshPrimitives,
  meshRegionQ,
  nearestMeshCells,
  type MeshPrimitiveSpec,
} from './regions/region-queries/mesh-cells.js';
export {
  meshCellHighlight,
  meshCellLabel,
  meshCellMarker,
  meshCellShapeFunction,
  meshCellStyle,
  type MeshCellContext,
  type MeshAnnotationRule,
  type MeshCellAnnotation,
  type MeshCellStyleSpec,
  type MeshCellLabelSpec,
  type MeshCellShape,
} from './regions/region-queries/mesh-annotations.js';
export {
  meshQualityGoal,
  meshRefinementFunction,
  refineMesh,
  type MeshRefinementOptions,
} from './regions/region-queries/mesh-refinement.js';
export {
  reconstructionMesh,
  remesh,
  repairMesh,
  simplifyMesh,
  type SimplifyMeshOptions,
  type RepairMeshOptions,
} from './regions/region-queries/mesh-surgery.js';
export {
  midpoint,
  nearestFunction,
  negativelyOrientedPoints,
  perpendicularBisector,
  positivelyOrientedPoints,
  type NearestFunctionOptions,
  type NearestQuery,
} from './regions/region-queries/point-constructions.js';
export {
  outerPolygon,
  outerPolyhedron,
  polygonCoordinates,
  polyhedronCoordinates,
  polyhedronDecomposition,
  polyhedronGenus,
  ripleyRassonRegion,
  simplePolygonQ,
  simplePolyhedronQ,
  type PolygonInput,
  type PolyhedronInput,
  type PolyhedronDecompositionOptions,
} from './regions/region-queries/polygon-polyhedron.js';
export {
  randomPolygon,
  randomPolyhedron,
  type RandomPolygonOptions,
  type RandomPolyhedronOptions,
} from './regions/region-queries/random-shapes.js';
export {
  octahedron,
  parallelepiped,
  parallelogram,
  parametricRegion,
  prism,
  pyramid,
  rectangle,
  regionProduct,
  type RectangleRegion,
  type OctahedronOptions,
  type ParametricRegionObject,
} from './regions/region-queries/region-constructors.js';
export {
  regionConvert,
  regionResize,
  regionSymmetricDifference,
  type ImplicitFormRegion,
  type ParametricFormRegion,
} from './regions/region-queries/region-convert.js';
export {
  regionGaussianCurvature,
  regionMaxCurvature,
  regionMeanCurvature,
  regionMinCurvature,
} from './regions/region-queries/region-curvature.js';
export {
  regionFit,
  type RegionFitShape,
  type RegionFitResult,
} from './regions/region-queries/region-fit.js';
export {
  momentOfInertia,
  regionBounds,
  regionDistanceFunction,
  regionEmbeddingDimension,
  regionFarthestDistance,
  regionMemberFunction,
  regionMoment,
  regionNearestFunction,
  regionQ,
  type PointQuery,
} from './regions/region-queries/region-measures.js';
export {
  regionDisjoint,
  regionEqual,
  regionHausdorffDistance,
  regionWithin,
} from './regions/region-queries/region-relations.js';
export { regionCongruent, regionSimilar } from './regions/region-queries/region-similarity.js';
export {
  regionBoundary,
  regionDilation,
  regionErosion,
  shellRegion,
} from './regions/region-offsets/region-offsets.js';
export { shortestCurveDistance } from './regions/region-offsets/shortest-curve.js';
export {
  mengerMesh,
  peanoCurve,
  sierpinskiCurve,
  sierpinskiMesh,
} from './regions/space-filling.js';
export { normalizedSquaredEuclideanDistance } from './spatial/normalized-distance.js';
export {
  ReflectionTransform,
  RescalingTransform,
  ShearingTransform,
  rollPitchYawAngles,
} from './transforms/mirror-shear-rescale.js';
export { RotationSpline } from './transforms/rotation-spline.js';
export type { MeshCellSelector, MeshInput } from './regions/region-queries/mesh-complex.js';
export type { RegionInput } from './regions/region-queries/region-model.js';
