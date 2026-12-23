/**
 * Bases of reduced-order models: vibration modes, and the Craig-Bampton basis of
 * constraint modes and fixed-interface modes. {@link romInterface} selects the
 * interface.
 *
 * @packageDocumentation
 */

import type { SparseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  solveDenseGeneralizedSymEig,
  solveFEMLinearSystem,
  solveGeneralizedSymEig,
} from '../pde-core/linear-solver.js';
import { SparseAccumulator, denseModalProject } from '../pde-core/sparse-builder.js';
import type { PDEROMInterface, PDERegionTypeInput } from '../pde-core/types.js';
import { normalizeRegionIDs, normalizeRegionType } from '../pde-core/validation.js';
import { FEMesh } from '../pde-mesh/fe-mesh.js';
import { findNodes } from '../pde-mesh/mesh-queries.js';
import { isFEModelView, isPDEModelView } from '../pde-model/model-views.js';

/** Basis vectors on the free degrees of freedom and the eigenvalues of the reduced model. */
export interface ReductionBasis {
  /** Basis vectors. */
  readonly basis: number[][];
  /** Eigenvalues of the reduced model, ascending. */
  readonly eigenvalues: number[];
}

/** The lowest modes of `K v = λ M v` with `λ` in a range. */
export function modalBasis(
  K: SparseMatrix,
  M: SparseMatrix,
  range: readonly [number, number],
  numModes: number
): ReductionBasis {
  const { eigenvalues, eigenvectors } = solveGeneralizedSymEig(K, M, range);
  return { basis: eigenvectors.slice(0, numModes), eigenvalues: eigenvalues.slice(0, numModes) };
}

/** Rows and columns of a sparse matrix where `keep` is set. */
function principalSubmatrix(A: SparseMatrix, keep: readonly boolean[]): SparseMatrix {
  let count = 0;
  const index = keep.map((k) => (k ? count++ : -1));
  const acc = new SparseAccumulator(count, count);
  for (const { row, col, value } of A.entries()) {
    if (keep[row] && keep[col]) acc.add(index[row], index[col], value);
  }
  return acc.toSparseMatrix();
}

/**
 * Craig-Bampton basis. For each interface coordinate `b` there is the static
 * response `(1 at b, -K_ii⁻¹ K_ib inside)`; the modes of the inside with a fixed
 * interface follow.
 *
 * @param onInterface - Whether each free degree of freedom is on the interface
 * @throws RangeError When no free degree of freedom is on the interface
 */
export function craigBamptonBasis(
  K: SparseMatrix,
  M: SparseMatrix,
  onInterface: readonly boolean[],
  range: readonly [number, number],
  numModes: number
): ReductionBasis {
  const n = K.rows;
  const boundary = onInterface.flatMap((b, i) => (b ? [i] : []));
  const interior = onInterface.flatMap((b, i) => (b ? [] : [i]));
  if (boundary.length === 0) {
    throw new RangeError('reducePDEModel: all interface nodes have prescribed values');
  }
  const isInterior = onInterface.map((b) => !b);
  const Kii = principalSubmatrix(K, isInterior);
  const position = new Map(interior.map((dof, i) => [dof, i]));
  const loads = new Map(boundary.map((dof) => [dof, new Array<number>(interior.length).fill(0)]));
  for (const { row, col, value } of K.entries()) {
    const i = position.get(row);
    const load = loads.get(col);
    if (i !== undefined && load) load[i] -= value;
  }
  const extend = (inside: readonly number[]): number[] => {
    const v = new Array<number>(n).fill(0);
    interior.forEach((dof, i) => (v[dof] = inside[i]));
    return v;
  };
  const basis = boundary.map((dof) => {
    const load = loads.get(dof) ?? [];
    const v = extend(load.some((x) => x !== 0) ? solveFEMLinearSystem(Kii, load) : load);
    v[dof] = 1;
    return v;
  });
  if (interior.length > 0) {
    const inner = solveGeneralizedSymEig(Kii, principalSubmatrix(M, isInterior), range);
    basis.push(...inner.eigenvectors.slice(0, numModes).map(extend));
  }
  const { eigenvalues } = solveDenseGeneralizedSymEig(
    denseModalProject(K, basis),
    denseModalProject(M, basis)
  );
  return { basis, eigenvalues };
}

/**
 * Interface for a reduced-order model (MATLAB `romInterface(model, RegionType,
 * RegionID)`): the mesh nodes on a region. Pass the result to `reducePDEModel` or
 * `FEModel.reduce` as `Interfaces`.
 *
 * @param model - `FEMesh`, or a model with a mesh
 * @param regionType - `'Face'`, `'Edge'` or `'Vertex'`
 * @param regionID - One or more 1-based region IDs
 * @throws RangeError When no node lies on the region
 */
export function romInterface(
  model: unknown,
  regionType: PDERegionTypeInput,
  regionID: number | readonly number[]
): PDEROMInterface {
  const fn = 'romInterface';
  let mesh: FEMesh | null | undefined;
  if (model instanceof FEMesh) mesh = model;
  else if (isFEModelView(model) || isPDEModelView(model)) mesh = model.Mesh;
  else throw new TypeError(`${fn}: the first argument must be a model or an FEMesh`);
  if (!mesh) throw new Error(`${fn}: the model has no Mesh; generate a mesh first`);
  const RegionType = normalizeRegionType(fn, regionType);
  const RegionID = normalizeRegionIDs(fn, regionID);
  const Nodes = [
    ...new Set(RegionID.flatMap((id) => findNodes(mesh, 'region', RegionType, id))),
  ].sort((a, b) => a - b);
  if (Nodes.length === 0) {
    throw new RangeError(`${fn}: no mesh node lies on ${RegionType} ${RegionID.join(', ')}`);
  }
  return { kind: 'ROMInterface', RegionType, RegionID, Nodes };
}
