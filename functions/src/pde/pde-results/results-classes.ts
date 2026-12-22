/**
 * Result classes for PDE/FEM solves: {@link StationaryResults},
 * {@link TimeDependentResults}, {@link EigenResults}, and factory
 * {@link createPDEResults} (matching MATLAB PDE Toolbox).
 *
 * @packageDocumentation
 */

import type { PDECoeffValue } from '../pde-core/types.js';
import { assertPositiveInt } from '../pde-core/validation.js';
import { FEMesh } from '../pde-mesh/fe-mesh.js';
import {
  computeNodalGradients,
  evaluateCGradient,
  evaluateGradient,
  type PDEGradientResult,
} from './gradients.js';
import { interpolateSolution } from './interpolation.js';

/** Extract a scalar component vector of length `nNodes` from block-stacked `u` (`nNodes * N`). */
function sliceComponent(
  u: readonly number[],
  nNodes: number,
  eqIdx1: number,
  numEq: number
): number[] {
  const eq = assertPositiveInt('PDEResults', 'equationIndex', eqIdx1, 1);
  if (eq > numEq) {
    throw new RangeError(`PDEResults: equationIndex ${eq} exceeds NumEquations (${numEq})`);
  }
  const off = (eq - 1) * nNodes;
  return u.slice(off, off + nNodes);
}

/**
 * Result of a stationary elliptic/thermal/structural/electrostatic PDE solve
 * (mirrors MATLAB `StationaryResults`).
 */
export class StationaryResults {
  /** Runtime kind tag. */
  readonly kind = 'StationaryResults' as const;
  /** Underlying finite-element mesh. */
  readonly Mesh: FEMesh;
  /** Number of PDE equations `N`. */
  readonly NumEquations: number;
  /**
   * Nodal solution values:
   * - Scalar (`N = 1`): `number[]` of length `NumNodes`.
   * - System (`N > 1`): `number[][]` of shape `NumNodes × N`.
   */
  readonly NodalSolution: number[] | number[][];
  /** Raw DOF-stacked solution vector of length `NumNodes * N`. */
  readonly RawSolution: number[];
  /** Nodal x-gradient (`∂u/∂x` for primary equation). */
  readonly XGradients: number[];
  /** Nodal y-gradient (`∂u/∂y` for primary equation). */
  readonly YGradients: number[];
  /** Nodal z-gradient (`∂u/∂z`, present in 3-D). */
  readonly ZGradients?: number[];
  /** Diffusion coefficient `c` retained for {@link evaluateCGradient}. */
  readonly CoefficientC?: PDECoeffValue;

  /** Construct a {@link StationaryResults} instance. */
  constructor(mesh: FEMesh, uFull: readonly number[], numEquations = 1, coeffC?: PDECoeffValue) {
    if (!(mesh instanceof FEMesh)) {
      throw new TypeError('StationaryResults: mesh must be an FEMesh');
    }
    const nNodes = mesh.NumNodes;
    if (uFull.length !== nNodes * numEquations) {
      throw new RangeError(
        `StationaryResults: solution length (${uFull.length}) must equal NumNodes * NumEquations (${nNodes * numEquations})`
      );
    }
    this.Mesh = mesh;
    this.NumEquations = numEquations;
    this.RawSolution = uFull.slice();
    this.CoefficientC = coeffC;

    if (numEquations === 1) {
      this.NodalSolution = uFull.slice();
    } else {
      this.NodalSolution = Array.from({ length: nNodes }, (_, i) =>
        Array.from({ length: numEquations }, (_, eq) => uFull[eq * nNodes + i])
      );
    }

    const grad = computeNodalGradients(mesh, sliceComponent(uFull, nNodes, 1, numEquations));
    this.XGradients = grad.ux;
    this.YGradients = grad.uy;
    this.ZGradients = grad.uz;
  }

  /** Extract 1-based equation component nodal vector. */
  getNodalVector(eqIdx1 = 1): number[] {
    return sliceComponent(this.RawSolution, this.Mesh.NumNodes, eqIdx1, this.NumEquations);
  }

  /** Interpolate solution at `(xq, yq, zq?)`. */
  interpolateSolution(
    xq: number | number[],
    yq: number | number[],
    zqOrEq?: number | number[],
    eqIdx?: number
  ): number | number[] {
    return interpolateSolution(this, xq, yq, zqOrEq, eqIdx);
  }

  /** Alias matching MATLAB `.evaluate(...)`. */
  evaluate(
    xq: number | number[],
    yq: number | number[],
    zqOrEq?: number | number[],
    eqIdx?: number
  ): number | number[] {
    return interpolateSolution(this, xq, yq, zqOrEq, eqIdx);
  }

  /** Evaluate gradient `∇u` at mesh nodes or query points. */
  evaluateGradient(
    xq?: number | number[],
    yq?: number | number[],
    zqOrEq?: number | number[],
    eqIdx?: number
  ): PDEGradientResult {
    return evaluateGradient(this, xq, yq, zqOrEq, eqIdx);
  }

  /** Evaluate c-weighted flux `c ∇u` at mesh nodes or query points. */
  evaluateCGradient(
    xq?: number | number[],
    yq?: number | number[],
    zqOrEq?: number | number[],
    eqIdx?: number
  ): PDEGradientResult {
    return evaluateCGradient(this, xq, yq, zqOrEq, eqIdx);
  }
}

/**
 * Result of a time-dependent parabolic or hyperbolic PDE solve
 * (mirrors MATLAB `TimeDependentResults`).
 */
export class TimeDependentResults {
  /** Runtime kind tag. */
  readonly kind = 'TimeDependentResults' as const;
  /** Underlying finite-element mesh. */
  readonly Mesh: FEMesh;
  /** Number of PDE equations `N`. */
  readonly NumEquations: number;
  /** Output simulation times (length `nTimes`). */
  readonly SolutionTimes: number[];
  /**
   * Nodal solution across time:
   * - Scalar (`N = 1`): `NumNodes × nTimes` (`NodalSolution[nodeIdx][timeIdx]`).
   * - System (`N > 1`): `NumNodes × N × nTimes`.
   */
  readonly NodalSolution: number[][] | number[][][];
  /** Raw per-time-step DOF vectors `[timeIdx][dofIdx]`. */
  readonly RawSolutions: number[][];
  /** Nodal x-gradients `NumNodes × nTimes`. */
  readonly XGradients: number[][];
  /** Nodal y-gradients `NumNodes × nTimes`. */
  readonly YGradients: number[][];
  /** Nodal z-gradients `NumNodes × nTimes` (3-D only). */
  readonly ZGradients?: number[][];
  /** Diffusion coefficient `c` retained for {@link evaluateCGradient}. */
  readonly CoefficientC?: PDECoeffValue;

  /** Construct a {@link TimeDependentResults} instance. */
  constructor(
    mesh: FEMesh,
    uSteps: ReadonlyArray<readonly number[]>,
    tlist: readonly number[],
    numEquations = 1,
    coeffC?: PDECoeffValue
  ) {
    if (!(mesh instanceof FEMesh)) {
      throw new TypeError('TimeDependentResults: mesh must be an FEMesh');
    }
    const nNodes = mesh.NumNodes;
    const nt = tlist.length;
    if (uSteps.length !== nt) {
      throw new RangeError(
        `TimeDependentResults: number of solution steps (${uSteps.length}) must match SolutionTimes length (${nt})`
      );
    }
    this.Mesh = mesh;
    this.NumEquations = numEquations;
    this.SolutionTimes = tlist.slice();
    this.RawSolutions = uSteps.map((s) => s.slice());
    this.CoefficientC = coeffC;

    if (numEquations === 1) {
      this.NodalSolution = Array.from({ length: nNodes }, (_, i) =>
        Array.from({ length: nt }, (_, k) => uSteps[k][i])
      );
    } else {
      this.NodalSolution = Array.from({ length: nNodes }, (_, i) =>
        Array.from({ length: numEquations }, (_, eq) =>
          Array.from({ length: nt }, (_, k) => uSteps[k][eq * nNodes + i])
        )
      );
    }

    const xGrads: number[][] = Array.from({ length: nNodes }, () => new Array<number>(nt));
    const yGrads: number[][] = Array.from({ length: nNodes }, () => new Array<number>(nt));
    const zGrads: number[][] | undefined =
      mesh.Dimension === 3
        ? Array.from({ length: nNodes }, () => new Array<number>(nt))
        : undefined;

    for (let k = 0; k < nt; k++) {
      const g = computeNodalGradients(mesh, sliceComponent(uSteps[k], nNodes, 1, numEquations));
      for (let i = 0; i < nNodes; i++) {
        xGrads[i][k] = g.ux[i];
        yGrads[i][k] = g.uy[i];
        if (zGrads && g.uz) zGrads[i][k] = g.uz[i];
      }
    }
    this.XGradients = xGrads;
    this.YGradients = yGrads;
    this.ZGradients = zGrads;
  }

  /** Extract nodal vector for 1-based equation `eqIdx1` and 1-based time index `timeIdx1`. */
  getNodalVector(eqIdx1 = 1, timeIdx1?: number): number[] {
    const idx =
      timeIdx1 === undefined
        ? this.SolutionTimes.length
        : assertPositiveInt('TimeDependentResults', 'timeIndex', timeIdx1, 1);
    if (idx > this.SolutionTimes.length) {
      throw new RangeError(
        `TimeDependentResults: timeIndex ${idx} exceeds SolutionTimes length (${this.SolutionTimes.length})`
      );
    }
    return sliceComponent(
      this.RawSolutions[idx - 1],
      this.Mesh.NumNodes,
      eqIdx1,
      this.NumEquations
    );
  }

  /** Interpolate solution at `(xq, yq, zq?)` for a 1-based time step (default last step). */
  interpolateSolution(
    xq: number | number[],
    yq: number | number[],
    zqOrEq?: number | number[],
    eqOrStep?: number,
    stepIdx?: number
  ): number | number[] {
    return interpolateSolution(this, xq, yq, zqOrEq, eqOrStep, stepIdx);
  }

  /** Alias matching MATLAB `.evaluate(...)`. */
  evaluate(
    xq: number | number[],
    yq: number | number[],
    zqOrEq?: number | number[],
    eqOrStep?: number,
    stepIdx?: number
  ): number | number[] {
    return interpolateSolution(this, xq, yq, zqOrEq, eqOrStep, stepIdx);
  }

  /** Evaluate gradient at query points or mesh nodes. */
  evaluateGradient(
    xq?: number | number[],
    yq?: number | number[],
    zqOrEq?: number | number[],
    eqOrStep?: number,
    stepIdx?: number
  ): PDEGradientResult {
    return evaluateGradient(this, xq, yq, zqOrEq, eqOrStep, stepIdx);
  }

  /** Evaluate c-weighted flux at query points or mesh nodes. */
  evaluateCGradient(
    xq?: number | number[],
    yq?: number | number[],
    zqOrEq?: number | number[],
    eqOrStep?: number,
    stepIdx?: number
  ): PDEGradientResult {
    return evaluateCGradient(this, xq, yq, zqOrEq, eqOrStep, stepIdx);
  }
}

/**
 * Result of a finite-element eigenvalue solve (`solvepdeeig` / modal analysis)
 * (mirrors MATLAB `EigenResults`).
 */
export class EigenResults {
  /** Runtime kind tag. */
  readonly kind = 'EigenResults' as const;
  /** Underlying finite-element mesh. */
  readonly Mesh: FEMesh;
  /** Number of PDE equations `N`. */
  readonly NumEquations: number;
  /** Eigenvalues sorted ascending (`λ_1 <= λ_2 <= ...`). */
  readonly Eigenvalues: number[];
  /**
   * Eigenvectors stored as `NumNodes × nModes` (scalar) or `NumNodes × N × nModes`.
   * Each mode satisfies `v^T M v = 1`.
   */
  readonly Eigenvectors: number[][] | number[][][];
  /** Raw per-mode DOF vectors `[modeIdx][dofIdx]`. */
  readonly RawEigenvectors: number[][];
  /** Diffusion coefficient `c` retained for {@link evaluateCGradient}. */
  readonly CoefficientC?: PDECoeffValue;

  /** Construct an {@link EigenResults} instance. */
  constructor(
    mesh: FEMesh,
    eigenvalues: readonly number[],
    eigenvectors: ReadonlyArray<readonly number[]>,
    numEquations = 1,
    coeffC?: PDECoeffValue
  ) {
    if (!(mesh instanceof FEMesh)) {
      throw new TypeError('EigenResults: mesh must be an FEMesh');
    }
    const nNodes = mesh.NumNodes;
    const nModes = eigenvalues.length;
    if (eigenvectors.length !== nModes) {
      throw new RangeError(
        `EigenResults: eigenvector count (${eigenvectors.length}) must match eigenvalue count (${nModes})`
      );
    }
    this.Mesh = mesh;
    this.NumEquations = numEquations;
    this.Eigenvalues = eigenvalues.slice();
    this.RawEigenvectors = eigenvectors.map((v) => v.slice());
    this.CoefficientC = coeffC;

    if (numEquations === 1) {
      this.Eigenvectors = Array.from({ length: nNodes }, (_, i) =>
        Array.from({ length: nModes }, (_, m) => eigenvectors[m][i])
      );
    } else {
      this.Eigenvectors = Array.from({ length: nNodes }, (_, i) =>
        Array.from({ length: numEquations }, (_, eq) =>
          Array.from({ length: nModes }, (_, m) => eigenvectors[m][eq * nNodes + i])
        )
      );
    }
  }

  /** Extract nodal eigenvector for 1-based equation `eqIdx1` and 1-based mode `modeIdx1`. */
  getNodalVector(eqIdx1 = 1, modeIdx1 = 1): number[] {
    const mode = assertPositiveInt('EigenResults', 'modeIndex', modeIdx1, 1);
    if (mode > this.Eigenvalues.length) {
      throw new RangeError(
        `EigenResults: modeIndex ${mode} exceeds number of computed modes (${this.Eigenvalues.length})`
      );
    }
    return sliceComponent(
      this.RawEigenvectors[mode - 1],
      this.Mesh.NumNodes,
      eqIdx1,
      this.NumEquations
    );
  }

  /** Interpolate mode shape at `(xq, yq, zq?)`. */
  interpolateSolution(
    xq: number | number[],
    yq: number | number[],
    zqOrEq?: number | number[],
    eqOrMode?: number,
    modeIdx?: number
  ): number | number[] {
    return interpolateSolution(this, xq, yq, zqOrEq, eqOrMode, modeIdx);
  }

  /** Alias matching MATLAB `.evaluate(...)`. */
  evaluate(
    xq: number | number[],
    yq: number | number[],
    zqOrEq?: number | number[],
    eqOrMode?: number,
    modeIdx?: number
  ): number | number[] {
    return interpolateSolution(this, xq, yq, zqOrEq, eqOrMode, modeIdx);
  }

  /** Evaluate gradient of a mode shape. */
  evaluateGradient(
    xq?: number | number[],
    yq?: number | number[],
    zqOrEq?: number | number[],
    eqOrMode?: number,
    modeIdx?: number
  ): PDEGradientResult {
    return evaluateGradient(this, xq, yq, zqOrEq, eqOrMode, modeIdx);
  }

  /** Evaluate c-weighted gradient of a mode shape. */
  evaluateCGradient(
    xq?: number | number[],
    yq?: number | number[],
    zqOrEq?: number | number[],
    eqOrMode?: number,
    modeIdx?: number
  ): PDEGradientResult {
    return evaluateCGradient(this, xq, yq, zqOrEq, eqOrMode, modeIdx);
  }
}

/** Model-like object carrying a `Mesh` and `PDESystemSize`. */
interface ResultsModelInput {
  Mesh?: FEMesh;
  PDESystemSize?: number;
}

/**
 * Construct a {@link StationaryResults}, {@link TimeDependentResults}, or
 * {@link EigenResults} object from a model (or {@link FEMesh}) and raw nodal
 * solution data (MATLAB `createPDEResults`).
 */
export function createPDEResults(
  modelOrMesh: ResultsModelInput | FEMesh,
  u: number[] | number[][],
  tlistOrLambda?: number[],
  resultType?: 'stationary' | 'time-dependent' | 'eigen'
): StationaryResults | TimeDependentResults | EigenResults {
  let mesh: FEMesh;
  let numEq = 1;
  if (modelOrMesh instanceof FEMesh) {
    mesh = modelOrMesh;
  } else if (
    typeof modelOrMesh === 'object' &&
    modelOrMesh !== null &&
    modelOrMesh.Mesh instanceof FEMesh
  ) {
    mesh = modelOrMesh.Mesh;
    numEq = modelOrMesh.PDESystemSize ?? 1;
  } else {
    throw new TypeError('createPDEResults: expected a PDEModel with Mesh or an FEMesh');
  }

  if (!Array.isArray(u) || u.length === 0) {
    throw new TypeError('createPDEResults: u must be a non-empty solution vector or matrix');
  }

  if (resultType === 'eigen') {
    if (!Array.isArray(tlistOrLambda)) {
      throw new TypeError('createPDEResults(eigen): eigenvalues array is required');
    }
    const cols = normalizeColumns(u, mesh.NumNodes * numEq, tlistOrLambda.length);
    return new EigenResults(mesh, tlistOrLambda, cols, numEq);
  }

  if (resultType === 'time-dependent' || (tlistOrLambda !== undefined && Array.isArray(u[0]))) {
    if (!Array.isArray(tlistOrLambda)) {
      throw new TypeError('createPDEResults(time-dependent): tlist array is required');
    }
    const cols = normalizeColumns(u, mesh.NumNodes * numEq, tlistOrLambda.length);
    return new TimeDependentResults(mesh, cols, tlistOrLambda, numEq);
  }

  if (typeof u[0] === 'number') {
    return new StationaryResults(mesh, u as number[], numEq);
  }
  const mat = u as number[][];
  const flat: number[] = [];
  if (mat.length === mesh.NumNodes && mat[0].length === numEq) {
    for (let eq = 0; eq < numEq; eq++) {
      for (let i = 0; i < mesh.NumNodes; i++) flat.push(mat[i][eq]);
    }
  } else {
    for (const row of mat) {
      for (const v of row) flat.push(v);
    }
  }
  return new StationaryResults(mesh, flat, numEq);
}

/** Normalize an `nDofs × nCols` or `nCols × nDofs` matrix into `nCols` vectors of length `nDofs`. */
function normalizeColumns(u: number[] | number[][], nDofs: number, nCols: number): number[][] {
  if (typeof u[0] === 'number') {
    if (nCols === 1 && u.length === nDofs) return [u as number[]];
    throw new RangeError('createPDEResults: 1-D u cannot represent multiple columns');
  }
  const mat = u as number[][];
  if (mat.length === nCols && mat[0].length === nDofs) {
    return mat.map((row) => row.slice());
  }
  if (mat.length === nDofs && mat[0].length === nCols) {
    return Array.from({ length: nCols }, (_, c) =>
      Array.from({ length: nDofs }, (_, r) => mat[r][c])
    );
  }
  throw new RangeError(
    `createPDEResults: solution shape (${mat.length}×${mat[0].length}) incompatible with (${nDofs} DOFs, ${nCols} steps/modes)`
  );
}
