/**
 * Structural model views and read-only query helpers (`findCoefficients`,
 * `findBoundaryConditions`, `findInitialConditions`) shared by FEM assembly,
 * solvers, and the high-level `PDEModel` / `FEModel` classes.
 *
 * Separating these views from `pde-model.ts` and `fe-model.ts` keeps the
 * module dependency graph strictly acyclic and side-effect-free for bundler
 * tree-shaking.
 *
 * @packageDocumentation
 */

import type {
  PDEAnalysisType,
  PDEBoundaryCondition,
  PDECoefficientAssignment,
  PDECoefficientsOptions,
  PDEInitialCondition,
  PDEMeshOptions,
  PDERegionTypeInput,
} from '../pde-core/types.js';
import {
  normalizeBoundaryRegionType,
  normalizeRegionIDs,
  normalizeRegionType,
} from '../pde-core/validation.js';
import type { PDEGeometry } from '../pde-geometry/geometry-base.js';
import type { FEMesh } from '../pde-mesh/fe-mesh.js';

/** Structural interface satisfied by `PDEModel` for assembly and solvers. */
export interface PDEModelView {
  /** Runtime kind tag. */
  readonly kind: 'PDEModel';
  /** Number of coupled PDE equations `N >= 1`. */
  readonly PDESystemSize: number;
  /** Attached 2-D or 3-D geometry (if set). */
  Geometry?: PDEGeometry;
  /** Generated or imported finite-element mesh (if set). */
  Mesh?: FEMesh;
  /** Recorded PDE coefficient assignments (last-match wins). */
  readonly EquationCoefficients: PDECoefficientAssignment[];
  /** Recorded boundary conditions (last-match wins per region). */
  readonly BoundaryConditions: PDEBoundaryCondition[];
  /** Recorded initial conditions (last-match wins per region). */
  readonly InitialConditions: PDEInitialCondition[];
  /** Optional linear-elasticity physics metadata for structural FEModel translation. */
  Elasticity?: {
    YoungsModulus: number;
    PoissonsRatio: number;
    PlaneType: 'planeStress' | 'planeStrain';
    MassDensity: number;
  };
  /** Optional point/vertex loads. */
  readonly PointLoads: Array<{ vertexID: number; value: number[] }>;
  /** Attach mesh to this model. */
  _attachMesh(mesh: FEMesh): void;
  /** Specify PDE coefficients on this model. */
  specifyCoefficients(options: PDECoefficientsOptions): PDECoefficientAssignment;
  /** Create an independent copy of this model. */
  clone(): PDEModelView;
}

/** Structural interface satisfied by {@link FEModel} for assembly and solvers. */
export interface FEModelView {
  /** Runtime kind tag. */
  readonly kind: 'FEModel';
  /** Physics analysis mode. */
  readonly AnalysisType: PDEAnalysisType;
  /** Number of PDE unknowns per mesh node. */
  readonly NumEquations: number;
  /** Attached 2-D or 3-D geometry. */
  Geometry?: PDEGeometry;
  /** Generated or attached finite-element mesh. */
  Mesh?: FEMesh;
  /** Generate and attach a finite-element mesh. */
  generateMesh(options?: PDEMeshOptions): FEMesh;
  /** Translate physics descriptors into a lower-level {@link PDEModelView}. */
  toPDEModel(): PDEModelView;
}

/** Runtime guard checking whether a value satisfies {@link PDEModelView}. */
export function isPDEModelView(x: unknown): x is PDEModelView {
  return (
    typeof x === 'object' &&
    x !== null &&
    'kind' in x &&
    x.kind === 'PDEModel' &&
    'PDESystemSize' in x &&
    typeof x.PDESystemSize === 'number' &&
    'EquationCoefficients' in x &&
    Array.isArray(x.EquationCoefficients) &&
    'BoundaryConditions' in x &&
    Array.isArray(x.BoundaryConditions) &&
    'InitialConditions' in x &&
    Array.isArray(x.InitialConditions) &&
    'clone' in x &&
    typeof x.clone === 'function'
  );
}

/** Runtime guard checking whether a value satisfies {@link FEModelView}. */
export function isFEModelView(x: unknown): x is FEModelView {
  return (
    typeof x === 'object' &&
    x !== null &&
    'kind' in x &&
    x.kind === 'FEModel' &&
    'AnalysisType' in x &&
    typeof x.AnalysisType === 'string' &&
    'toPDEModel' in x &&
    typeof x.toPDEModel === 'function' &&
    'generateMesh' in x &&
    typeof x.generateMesh === 'function'
  );
}

/**
 * Query the active PDE coefficient assignment(s) for a region or the full model
 * (MATLAB `findCoefficients`).
 */
export function findCoefficients(
  modelOrList: PDEModelView | readonly PDECoefficientAssignment[],
  regionType?: 'Face' | 'Cell' | 'face' | 'cell',
  regionID?: number | number[]
): PDECoefficientAssignment | undefined {
  const list = isPDEModelView(modelOrList)
    ? modelOrList.EquationCoefficients
    : Array.isArray(modelOrList)
      ? modelOrList
      : (() => {
          throw new TypeError(
            'findCoefficients: expected a PDEModel or array of PDECoefficientAssignment'
          );
        })();

  if (regionType === undefined) {
    // Return latest global default assignment
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].RegionType === 'All') return list[i];
    }
    return list[list.length - 1];
  }

  const rt = normalizeRegionType('findCoefficients', regionType);
  if (rt !== 'Face' && rt !== 'Cell') {
    throw new TypeError(`findCoefficients: regionType must be 'Face' or 'Cell' (got '${rt}')`);
  }
  const ids = regionID !== undefined ? normalizeRegionIDs('findCoefficients', regionID) : [];
  const targetId = ids[0];

  // Last-applied matching region assignment wins, then fall back to global 'All'
  for (let i = list.length - 1; i >= 0; i--) {
    const a = list[i];
    if (a.RegionType === rt && (targetId === undefined || a.RegionID.includes(targetId))) {
      return a;
    }
  }
  for (let i = list.length - 1; i >= 0; i--) {
    if (list[i].RegionType === 'All') return list[i];
  }
  return undefined;
}

/**
 * Query active boundary condition(s) assigned to a given geometric region
 * (MATLAB `findBoundaryConditions`).
 */
export function findBoundaryConditions(
  modelOrList: PDEModelView | readonly PDEBoundaryCondition[],
  regionType: PDERegionTypeInput,
  regionID: number | number[]
): PDEBoundaryCondition[] {
  const list = isPDEModelView(modelOrList)
    ? modelOrList.BoundaryConditions
    : Array.isArray(modelOrList)
      ? modelOrList
      : (() => {
          throw new TypeError(
            'findBoundaryConditions: expected a PDEModel or array of PDEBoundaryCondition'
          );
        })();
  const rt = normalizeBoundaryRegionType('findBoundaryConditions', regionType);
  const ids = normalizeRegionIDs('findBoundaryConditions', regionID);

  // For each requested regionID, find the last-assigned BC (MATLAB precedence)
  const matches: PDEBoundaryCondition[] = [];
  const seen = new Set<PDEBoundaryCondition>();
  for (const id of ids) {
    for (let i = list.length - 1; i >= 0; i--) {
      const bc = list[i];
      if (bc.RegionType === rt && bc.RegionID.includes(id)) {
        if (!seen.has(bc)) {
          seen.add(bc);
          matches.push(bc);
        }
        break;
      }
    }
  }
  return matches;
}

/**
 * Query active initial condition(s) on a `PDEModel` (MATLAB `findInitialConditions`).
 */
export function findInitialConditions(
  modelOrList: PDEModelView | readonly PDEInitialCondition[],
  regionType?: PDERegionTypeInput,
  regionID?: number | number[]
): PDEInitialCondition | undefined {
  const list = isPDEModelView(modelOrList)
    ? modelOrList.InitialConditions
    : Array.isArray(modelOrList)
      ? modelOrList
      : (() => {
          throw new TypeError(
            'findInitialConditions: expected a PDEModel or array of PDEInitialCondition'
          );
        })();

  if (regionType === undefined) {
    for (let i = list.length - 1; i >= 0; i--) {
      if (list[i].RegionType === 'All') return list[i];
    }
    return list[list.length - 1];
  }
  const rt = normalizeRegionType('findInitialConditions', regionType);
  const ids = regionID !== undefined ? normalizeRegionIDs('findInitialConditions', regionID) : [];
  const target = ids[0];
  for (let i = list.length - 1; i >= 0; i--) {
    const ic = list[i];
    if (ic.RegionType === rt && (target === undefined || ic.RegionID.includes(target))) {
      return ic;
    }
  }
  for (let i = list.length - 1; i >= 0; i--) {
    if (list[i].RegionType === 'All') return list[i];
  }
  return undefined;
}
