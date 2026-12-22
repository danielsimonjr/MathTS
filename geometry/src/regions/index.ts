/**
 * Mathematica-style geometric regions, polyhedra, Platonic solids, boolean
 * combinators, seeded random sampling, and geometric scenes barrel.
 *
 * @packageDocumentation
 */

export {
  Region,
  RegionDimension,
  SignedRegionDistance,
  surfaceArea,
  volume,
  isRegionObject,
  type RegionBounds,
  type RegionObject,
} from './region-base.js';
export {
  Circle,
  Disk,
  Ball,
  HalfLine,
  InfiniteLine,
  Triangle,
  SASTriangle,
  RegularPolygon,
  Polygon,
  Simplex,
  ImplicitRegion,
  MeshRegion,
  type RegularPolygonOptions,
  type ImplicitRegionOptions,
  type PolygonRegion,
  type SimplexRegion,
  type MeshRegionObject,
} from './primitives.js';
export {
  Polyhedron,
  Hexahedron,
  Dodecahedron,
  Icosahedron,
  type PolyhedronRegion,
  type PlatonicSolidOptions,
} from './polyhedra.js';
export {
  RegionUnion,
  RegionDifference,
  BooleanRegion,
  TransformedRegion,
  type RegionTransform,
} from './boolean-regions.js';
export {
  RandomPoint,
  RandomPointConfiguration,
  type RandomPointOptions,
  type PointProcessSpec,
  type PointConfigurationResult,
} from './random-point.js';
export {
  GeometricScene,
  FindGeometricConjectures,
  type GeometricHypothesis,
  type GeometricSceneOptions,
  type GeometricSceneObject,
  type GeometricConjecture,
  type GeometricConjecturesResult,
  type FindGeometricConjecturesOptions,
} from './geometric-scene.js';
