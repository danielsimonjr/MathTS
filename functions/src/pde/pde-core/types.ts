/**
 * Shared TypeScript types and interfaces for the MathTS PDE and FEM subsystem.
 *
 * All public type names are prefixed with `PDE` / `FE` / `Numol` / `AdaptMesh`
 * to prevent cross-package symbol collisions across the monorepo.
 *
 * @packageDocumentation
 */

import type { SparseMatrix } from '@danielsimonjr/mathts-matrix';

/** Spatial dimension supported by the 2-D / 3-D finite-element engine. */
export type PDEDimension = 2 | 3;

/** Geometric entity kind used for regions, boundary conditions, and queries. */
export type PDERegionType = 'Edge' | 'Face' | 'Vertex' | 'Cell';

/** Lower- or title-case region selector accepted by public PDE APIs. */
export type PDERegionTypeInput = PDERegionType | 'edge' | 'face' | 'vertex' | 'cell';

/** Geometric polynomial order for finite elements (linear P1 or quadratic P2). */
export type PDEGeometricOrder = 'linear' | 'quadratic';

/** Boundary condition type for {@link applyBoundaryCondition}. */
export type PDEBoundaryConditionType = 'dirichlet' | 'neumann' | 'mixed' | 'periodic';

/** Analysis mode supported by {@link FEModel} (`femodel`). */
export type PDEAnalysisType =
  | 'general'
  | 'thermalSteady'
  | 'thermalTransient'
  | 'structuralStatic'
  | 'structuralModal'
  | 'structuralTransient'
  | 'electrostatic'
  | 'dcConduction';

/** Spatial evaluation location passed to coefficient, BC, and IC callbacks. */
export interface PDELocation {
  /** x-coordinate. */
  x: number;
  /** y-coordinate. */
  y: number;
  /** z-coordinate (present for 3-D domains). */
  z?: number;
  /** Outward unit normal x-component (present on boundary evaluations). */
  nx?: number;
  /** Outward unit normal y-component (present on boundary evaluations). */
  ny?: number;
  /** Outward unit normal z-component (present on 3-D boundary evaluations). */
  nz?: number;
  /** 1-based subdomain (face in 2-D, cell in 3-D) identifier. */
  subdomain?: number;
}

/** Solution state passed to nonlinear or time-dependent callbacks. */
export interface PDEState {
  /** Nodal or interpolated solution vector of length `N`. */
  u: number[];
  /** Spatial x-derivative vector of length `N`. */
  ux: number[];
  /** Spatial y-derivative vector of length `N`. */
  uy: number[];
  /** Spatial z-derivative vector of length `N` (3-D only). */
  uz?: number[];
  /** Current simulation time (NaN or 0 for stationary solves). */
  time: number;
}

/** Callback form for spatially-, state-, or time-varying PDE coefficients and data. */
export type PDECoeffCallback = (
  location: PDELocation,
  state: PDEState
) => number | number[] | number[][];

/** Allowed value for a PDE coefficient (`m`, `d`, `c`, `a`, `f`) or BC datum. */
export type PDECoeffValue = number | number[] | number[][] | PDECoeffCallback;

/** Options accepted by {@link specifyCoefficients}. */
export interface PDECoefficientsOptions {
  /** Second-order time-derivative (mass) coefficient `m` (default `0`). */
  m?: PDECoeffValue;
  /** First-order time-derivative (damping/capacity) coefficient `d` (default `0`). */
  d?: PDECoeffValue;
  /** Diffusion / stiffness tensor or scalar `c` (default `1`). */
  c?: PDECoeffValue;
  /** Reaction / absorption coefficient `a` (default `0`). */
  a?: PDECoeffValue;
  /** Source / load forcing term `f` (default `0`). */
  f?: PDECoeffValue;
  /** Optional 1-based 2-D face ID(s) to restrict this assignment to. */
  Face?: number | number[];
  /** Optional 1-based 3-D cell ID(s) to restrict this assignment to. */
  Cell?: number | number[];
  /** Optional optional convection velocity vector `[vx, vy]` or `[vx, vy, vz]`. */
  convection?: number[] | ((location: PDELocation, state: PDEState) => number[]);
  /** Whether convection is in conservative divergence form `div(v u)`. */
  conservativeConvection?: boolean;
  /**
   * Linear isotropic elasticity operator that replaces `c` for `N = 2` (2-D) or
   * `N = 3` (3-D) displacement systems. It applies to the whole model.
   */
  Elasticity?: PDEElasticityConstants;
}

/** Linear isotropic elasticity constants of a displacement-based model. */
export interface PDEElasticityConstants {
  /** Young's modulus `E > 0`. */
  YoungsModulus: number;
  /** Poisson's ratio `-1 < ν < 0.5`. */
  PoissonsRatio: number;
  /** Mass density `ρ`. */
  MassDensity: number;
  /** Two-dimensional formulation. */
  PlaneType: 'planeStress' | 'planeStrain';
}

/** Recorded PDE coefficient assignment stored on a {@link PDEModel}. */
export interface PDECoefficientAssignment {
  /** Second-order time coefficient. */
  readonly m: PDECoeffValue;
  /** First-order time coefficient. */
  readonly d: PDECoeffValue;
  /** Diffusion / conductivity / stiffness coefficient. */
  readonly c: PDECoeffValue;
  /** Reaction / absorption coefficient. */
  readonly a: PDECoeffValue;
  /** Source forcing term. */
  readonly f: PDECoeffValue;
  /** Optional convection velocity field. */
  readonly convection?: number[] | ((location: PDELocation, state: PDEState) => number[]);
  /** Whether convection is conservative. */
  readonly conservativeConvection: boolean;
  /** Region scope (`'Face'`, `'Cell'`, or `'All'`). */
  readonly RegionType: 'Face' | 'Cell' | 'All';
  /** 1-based region IDs when scoped; empty array for global default. */
  readonly RegionID: number[];
}

/** Options accepted by {@link applyBoundaryCondition}. */
export interface PDEBoundaryConditionOptions {
  /** Dirichlet value `u` (equivalent to `h = I, r = u`). */
  u?: PDECoeffValue;
  /** Generalized Dirichlet RHS `r` in `h u = r`. */
  r?: PDECoeffValue;
  /** Generalized Dirichlet weight `h` in `h u = r` (default `1` / identity). */
  h?: PDECoeffValue;
  /** Neumann / Robin flux `g` in `n · (c ∇u) + q u = g`. */
  g?: PDECoeffValue;
  /** Robin stiffness `q` in `n · (c ∇u) + q u = g` (default `0`). */
  q?: PDECoeffValue;
  /** Optional 1-based equation indices to constrain (for multi-equation systems). */
  EquationIndex?: number | number[];
  /** Periodic boundary mapping from slave boundary point to master boundary point. */
  PeriodicMap?: (p: number[]) => number[];
  /** Periodic scaling factor `a` in `u_slave = a * u_master + b` (default `1`). */
  PeriodicScale?: number;
  /** Periodic offset `b` in `u_slave = a * u_master + b` (default `0`). */
  PeriodicOffset?: number;
  /** Optional target master region ID for periodic boundary conditions. */
  MasterRegionID?: number | number[];
  /** Optional Stefan-Boltzmann ambient temperature for nonlinear radiation BC. */
  AmbientTemperature?: number;
  /** Optional surface emissivity for nonlinear radiation BC. */
  Emissivity?: number;
  /** Optional Stefan-Boltzmann constant (default `5.670374419e-8`). */
  StefanBoltzmannConstant?: number;
}

/** Recorded boundary condition stored on a {@link PDEModel}. */
export interface PDEBoundaryCondition {
  /** Condition type (`'dirichlet'`, `'neumann'`, `'mixed'`, or `'periodic'`). */
  readonly Type: PDEBoundaryConditionType;
  /** Geometric entity type (`'Edge'`, `'Face'`, or `'Vertex'`). */
  readonly RegionType: 'Edge' | 'Face' | 'Vertex';
  /** 1-based region IDs. */
  readonly RegionID: number[];
  /** Dirichlet value `u` (if specified). */
  readonly u?: PDECoeffValue;
  /** Generalized Dirichlet RHS `r`. */
  readonly r?: PDECoeffValue;
  /** Generalized Dirichlet weight `h`. */
  readonly h?: PDECoeffValue;
  /** Neumann/Robin flux `g`. */
  readonly g?: PDECoeffValue;
  /** Robin stiffness `q`. */
  readonly q?: PDECoeffValue;
  /** 1-based equation indices constrained by this BC. */
  readonly EquationIndex?: number[];
  /** Optional periodic mapping callback. */
  readonly PeriodicMap?: (p: number[]) => number[];
  /** Periodic scale factor. */
  readonly PeriodicScale?: number;
  /** Periodic offset. */
  readonly PeriodicOffset?: number;
  /** Optional master region IDs for periodic BC. */
  readonly MasterRegionID?: number[];
  /** Optional ambient temperature for thermal radiation. */
  readonly AmbientTemperature?: number;
  /** Optional emissivity for thermal radiation. */
  readonly Emissivity?: number;
  /** Optional Stefan-Boltzmann constant. */
  readonly StefanBoltzmannConstant?: number;
}

/** Initial value datum (constant, vector, or callback `(location) => number | number[]`). */
export type PDEInitialValue = number | number[] | ((location: PDELocation) => number | number[]);

/** Options accepted by {@link setInitialConditions}. */
export interface PDEInitialConditionOptions {
  /** Initial velocity `∂u/∂t(x, 0)` for second-order hyperbolic/structural models. */
  ut0?: PDEInitialValue;
  /** Optional region type to scope this initial condition to. */
  RegionType?: PDERegionTypeInput;
  /** Optional 1-based region ID(s). */
  RegionID?: number | number[];
}

/** Recorded initial condition stored on a {@link PDEModel}. */
export interface PDEInitialCondition {
  /** Initial field value `u(x, 0)`. */
  readonly u0: PDEInitialValue;
  /** Optional initial time derivative `∂u/∂t(x, 0)`. */
  readonly ut0?: PDEInitialValue;
  /** Region scope (`'All'` or specific region entity). */
  readonly RegionType: PDERegionType | 'All';
  /** 1-based region IDs when scoped; empty array for global default. */
  readonly RegionID: number[];
}

/** Material property specification returned by {@link materialProperties}. */
export interface PDEMaterialProperties {
  /** Kind tag for runtime discrimination. */
  readonly kind: 'MaterialProperties';
  /** Thermal conductivity `k` (scalar, anisotropic 2x2/3x3 matrix, or callback). */
  readonly ThermalConductivity?: PDECoeffValue;
  /** Mass density `ρ`. */
  readonly MassDensity?: PDECoeffValue;
  /** Specific heat capacity `c_p`. */
  readonly SpecificHeat?: PDECoeffValue;
  /** Young's modulus `E` for linear isotropic elasticity. */
  readonly YoungsModulus?: number;
  /** Poisson's ratio `ν` for linear isotropic elasticity (`-1 < ν < 0.5`). */
  readonly PoissonsRatio?: number;
  /** Plane formulation in 2-D structural analysis (`'planeStress'` or `'planeStrain'`). */
  readonly PlaneType?: 'planeStress' | 'planeStrain';
  /** Coefficient of thermal expansion. */
  readonly CTE?: number;
  /** Relative permittivity `ε_r` for electrostatics. */
  readonly RelativePermittivity?: PDECoeffValue;
  /** Vacuum permittivity `ε_0` (default `8.8541878128e-12`). */
  readonly VacuumPermittivity?: number;
  /** Relative permeability `μ_r` for magnetostatics. */
  readonly RelativePermeability?: PDECoeffValue;
  /** Electrical conductivity `σ` for DC conduction. */
  readonly ElectricConductivity?: PDECoeffValue;
  /** Optional 1-based face IDs (2-D) or cell IDs (3-D). */
  readonly RegionType?: 'Face' | 'Cell' | 'All';
  /** Optional 1-based region IDs. */
  readonly RegionID?: number[];
}

/** Boundary condition descriptor returned by `edgeBC`, `faceBC`, `vertexBC`, `farFieldBC`. */
export interface PDEBCDescriptor {
  /** Descriptor kind (`'edgeBC'`, `'faceBC'`, `'vertexBC'`, `'farFieldBC'`). */
  readonly kind: 'edgeBC' | 'faceBC' | 'vertexBC' | 'farFieldBC';
  /** Temperature Dirichlet value (thermal). */
  readonly Temperature?: PDECoeffValue;
  /** General Dirichlet value `u`. */
  readonly Value?: PDECoeffValue;
  /** Heat flux Neumann value (thermal). */
  readonly HeatFlux?: PDECoeffValue;
  /** Convection coefficient `h` (thermal Robin). */
  readonly ConvectionCoefficient?: PDECoeffValue;
  /** Ambient temperature `T_amb` (thermal Robin / radiation). */
  readonly AmbientTemperature?: number;
  /** Surface emissivity `ε` (thermal radiation). */
  readonly Emissivity?: number;
  /** Structural constraint shorthand (`'fixed'`, `'roller'`, `'symmetric'`, `'free'`). */
  readonly Constraint?: 'fixed' | 'roller' | 'symmetric' | 'free';
  /** Prescribed x-displacement (structural). */
  readonly XDisplacement?: PDECoeffValue;
  /** Prescribed y-displacement (structural). */
  readonly YDisplacement?: PDECoeffValue;
  /** Prescribed z-displacement (structural). */
  readonly ZDisplacement?: PDECoeffValue;
  /** Prescribed electric potential `V` (electrostatic / DC). */
  readonly ElectricPotential?: PDECoeffValue;
  /** Generalized Neumann flux `g`. */
  readonly g?: PDECoeffValue;
  /** Generalized Robin coefficient `q`. */
  readonly q?: PDECoeffValue;
  /** Absorbing wave number / Sommerfeld impedance parameter (farFieldBC). */
  readonly WaveNumber?: number;
  /** Far-field boundary decay exponent (default `1` in 3-D, `0.5` in 2-D). */
  readonly DecayRate?: number;
  /** Optional far-field origin center. */
  readonly Origin?: number[];
}

/** Initial condition descriptor returned by `edgeIC`, `faceIC`, `cellIC`, `vertexIC`. */
export interface PDEICDescriptor {
  /** Descriptor kind. */
  readonly kind: 'edgeIC' | 'faceIC' | 'cellIC' | 'vertexIC';
  /** Initial temperature (thermal). */
  readonly Temperature?: PDEInitialValue;
  /** Initial displacement vector (structural). */
  readonly Displacement?: PDEInitialValue;
  /** Initial velocity vector (structural / hyperbolic). */
  readonly Velocity?: PDEInitialValue;
  /** Initial general scalar/vector field `u0`. */
  readonly Value?: PDEInitialValue;
}

/** Load descriptor returned by `edgeLoad`, `faceLoad`, `cellLoad`, `vertexLoad`. */
export interface PDELoadDescriptor {
  /** Descriptor kind. */
  readonly kind: 'edgeLoad' | 'faceLoad' | 'cellLoad' | 'vertexLoad';
  /** Heat flux / internal heat generation `Q` (thermal). */
  readonly Heat?: PDECoeffValue;
  /** Surface pressure (normal traction, structural). */
  readonly Pressure?: PDECoeffValue;
  /** Surface traction vector `[tx, ty, tz?]` (structural). */
  readonly SurfaceTraction?: PDECoeffValue;
  /** Concentrated or distributed force vector `[fx, fy, fz?]` (structural). */
  readonly Force?: PDECoeffValue;
  /** Volumetric gravity acceleration vector `[gx, gy, gz?]` (structural). */
  readonly Gravity?: number[];
  /** Volumetric charge density `ρ` (electrostatic). */
  readonly ChargeDensity?: PDECoeffValue;
  /** Volumetric current source (DC conduction). */
  readonly CurrentSource?: PDECoeffValue;
  /** General source/flux value. */
  readonly Value?: PDECoeffValue;
}

/** Surface-to-surface radiation solver settings returned by {@link surfaceToSurfaceSettings}. */
export interface PDESurfaceToSurfaceSettings {
  /** Kind tag. */
  readonly kind: 'SurfaceToSurfaceSettings';
  /** Ambient enclosure temperature (Kelvin, default `300`). */
  readonly AmbientTemperature: number;
  /** View factor integration tolerance (default `1e-4`). */
  readonly ViewFactorTolerance: number;
  /** Maximum nonlinear radiation iterations (default `50`). */
  readonly MaxIterations: number;
  /** Relative temperature convergence tolerance (default `1e-6`). */
  readonly RelativeTolerance: number;
  /** Number of angular/quadrature subdivisions for view-factor evaluation (default `16`). */
  readonly HemicubeResolution: number;
  /** Stefan-Boltzmann constant (W / (m^2 K^4), default `5.670374419e-8`). */
  readonly StefanBoltzmannConstant: number;
}

/** Radiation configuration returned by {@link setupRadiation}. */
export interface PDERadiationSettings {
  /** Kind tag. */
  readonly kind: 'RadiationSettings';
  /** Participating boundary region type (`'Edge'` in 2-D, `'Face'` in 3-D). */
  readonly RegionType: 'Edge' | 'Face';
  /** 1-based IDs of radiating boundary entities. */
  readonly RegionID: number[];
  /** Emissivity per participating region (scalar or array matching `RegionID`). */
  readonly Emissivity: number[];
  /** Whether cavity is open to ambient environment. */
  readonly OpenToAmbient: boolean;
  /** View factor matrix `F[i][j]` between participating surfaces. */
  readonly ViewFactors: number[][];
  /** Ambient/enclosure settings. */
  readonly Settings: PDESurfaceToSurfaceSettings;
}

/** Options for {@link generateMesh} and {@link initmesh}. */
export interface PDEMeshOptions {
  /** Target maximum element edge length. */
  Hmax?: number;
  /** Target minimum element edge length. */
  Hmin?: number;
  /** Element growth rate (> 1, default `1.5`). */
  Hgrad?: number;
  /** Element polynomial order (`'linear'` P1 or `'quadratic'` P2, default `'linear'`). */
  GeometricOrder?: PDEGeometricOrder;
  /** Optional per-edge target mesh sizes `[[edgeID, h], ...]`. */
  Hedge?: Array<[number, number]>;
  /** Optional per-face target mesh sizes `[[faceID, h], ...]`. */
  Hface?: Array<[number, number]>;
  /** Optional per-vertex target mesh sizes `[[vertexID, h], ...]`. */
  Hvertex?: Array<[number, number]>;
  /** Whether to run Laplacian mesh smoothing (default `true` for unstructured meshes). */
  Jiggle?: boolean | 'on' | 'off' | 'mean' | 'minimum';
  /** Number of smoothing iterations (default `5`). */
  JiggleIter?: number;
}

/** Classic MATLAB `initmesh` return structure `{ p, e, t }`. */
export interface PDEInitMeshResult {
  /** `2 x Np` nodal coordinates matrix (`p[0]` = x, `p[1]` = y). */
  p: number[][];
  /** `7 x Ne` boundary edges matrix `[n1, n2, s1, s2, edgeID, leftFace, rightFace]` (1-based). */
  e: number[][];
  /** `4 x Nt` triangles matrix `[n1, n2, n3, subdomainID]` (1-based). */
  t: number[][];
}

/** Options for {@link jigglemesh}. */
export interface PDEJiggleOptions {
  /** Optimization criterion (`'off'`, `'mean'`, or `'minimum'`, default `'mean'`). */
  Opt?: 'off' | 'mean' | 'minimum';
  /** Maximum smoothing iterations (default `5`). */
  Iter?: number;
}

/** Options for {@link adaptmesh}. */
export interface PDEAdaptOptions {
  /** Maximum number of triangles before stopping (default `500`). */
  MaxTriangles?: number;
  /** Maximum number of adaptive refinement generations (default `5`). */
  Ngen?: number;
  /** Error tolerance stopping threshold (default `1e-3`). */
  Tolerance?: number;
  /** Dörfler bulk marking fraction in `(0, 1]` (default `0.5`). */
  MarkFraction?: number;
  /** Initial mesh target edge length `Hmax`. */
  Hmax?: number;
}

/** Assembled finite-element matrices returned by {@link assembleFEMatrices}. */
export interface PDEFEMatrices {
  /** Diffusion / stiffness matrix `K`. */
  K: SparseMatrix;
  /** Reaction / absorption matrix `A`. */
  A: SparseMatrix;
  /** Second-order time mass matrix `M` (from `m`). */
  M: SparseMatrix;
  /** First-order time damping/capacity matrix `D` (from `d`). */
  D: SparseMatrix;
  /** Volumetric load vector `F`. */
  F: number[];
  /** Robin boundary stiffness matrix `Q`. */
  Q: SparseMatrix;
  /** Neumann/Robin boundary load vector `G`. */
  G: number[];
  /** Dirichlet constraint matrix `H`. */
  H: SparseMatrix;
  /** Dirichlet constraint RHS vector `R`. */
  R: number[];
  /** Constrained reduced stiffness matrix `Kc = B^T (K + A + Q) B` (when nullspace applied). */
  Kc?: SparseMatrix;
  /** Constrained reduced load vector `Fc = B^T (F + G - (K + A + Q) ud)`. */
  Fc?: number[];
  /** Constrained reduced second-order mass matrix `Mc = B^T M B`. */
  Mc?: SparseMatrix;
  /** Constrained reduced first-order damping matrix `Dc = B^T D B`. */
  Dc?: SparseMatrix;
  /** Nullspace basis matrix `B` mapping reduced DOFs to full DOFs (`u = B * uc + ud`). */
  B?: SparseMatrix;
  /** Particular Dirichlet lifting vector `ud`. */
  ud?: number[];
  /** 0-based indices of free (unconstrained) DOFs. */
  freeDofs?: number[];
  /** 0-based indices of Dirichlet-constrained DOFs. */
  constrainedDofs?: number[];
}

/** Region of a mesh whose nodes stay in a reduced-order model; see `romInterface`. */
export interface PDEROMInterface {
  /** Runtime kind tag. */
  readonly kind: 'ROMInterface';
  /** Type of the region. */
  readonly RegionType: PDERegionType;
  /** 1-based IDs of the regions. */
  readonly RegionID: readonly number[];
  /** 1-based IDs of the mesh nodes on the regions. */
  readonly Nodes: readonly number[];
}

/** Options for {@link reducePDEModel} / `FEModel.reduce`. */
export interface PDEReduceOptions {
  /** Number of lowest eigenmodes to retain (default `min(10, nFree)`). */
  NumModes?: number;
  /** Optional eigenvalue / angular-frequency range `[min, max]` for modal retention. */
  FrequencyRange?: [number, number];
  /**
   * Optional 1-based node IDs whose degrees of freedom stay in the reduced model
   * (Craig-Bampton). `NumModes` and `FrequencyRange` then select the modes with a
   * fixed interface that are added.
   */
  InterfaceNodes?: number[];
  /** Interfaces from `romInterface`; their nodes join `InterfaceNodes`. */
  Interfaces?: PDEROMInterface | readonly PDEROMInterface[];
  /** Optional Rayleigh mass damping factor `α`. */
  RayleighAlpha?: number;
  /** Optional Rayleigh stiffness damping factor `β`. */
  RayleighBeta?: number;
}

/** Duck-typed mesh region compatible with external `MeshRegion` objects without importing them. */
export interface DuckMeshRegion {
  /** Vertex coordinates `nVerts x dim`. */
  coordinates: ReadonlyArray<ReadonlyArray<number>>;
  /** Simplex / polygon connectivity indices (0-based). */
  cells: ReadonlyArray<ReadonlyArray<number>>;
  /** Optional spatial dimension. */
  embeddingDimension?: number;
}

/** Duck-typed implicit region compatible with external `ImplicitRegion` objects without importing them. */
export interface DuckImplicitRegion {
  /** Membership predicate returning `true` when point lies inside the region. */
  predicate?: (point: ReadonlyArray<number>) => boolean;
  /** Alternative membership method name. */
  contains?: (point: ReadonlyArray<number>) => boolean;
  /** Bounding box `[[xMin, xMax], [yMin, yMax], ...]` for discretization. */
  bounds: ReadonlyArray<readonly [number, number]>;
}

/** Output of MATLAB-compatible {@link pdepe}. */
export interface PDEPeResult {
  /**
   * Solution array:
   * - For scalar (`N = 1`): `nt x nx` matrix (`sol[k][j] = u(x_j, t_k)`).
   * - For systems (`N > 1`): `nt x nx x N` 3-D tensor (`sol[k][j][comp]`).
   */
  sol: number[][] | number[][][];
  /** Always-3-D solution tensor `nt x nx x N`. */
  u: number[][][];
  /** Spatial mesh points `x` (length `nx`). */
  x: number[];
  /** Output times `t` (length `nt`). */
  t: number[];
  /** Symmetry parameter `m ∈ {0, 1, 2}`. */
  m: 0 | 1 | 2;
  /** Number of coupled PDE components `N`. */
  numEquations: number;
}

/** Output of MATLAB-compatible {@link pdeval}. */
export interface PDEValResult {
  /** Interpolated solution values at `xout`. */
  uout: number[];
  /** Interpolated spatial derivative `∂u/∂x` at `xout`. */
  duoutdx: number[];
}

/** Output of Mathcad-compatible {@link numol}. */
export interface NumolResult {
  /** Spatial grid points (length `nx`). */
  x: number[];
  /** Time grid points (length `nt`). */
  t: number[];
  /** Solution matrix `u[timeIdx][spaceIdx]` (for 1 component) or `u[comp][timeIdx][spaceIdx]` in `components`. */
  u: number[][];
  /** Per-component solution matrices `[comp][timeIdx][spaceIdx]` (covers all `numPDE + numPAE` unknowns). */
  components: number[][][];
  /** Number of PDE unknowns. */
  numPDE: number;
  /** Number of algebraic (PAE) unknowns. */
  numPAE: number;
}

/** Output of Mathcad-compatible {@link pdesolve}. */
export interface PDESolveResult {
  /** Spatial grid points. */
  x: number[];
  /** Output time grid points. */
  t: number[];
  /** Primary solution matrix `u[timeIdx][spaceIdx]`. */
  u: number[][];
  /** All component solution matrices `[comp][timeIdx][spaceIdx]`. */
  components: number[][][];
  /** Evaluate solution component `comp` (default `0`) at `(x, t)` via bilinear/cubic interpolation. */
  evaluate: (x: number, t: number, comp?: number) => number;
  /** Evaluate spatial derivative `∂u/∂x` of component `comp` (default `0`) at `(x, t)`. */
  ux: (x: number, t: number, comp?: number) => number;
  /** Per-component callable evaluators `[(x, t) => number, ...]`. */
  functions: Array<(x: number, t: number) => number>;
}

/** Wolfram PDE term descriptor (`DiffusionPDETerm`, `ConvectionPDETerm`, etc.). */
export interface PDETermDescriptor {
  /** Term type identifier. */
  readonly kind:
    | 'DiffusionPDETerm'
    | 'ConvectionPDETerm'
    | 'ConservativeConvectionPDETerm'
    | 'DerivativePDETerm'
    | 'LaplacianPDETerm'
    | 'ReactionPDETerm'
    | 'SourcePDETerm';
  /** Dependent variable name(s) and independent spatial/time variable names. */
  readonly variables: {
    readonly dependent: string | string[];
    readonly independent: string[];
    readonly time?: string;
  };
  /** Term coefficient(s) or derivative orders. */
  readonly coefficient: PDECoeffValue;
  /** Derivative multi-index orders (for `DerivativePDETerm`). */
  readonly orders?: number[];
  /** Human-readable Wolfram-style symbolic representation. */
  readonly symbolicForm: string;
}

/** Wolfram `Inactive[head, ...args]` inert operator descriptor. */
export interface PDEInactiveDescriptor {
  /** Kind tag. */
  readonly kind: 'Inactive';
  /** Inert operator head name (e.g. `'Div'`, `'Grad'`, `'Times'`, `'Plus'`). */
  readonly head: string;
  /** Inert operator arguments. */
  readonly args: readonly unknown[];
  /** Optional callable implementation activated by `.activate()`. */
  readonly activate: () => unknown;
  /** Wolfram-style string representation `Inactive[head][args...]`. */
  readonly toString: () => string;
}

/** Wolfram `DirichletCondition[u == value, pred]` descriptor. */
export interface PDEDirichletDescriptor {
  /** Kind tag. */
  readonly kind: 'DirichletCondition';
  /** Prescribed boundary value `g` (scalar, vector, or callback). */
  readonly value: PDECoeffValue;
  /** Boundary predicate `(x, y, z?) => boolean` or `'all'`. */
  readonly predicate: 'all' | ((x: number, y: number, z?: number) => boolean);
  /** Optional variable or 1-based equation index. */
  readonly equationIndex?: number;
}

/** Wolfram `NeumannValue[g, pred]` descriptor. */
export interface PDENeumannDescriptor {
  /** Kind tag. */
  readonly kind: 'NeumannValue';
  /** Prescribed boundary flux `g` (scalar, vector, or callback). */
  readonly value: PDECoeffValue;
  /** Optional Robin stiffness `q` in `g - q u`. */
  readonly robinCoeff?: PDECoeffValue;
  /** Boundary predicate `(x, y, z?) => boolean` or `'all'`. */
  readonly predicate: 'all' | ((x: number, y: number, z?: number) => boolean);
  /** Optional 1-based equation index. */
  readonly equationIndex?: number;
}

/** Wolfram `PeriodicBoundaryCondition[f, pred, mapping]` descriptor. */
export interface PDEPeriodicDescriptor {
  /** Kind tag. */
  readonly kind: 'PeriodicBoundaryCondition';
  /** Dependent value transform (scale factor or `(u) => number`). */
  readonly relation: number | ((u: number) => number);
  /** Target (slave) boundary predicate `(x, y, z?) => boolean`. */
  readonly predicate: (x: number, y: number, z?: number) => boolean;
  /** Coordinate mapping from slave boundary point to master boundary point. */
  readonly mapping: (point: number[]) => number[];
  /** Optional constant offset in `u_slave = a * u_master + b`. */
  readonly offset?: number;
}

/** Wolfram physics PDE component descriptor (`HeatTransferPDEComponent`, etc.). */
export interface PDEComponentDescriptor {
  /** Component kind tag. */
  readonly kind:
    | 'HeatTransferPDEComponent'
    | 'HelmholtzPDEComponent'
    | 'AcousticPDEComponent'
    | 'ElectrostaticPDEComponent'
    | 'ElectricCurrentPDEComponent'
    | 'FluidFlowPDEComponent'
    | 'MagneticPDEComponent'
    | 'MagnetostaticPDEComponent'
    | 'MassTransportPDEComponent'
    | 'PoissonPDEComponent'
    | 'SchrodingerPDEComponent'
    | 'SolidMechanicsPDEComponent'
    | 'WavePDEComponent';
  /** Dependent variable(s), independent spatial variables, and optional time variable. */
  readonly variables: {
    readonly dependent: string | string[];
    readonly independent: string[];
    readonly time?: string;
  };
  /** Physics parameters supplied by caller (with SI/Wolfram defaults filled in). */
  readonly parameters: Readonly<Record<string, unknown>>;
  /** Constituent PDE terms composing this physics operator. */
  readonly terms: readonly PDETermDescriptor[];
  /** Equivalent MATLAB/MathTS standard PDE coefficients `{ m, d, c, a, f, convection }`. */
  readonly coefficients: PDECoefficientsOptions;
  /** Number of PDE equations represented by this component. */
  readonly numEquations: number;
  /** Wolfram-style symbolic representation of the operator. */
  readonly symbolicForm: string;
  /** Export standard coefficients ready for {@link specifyCoefficients}. */
  readonly toCoefficients: () => PDECoefficientsOptions;
}
