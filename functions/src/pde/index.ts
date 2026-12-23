/**
 * 2-D and 3-D Partial Differential Equations (PDE) and Finite Element Method (FEM)
 * domain barrel for `@danielsimonjr/mathts-functions`.
 *
 * Covers MATLAB PDE Toolbox (`createpde`, `femodel`, `fegeometry`, `decsg`,
 * `csgdel`, `geometryFromEdges`, `geometryFromMesh`, `importGeometry`,
 * `initmesh`, `generateMesh`, `adaptmesh`, `jigglemesh`, `findNodes`,
 * `findElements`, `assembleFEMatrices`, `solvepde`, `solvepdeeig`, `pdepe`,
 * `pdeval`, `interpolateSolution`, `evaluateGradient`, `evaluateCGradient`,
 * `pdeInterpolant`, `reducePDEModel`, `ReducedStructuralModel`,
 * `ReducedThermalModel`, physics BC/IC/Load/Radiation descriptors),
 * Mathcad (`numol`, `pdesolve`), and Wolfram PDE operators (`BoundaryMeshRegion`,
 * `DirichletCondition`, `NeumannValue`, `PeriodicBoundaryCondition`, `Inactive`,
 * `*PDETerm`, `*PDEComponent`).
 *
 * Non-colliding names are used where `@danielsimonjr/mathts-functions` already
 * exports a symbol: `solveFEModel` (and `.solve()`), `evaluateSolution` (and
 * `.evaluate()`), `reducePDEModel` (and `.reduce()`), `geometryArea` (and
 * `.area()`), `geometryUnion`, `geometrySubtract` and `geometryIntersect`,
 * `geometryTranslate`, `geometryRotate`, `geometryScale` and `geometryVolume`
 * (MATLAB `union`, `subtract`, `intersect`, `translate`, `rotate`, `scale` and
 * `volume`). `ImplicitRegion`
 * and `MeshRegion` live in `@danielsimonjr/mathts-geometry` and are intentionally
 * not redefined here.
 *
 * @packageDocumentation
 */

// Core types
export type {
  DuckImplicitRegion,
  DuckMeshRegion,
  NumolResult,
  PDEAdaptOptions,
  PDEAnalysisType,
  PDEBCDescriptor,
  PDEBoundaryCondition,
  PDEBoundaryConditionOptions,
  PDEBoundaryConditionType,
  PDECoeffCallback,
  PDECoeffValue,
  PDECoefficientAssignment,
  PDECoefficientsOptions,
  PDEComponentDescriptor,
  PDEDimension,
  PDEDirichletDescriptor,
  PDEFEMatrices,
  PDEGeometricOrder,
  PDEICDescriptor,
  PDEInactiveDescriptor,
  PDEInitMeshResult,
  PDEInitialCondition,
  PDEInitialConditionOptions,
  PDEInitialValue,
  PDEJiggleOptions,
  PDELoadDescriptor,
  PDELocation,
  PDEMaterialProperties,
  PDEMeshOptions,
  PDENeumannDescriptor,
  PDEPeResult,
  PDEPeriodicDescriptor,
  PDERadiationSettings,
  PDEReduceOptions,
  PDERegionType,
  PDERegionTypeInput,
  PDESolveResult,
  PDEState,
  PDESurfaceToSurfaceSettings,
  PDETermDescriptor,
  PDEValResult,
} from './pde-core/types.js';

// Geometry (CSG, AnalyticGeometry, DiscreteGeometry, BoundaryMeshRegion, topology/boolean ops)
export { csgdel, decsg } from './pde-geometry/csg.js';
export type { PDEDecsgResult } from './pde-geometry/csg.js';
export { AnalyticGeometry, DiscreteGeometry, PDEGeometry } from './pde-geometry/geometry-base.js';
export type {
  BoundaryMeshRegionView,
  PDEGeometryCell,
  PDEGeometryData,
  PDEGeometryEdge,
  PDEGeometryFace,
} from './pde-geometry/geometry-base.js';
export { BoundaryMeshRegion } from './pde-geometry/boundary-mesh-region.js';
export type { PDEBoundaryMeshRegionOptions } from './pde-geometry/boundary-mesh-region.js';
export {
  fegeometry,
  geometryFromEdges,
  geometryFromMesh,
  importGeometry,
} from './pde-geometry/geometry-constructors.js';
export type { PDEGeometryInput, PDEShapeDescriptor } from './pde-geometry/geometry-constructors.js';
export {
  addFace,
  addGeometryCell,
  addGeometryCell as addCell,
  addGeometryVertex,
  addVoid,
  cellEdges,
  cellFaces,
  deleteCell,
  extrude,
  faceEdges,
  facesAttachedToEdges,
  findCell,
  geometryArea,
  hull,
} from './pde-geometry/geometry-ops.js';

// Mesh (FEMesh, initmesh, generateMesh, jigglemesh, findNodes, findElements)
export { FEMesh } from './pde-mesh/fe-mesh.js';
export type { FEMeshBoundaryEdge, FEMeshBoundaryFace, FEMeshData } from './pde-mesh/fe-mesh.js';
export { findElements, findNodes, generateMesh, initmesh } from './pde-mesh/mesh-queries.js';
export { jigglemesh } from './pde-mesh/mesh-jiggle.js';

// Model & Physics Descriptors (PDEModel, FEModel, BCs, ICs, Loads, MaterialProperties, Radiation)
export {
  PDEModel,
  applyBoundaryCondition,
  createpde,
  findBoundaryConditions,
  findCoefficients,
  findInitialConditions,
  setInitialConditions,
  specifyCoefficients,
} from './pde-model/pde-model.js';
export type { FEModelView, PDEModelView } from './pde-model/model-views.js';
export {
  cellIC,
  cellLoad,
  edgeBC,
  edgeIC,
  edgeLoad,
  faceBC,
  faceIC,
  faceLoad,
  farFieldBC,
  materialProperties,
  vertexBC,
  vertexIC,
  vertexLoad,
} from './pde-model/fe-descriptors.js';
export type {
  PDEBCInput,
  PDEFarFieldBCInput,
  PDEICInput,
  PDELoadInput,
  PDEMaterialPropertiesInput,
} from './pde-model/fe-descriptors.js';
export { setupRadiation, surfaceToSurfaceSettings } from './pde-model/radiation.js';
export type { PDERadiationInput, PDESurfaceToSurfaceInput } from './pde-model/radiation.js';
export { FEModel, femodel } from './pde-model/fe-model.js';
export type { FEModelOptions } from './pde-model/fe-model.js';

// Assembly
export { assembleFEMatrices } from './pde-assembly/assemble.js';

// Results, Interpolation & Gradients
export {
  PDEInterpolant,
  evaluateSolution,
  interpolateSolution,
  pdeInterpolant,
} from './pde-results/interpolation.js';
export type { InterpolatablePDEResult } from './pde-results/interpolation.js';
export { evaluateCGradient, evaluateGradient } from './pde-results/gradients.js';
export type { GradientPDEResult, PDEGradientResult } from './pde-results/gradients.js';
export {
  EigenResults,
  StationaryResults,
  TimeDependentResults,
  createPDEResults,
} from './pde-results/results-classes.js';

// Solvers (2-D/3-D FEM, Eigen, Model Reduction, Adaptive Mesh, 1-D pdepe/pdeval/numol/pdesolve)
export { solveFEModel, solvepde } from './pde-solvers/solve-pde.js';
export { solvepdeeig } from './pde-solvers/solve-eig.js';
export {
  ReducedStructuralModel,
  ReducedThermalModel,
  reducePDEModel,
} from './pde-solvers/reduce-model.js';
export { adaptmesh } from './pde-solvers/adapt-mesh.js';
export type { AdaptMeshResult } from './pde-solvers/adapt-mesh.js';
export { pdepe, pdeval } from './pde-solvers/pdepe.js';
export type { PDEPeBCFun, PDEPeFun, PDEPeICFun, PDEPeOptions } from './pde-solvers/pdepe.js';
export { numol, pdesolve } from './pde-solvers/numol-pdesolve.js';
export type { NumolBCEntry, NumolOptions, PDESolveOptions } from './pde-solvers/numol-pdesolve.js';

// Wolfram Symbolic PDE Terms & Components
export {
  ConservativeConvectionPDETerm,
  ConvectionPDETerm,
  DerivativePDETerm,
  DiffusionPDETerm,
  DirichletCondition,
  Inactive,
  NeumannValue,
  PeriodicBoundaryCondition,
} from './pde-symbolic/pde-terms.js';
export type { PDEVariableSpec, PDEVariablesInput } from './pde-symbolic/pde-terms.js';
export {
  AcousticPDEComponent,
  ElectricCurrentPDEComponent,
  ElectrostaticPDEComponent,
  FluidFlowPDEComponent,
  HeatTransferPDEComponent,
  HelmholtzPDEComponent,
} from './pde-symbolic/pde-components.js';
export type {
  PDEAcousticParams,
  PDEElectricCurrentParams,
  PDEElectrostaticParams,
  PDEFluidFlowParams,
  PDEHeatTransferParams,
  PDEHelmholtzParams,
} from './pde-symbolic/pde-components.js';

// Geometry construction, transforms and booleans, mesh tools, reduced-order interfaces and
// further Wolfram components (#1669)
export type { PDEElasticityConstants, PDEROMInterface } from './pde-core/types.js';
export { pdearcl, pdecirc, pdeellip, pdepoly, pderect } from './pde-geometry/csg-shapes.js';
export type { PDEShape } from './pde-geometry/csg-shapes.js';
export type {
  PDEAffineMap,
  PDECellPrimitive,
  PDEConicArc,
  PDECurvedSurface,
} from './pde-geometry/geometry-base.js';
export {
  geometryIntersect,
  geometrySubtract,
  geometryUnion,
  mergeCells,
} from './pde-geometry/geometry-boolean.js';
export type { PDEBooleanOptions } from './pde-geometry/geometry-boolean.js';
export { wgeom } from './pde-geometry/geometry-file.js';
export {
  geometryRotate,
  geometryScale,
  geometryTranslate,
} from './pde-geometry/geometry-transforms.js';
export { geometryVolume } from './pde-geometry/geometry-volume.js';
export { multicuboid, multicylinder, multisphere } from './pde-geometry/multi-solids.js';
export type { PDEMultiSolidOptions, PDEMultisphereOptions } from './pde-geometry/multi-solids.js';
export { nearestEdge, nearestFace } from './pde-geometry/nearest-entities.js';
export { revolve } from './pde-geometry/revolve.js';
export { meshQuality, meshToPet } from './pde-mesh/mesh-quality.js';
export type { PDEMeshQualityMeasure } from './pde-mesh/mesh-quality.js';
export { refinemesh } from './pde-mesh/refine-mesh.js';
export type { PDERefineOptions, PDERefineResult } from './pde-mesh/refine-mesh.js';
export { romInterface } from './pde-solvers/craig-bampton.js';
export {
  MassImpermeableBoundaryValue,
  NeumannBoundaryUnitNormal,
  SolidBoundaryLoadValue,
} from './pde-symbolic/pde-boundary-fluxes.js';
export type {
  PDEBoundaryNormalDescriptor,
  PDEBoundaryPredicate,
  PDEBoundaryVector,
  PDEMassImpermeableParams,
  PDEMassTransportModelForm,
  PDESolidBoundaryLoadParams,
} from './pde-symbolic/pde-boundary-fluxes.js';
export {
  MagneticPDEComponent,
  MagnetostaticPDEComponent,
  SolidMechanicsPDEComponent,
} from './pde-symbolic/pde-field-components.js';
export type {
  PDEMagneticParams,
  PDEMagnetostaticParams,
  PDESolidMechanicsParams,
} from './pde-symbolic/pde-field-components.js';
export {
  MassTransportPDEComponent,
  PoissonPDEComponent,
  SchrodingerPDEComponent,
  WavePDEComponent,
} from './pde-symbolic/pde-scalar-components.js';
export type {
  PDEMassTransportParams,
  PDEPoissonParams,
  PDESchrodingerParams,
  PDEWaveParams,
} from './pde-symbolic/pde-scalar-components.js';
export {
  LaplacianPDETerm,
  ReactionPDETerm,
  SourcePDETerm,
} from './pde-symbolic/pde-source-terms.js';
