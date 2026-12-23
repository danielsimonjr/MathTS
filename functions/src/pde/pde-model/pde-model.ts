/**
 * {@link PDEModel} container and functional configuration API:
 * `createpde`, `specifyCoefficients`, `findCoefficients`,
 * `applyBoundaryCondition`, `findBoundaryConditions`,
 * `setInitialConditions`, and `findInitialConditions`.
 *
 * @packageDocumentation
 */

import type {
  PDEBoundaryCondition,
  PDEBoundaryConditionOptions,
  PDEBoundaryConditionType,
  PDECoefficientAssignment,
  PDECoefficientsOptions,
  PDEInitialCondition,
  PDEInitialConditionOptions,
  PDEInitialValue,
  PDEMeshOptions,
  PDERegionTypeInput,
} from '../pde-core/types.js';
import {
  assertPositiveInt,
  normalizeBoundaryRegionType,
  normalizeRegionIDs,
  normalizeRegionType,
} from '../pde-core/validation.js';
import { assembleFEMatrices } from '../pde-assembly/assemble.js';
import { PDEGeometry } from '../pde-geometry/geometry-base.js';
import {
  fegeometry,
  geometryFromEdges,
  geometryFromMesh,
  importGeometry,
  type PDEGeometryInput,
} from '../pde-geometry/geometry-constructors.js';
import { FEMesh } from '../pde-mesh/fe-mesh.js';
import { generateMesh } from '../pde-mesh/mesh-queries.js';
import {
  StationaryResults,
  TimeDependentResults,
  EigenResults,
} from '../pde-results/results-classes.js';
import {
  ReducedStructuralModel,
  ReducedThermalModel,
  reducePDEModel,
} from '../pde-solvers/reduce-model.js';
import { solvepdeeig } from '../pde-solvers/solve-eig.js';
import { solvepde } from '../pde-solvers/solve-pde.js';
import type { PDEFEMatrices, PDEReduceOptions } from '../pde-core/types.js';
export {
  findBoundaryConditions,
  findCoefficients,
  findInitialConditions,
  type FEModelView,
  type PDEModelView,
} from './model-views.js';

/**
 * Container for a general-form 2-D or 3-D finite-element PDE system
 * (mirrors MATLAB `PDEModel`):
 *
 * `m ∂²u/∂t² + d ∂u/∂t - ∇·(c ∇u) + a u = f`
 *
 * Supports scalar (`N = 1`) and coupled (`N >= 1`) systems, per-subdomain
 * piecewise coefficients, Dirichlet/Neumann/Robin/Periodic boundary conditions,
 * and stationary, transient, and eigenvalue solves.
 */
export class PDEModel {
  /** Runtime kind tag. */
  readonly kind = 'PDEModel' as const;
  /** Number of coupled PDE equations `N >= 1`. */
  readonly PDESystemSize: number;
  /** Attached 2-D or 3-D geometry (if set). */
  Geometry?: PDEGeometry;
  /** Generated or imported finite-element mesh (if set). */
  Mesh?: FEMesh;
  /** Recorded PDE coefficient assignments (last-match wins). */
  readonly EquationCoefficients: PDECoefficientAssignment[] = [];
  /** Recorded boundary conditions (last-match wins per region). */
  readonly BoundaryConditions: PDEBoundaryCondition[] = [];
  /** Recorded initial conditions (last-match wins per region). */
  readonly InitialConditions: PDEInitialCondition[] = [];
  /** Optional linear-elasticity physics metadata for structural FEModel translation. */
  Elasticity?: {
    YoungsModulus: number;
    PoissonsRatio: number;
    PlaneType: 'planeStress' | 'planeStrain';
    MassDensity: number;
  };
  /** Optional point/vertex loads `[nodeOrVertexId, eqIndex1Based, value]`. */
  readonly PointLoads: Array<{ vertexID: number; value: number[] }> = [];

  /** Construct a {@link PDEModel} for `N` PDE equations (default `1`). */
  constructor(N = 1) {
    this.PDESystemSize = assertPositiveInt('PDEModel', 'N', N, 1);
  }

  /** Attach geometry to this model (internal hook used by geometry constructors). */
  _attachGeometry(geom: PDEGeometry): void {
    this.Geometry = geom;
    this.Mesh = undefined;
  }

  /** Attach mesh to this model (internal hook used by `generateMesh`). */
  _attachMesh(mesh: FEMesh): void {
    this.Mesh = mesh;
  }

  /** Attach a 2-D `dl` geometry via {@link geometryFromEdges}. */
  geometryFromEdges(dl: number[][]): this {
    geometryFromEdges(this, dl);
    return this;
  }

  /** Attach a 2-D or 3-D discrete geometry from mesh arrays via {@link geometryFromMesh}. */
  geometryFromMesh(nodes: number[][], elements: number[][]): this {
    geometryFromMesh(this, nodes, elements);
    return this;
  }

  /** Import a 3-D STL/OBJ surface geometry via {@link importGeometry}. */
  importGeometry(
    source:
      | string
      | Uint8Array
      | ArrayBuffer
      | { vertices: number[][]; triangles: Array<[number, number, number]> }
  ): this {
    importGeometry(this, source);
    return this;
  }

  /** Attach any geometry supported by {@link fegeometry}. */
  setGeometry(source: PDEGeometryInput): this {
    this._attachGeometry(fegeometry(source));
    return this;
  }

  /** Specify PDE coefficients via {@link specifyCoefficients}. */
  specifyCoefficients(options: PDECoefficientsOptions): PDECoefficientAssignment {
    return specifyCoefficients(this, options);
  }

  /** Apply a boundary condition via {@link applyBoundaryCondition}. */
  applyBoundaryCondition(
    type: PDEBoundaryConditionType,
    regionType: PDERegionTypeInput,
    regionID: number | number[],
    options?: PDEBoundaryConditionOptions
  ): PDEBoundaryCondition {
    return applyBoundaryCondition(this, type, regionType, regionID, options);
  }

  /** Set initial conditions via {@link setInitialConditions}. */
  setInitialConditions(
    u0: PDEInitialValue | StationaryResults | TimeDependentResults,
    ut0OrOptions?: PDEInitialValue | PDEInitialConditionOptions
  ): PDEInitialCondition {
    return setInitialConditions(this, u0, ut0OrOptions);
  }

  /** Generate and attach a finite-element mesh via {@link generateMesh}. */
  generateMesh(options?: PDEMeshOptions): FEMesh {
    return generateMesh(this, options);
  }

  /** Assemble FEM matrices `(K, A, M, D, F, Q, G, H, R)` via `assembleFEMatrices`. */
  assembleMatrices(nullspace: 'none' | 'nullspace' | 'stiff-spring' = 'nullspace'): PDEFEMatrices {
    return assembleFEMatrices(this, nullspace);
  }

  /**
   * Solve the stationary or time-dependent PDE (non-colliding method form of
   * MATLAB `solve(model)` / `solvepde(model, tlist)`).
   */
  solve(tlist?: number[]): StationaryResults | TimeDependentResults {
    return solvepde(this, tlist);
  }

  /** Solve the FEM eigenvalue problem on `[range[0], range[1]]` via `solvepdeeig`. */
  solveEig(range: [number, number]): EigenResults {
    return solvepdeeig(this, range);
  }

  /** Compute a modal reduced-order model via `reducePDEModel`. */
  reduce(options?: PDEReduceOptions): ReducedStructuralModel | ReducedThermalModel {
    return reducePDEModel(this, options);
  }

  /** Create an independent deep copy of this {@link PDEModel}. */
  clone(): PDEModel {
    const copy = new PDEModel(this.PDESystemSize);
    copy.Geometry = this.Geometry;
    copy.Mesh = this.Mesh;
    for (const c of this.EquationCoefficients)
      copy.EquationCoefficients.push({ ...c, RegionID: c.RegionID.slice() });
    for (const b of this.BoundaryConditions)
      copy.BoundaryConditions.push({ ...b, RegionID: b.RegionID.slice() });
    for (const ic of this.InitialConditions)
      copy.InitialConditions.push({ ...ic, RegionID: ic.RegionID.slice() });
    if (this.Elasticity) copy.Elasticity = { ...this.Elasticity };
    for (const pl of this.PointLoads)
      copy.PointLoads.push({ vertexID: pl.vertexID, value: pl.value.slice() });
    return copy;
  }
}

/**
 * Create a general-form {@link PDEModel} for `N` coupled PDEs (MATLAB `createpde`).
 *
 * @param N - Number of equations in the PDE system (positive integer, default `1`)
 */
export function createpde(N = 1): PDEModel {
  return new PDEModel(N);
}

/** Validate that `model` is a {@link PDEModel}. */
function assertPDEModel(fn: string, model: unknown): PDEModel {
  if (!(model instanceof PDEModel)) {
    throw new TypeError(`${fn}: first argument must be a PDEModel created via createpde()`);
  }
  return model;
}

/**
 * Specify PDE coefficients `m, d, c, a, f` globally or on specific 2-D `Face`
 * / 3-D `Cell` subdomains (MATLAB `specifyCoefficients`).
 */
export function specifyCoefficients(
  model: PDEModel,
  options: PDECoefficientsOptions
): PDECoefficientAssignment {
  const m = assertPDEModel('specifyCoefficients', model);
  if (typeof options !== 'object' || options === null || Array.isArray(options)) {
    throw new TypeError('specifyCoefficients: options must be a plain object');
  }
  let regionType: 'Face' | 'Cell' | 'All' = 'All';
  let regionID: number[] = [];
  if (options.Face !== undefined && options.Cell !== undefined) {
    throw new TypeError('specifyCoefficients: specify either Face or Cell, not both');
  }
  if (options.Face !== undefined) {
    regionType = 'Face';
    regionID = normalizeRegionIDs('specifyCoefficients', options.Face);
  } else if (options.Cell !== undefined) {
    regionType = 'Cell';
    regionID = normalizeRegionIDs('specifyCoefficients', options.Cell);
  }

  if (options.Elasticity !== undefined) {
    if (regionType !== 'All') {
      throw new RangeError(
        'specifyCoefficients: Elasticity applies to the whole model; omit Face and Cell'
      );
    }
    m.Elasticity = { ...options.Elasticity };
  }

  const assignment: PDECoefficientAssignment = {
    m: options.m ?? 0,
    d: options.d ?? 0,
    c: options.c ?? 1,
    a: options.a ?? 0,
    f: options.f ?? 0,
    convection: options.convection,
    conservativeConvection: options.conservativeConvection === true,
    RegionType: regionType,
    RegionID: regionID,
  };
  m.EquationCoefficients.push(assignment);
  return assignment;
}

/**
 * Apply a Dirichlet, Neumann, mixed/Robin, or periodic boundary condition to
 * edge(s), face(s), or vertex(es) of a {@link PDEModel} (MATLAB `applyBoundaryCondition`).
 */
export function applyBoundaryCondition(
  model: PDEModel,
  type: PDEBoundaryConditionType,
  regionType: PDERegionTypeInput,
  regionID: number | number[],
  options?: PDEBoundaryConditionOptions
): PDEBoundaryCondition {
  const m = assertPDEModel('applyBoundaryCondition', model);
  if (type !== 'dirichlet' && type !== 'neumann' && type !== 'mixed' && type !== 'periodic') {
    throw new TypeError(
      `applyBoundaryCondition: type must be 'dirichlet', 'neumann', 'mixed', or 'periodic' (got '${String(type)}')`
    );
  }
  const rt = normalizeBoundaryRegionType('applyBoundaryCondition', regionType);
  const ids = normalizeRegionIDs('applyBoundaryCondition', regionID);
  const opts = options ?? {};
  if (typeof opts !== 'object' || opts === null || Array.isArray(opts)) {
    throw new TypeError('applyBoundaryCondition: options must be an object');
  }

  let eqIndices: number[] | undefined;
  if (opts.EquationIndex !== undefined) {
    eqIndices = normalizeRegionIDs('applyBoundaryCondition', opts.EquationIndex);
    for (const eq of eqIndices) {
      if (eq > m.PDESystemSize) {
        throw new RangeError(
          `applyBoundaryCondition: EquationIndex ${eq} exceeds PDESystemSize (${m.PDESystemSize})`
        );
      }
    }
  }

  const masterIds =
    opts.MasterRegionID !== undefined
      ? normalizeRegionIDs('applyBoundaryCondition', opts.MasterRegionID)
      : undefined;

  const bc: PDEBoundaryCondition = {
    Type: type,
    RegionType: rt,
    RegionID: ids,
    u: opts.u,
    r: opts.r,
    h: opts.h,
    g: opts.g,
    q: opts.q,
    EquationIndex: eqIndices,
    PeriodicMap: opts.PeriodicMap,
    PeriodicScale: opts.PeriodicScale,
    PeriodicOffset: opts.PeriodicOffset,
    MasterRegionID: masterIds,
    AmbientTemperature: opts.AmbientTemperature,
    Emissivity: opts.Emissivity,
    StefanBoltzmannConstant: opts.StefanBoltzmannConstant,
  };
  m.BoundaryConditions.push(bc);
  return bc;
}

/**
 * Set initial conditions `u(x, 0) = u0` and optional initial velocity
 * `∂u/∂t(x, 0) = ut0` globally or on a specific region of a {@link PDEModel}
 * (MATLAB `setInitialConditions`).
 *
 * Also accepts a previous {@link StationaryResults} or {@link TimeDependentResults}
 * as `u0` to warm-start a transient simulation!
 */
export function setInitialConditions(
  model: PDEModel,
  u0: PDEInitialValue | StationaryResults | TimeDependentResults,
  ut0OrOptions?: PDEInitialValue | PDEInitialConditionOptions,
  regionTypeArg?: PDERegionTypeInput,
  regionIDArg?: number | number[]
): PDEInitialCondition {
  const m = assertPDEModel('setInitialConditions', model);

  let resolvedU0: PDEInitialValue;
  if (u0 instanceof StationaryResults) {
    resolvedU0 = (loc) => {
      const vals: number[] = [];
      for (let eq = 1; eq <= Math.min(m.PDESystemSize, u0.NumEquations); eq++) {
        const v =
          u0.Mesh.Dimension === 3
            ? (u0.interpolateSolution(loc.x, loc.y, loc.z ?? 0, eq) as number)
            : (u0.interpolateSolution(loc.x, loc.y, eq) as number);
        vals.push(Number.isFinite(v) ? v : 0);
      }
      return m.PDESystemSize === 1 ? vals[0] : vals;
    };
  } else if (u0 instanceof TimeDependentResults) {
    const lastStep = u0.SolutionTimes.length;
    resolvedU0 = (loc) => {
      const vals: number[] = [];
      for (let eq = 1; eq <= Math.min(m.PDESystemSize, u0.NumEquations); eq++) {
        const v =
          u0.Mesh.Dimension === 3
            ? (u0.interpolateSolution(loc.x, loc.y, loc.z ?? 0, eq, lastStep) as number)
            : (u0.interpolateSolution(loc.x, loc.y, eq, lastStep) as number);
        vals.push(Number.isFinite(v) ? v : 0);
      }
      return m.PDESystemSize === 1 ? vals[0] : vals;
    };
  } else if (typeof u0 === 'number' || Array.isArray(u0) || typeof u0 === 'function') {
    resolvedU0 = u0;
  } else {
    throw new TypeError(
      'setInitialConditions: u0 must be a number, number[], callback, StationaryResults, or TimeDependentResults'
    );
  }

  let ut0: PDEInitialValue | undefined;
  let regionType: PDEInitialCondition['RegionType'] = 'All';
  let regionID: number[] = [];

  if (typeof ut0OrOptions === 'object' && ut0OrOptions !== null && !Array.isArray(ut0OrOptions)) {
    ut0 = ut0OrOptions.ut0;
    if (ut0OrOptions.RegionType !== undefined) {
      regionType = normalizeRegionType('setInitialConditions', ut0OrOptions.RegionType);
      regionID = normalizeRegionIDs('setInitialConditions', ut0OrOptions.RegionID);
    }
  } else if (ut0OrOptions !== undefined) {
    ut0 = ut0OrOptions;
  }

  if (regionTypeArg !== undefined) {
    regionType = normalizeRegionType('setInitialConditions', regionTypeArg);
    regionID = normalizeRegionIDs('setInitialConditions', regionIDArg);
  }

  const ic: PDEInitialCondition = {
    u0: resolvedU0,
    ut0,
    RegionType: regionType,
    RegionID: regionID,
  };
  m.InitialConditions.push(ic);
  return ic;
}
