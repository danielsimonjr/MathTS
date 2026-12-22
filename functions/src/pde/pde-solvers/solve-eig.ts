/**
 * Finite-element generalized eigenvalue solver ({@link solvepdeeig}, MATLAB `solvepdeeig`).
 *
 * Solves:
 * - First-order eigenvalue problem `-\nabla \cdot (c \nabla u) + a u = \lambda d u`
 * - Second-order / modal eigenvalue problem `-\nabla \cdot (c \nabla u) + a u = \lambda^2 m u`
 *   (returning `\lambda` in `Eigenvalues`, or `\omega^2` for `d != 0`, matching MATLAB conventions)
 *
 * @packageDocumentation
 */

import { solveGeneralizedSymEig } from '../pde-core/linear-solver.js';
import { SparseAccumulator } from '../pde-core/sparse-builder.js';
import { assertFiniteNumber } from '../pde-core/validation.js';
import { generateMesh } from '../pde-mesh/mesh-queries.js';
import {
  findCoefficients,
  isFEModelView,
  isPDEModelView,
  type FEModelView,
  type PDEModelView,
} from '../pde-model/model-views.js';
import { assembleFEMatrices } from '../pde-assembly/assemble.js';
import { EigenResults } from '../pde-results/results-classes.js';

/** Check if a sparse matrix contains any nonzero entry. */
function isNonZeroMatrix(M: { entries(): Iterable<{ value: number }> }): boolean {
  for (const { value } of M.entries()) {
    if (Math.abs(value) > 1e-30) return true;
  }
  return false;
}

/**
 * Solve the 2-D or 3-D finite-element eigenvalue problem over the spectral
 * interval `range = [lambdaMin, lambdaMax]` (MATLAB `solvepdeeig`).
 *
 * - When `d` is nonzero, solves `K u = λ D u` for `λ ∈ [range[0], range[1]]`.
 * - When `m` is nonzero and `d` is zero, solves `K u = λ² M u` (returning `λ = √μ`
 *   for structural/wave modal problems with `range` as eigenvalue or frequency-squared bounds).
 * - If both `d` and `m` are zero, uses unit mass `d = 1` (standard Laplacian eigenproblem).
 */
export function solvepdeeig(
  model: PDEModelView | FEModelView,
  range: readonly [number, number]
): EigenResults {
  let pde: PDEModelView;
  let isStructuralModal = false;

  if (isFEModelView(model)) {
    if (!model.Mesh) model.generateMesh();
    isStructuralModal = model.AnalysisType === 'structuralModal';
    pde = model.toPDEModel();
  } else if (isPDEModelView(model)) {
    pde = model;
  } else {
    throw new TypeError('solvepdeeig: first argument must be a PDEModel or FEModel');
  }

  if (!Array.isArray(range) || range.length !== 2) {
    throw new TypeError('solvepdeeig: range must be a 2-element array [lambdaMin, lambdaMax]');
  }
  const lo =
    range[0] === -Infinity ? -Infinity : assertFiniteNumber('solvepdeeig', 'range[0]', range[0]);
  const hi =
    range[1] === Infinity ? Infinity : assertFiniteNumber('solvepdeeig', 'range[1]', range[1]);
  if (lo > hi) {
    throw new RangeError(`solvepdeeig: range[0] (${lo}) must be <= range[1] (${hi})`);
  }

  if (!pde.Mesh) {
    if (!pde.Geometry) {
      throw new Error('solvepdeeig: model has neither Mesh nor Geometry');
    }
    generateMesh(pde);
  }
  const mesh = pde.Mesh!;
  const N = pde.PDESystemSize;

  let fem = assembleFEMatrices(pde, 'nullspace');
  const hasD = isNonZeroMatrix(fem.Dc!);
  const hasM = isNonZeroMatrix(fem.Mc!);

  let massMat = fem.Dc!;
  let useSqrt = false;

  if (hasD) {
    massMat = fem.Dc!;
  } else if (hasM) {
    massMat = fem.Mc!;
    useSqrt = isStructuralModal;
  } else {
    // Default unit mass matrix when neither d nor m was specified
    const clone = pde.clone();
    clone.EquationCoefficients.length = 0;
    for (const c of pde.EquationCoefficients) {
      clone.EquationCoefficients.push({ ...c, d: 1 });
    }
    if (clone.EquationCoefficients.length === 0) {
      clone.specifyCoefficients({ m: 0, d: 1, c: 1, a: 0, f: 0 });
    }
    fem = assembleFEMatrices(clone, 'nullspace');
    massMat = fem.Dc!;
  }

  const rawRange: [number, number] = useSqrt
    ? [lo <= 0 ? -Infinity : lo * lo, hi === Infinity ? Infinity : hi * hi]
    : [lo, hi];

  const { eigenvalues: rawVals, eigenvectors: reducedVecs } = solveGeneralizedSymEig(
    fem.Kc!,
    massMat,
    rawRange
  );

  // Lift reduced eigenvectors back to full nodal DOFs (homogeneous Dirichlet BCs -> 0)
  const B = fem.B!;
  const nDofs = mesh.NumNodes * N;
  const fullVecs: number[][] = reducedVecs.map((vc) => {
    const u = new Array<number>(nDofs).fill(0);
    for (const { row, col, value } of B.entries()) {
      u[row] += value * vc[col];
    }
    return u;
  });

  const finalVals = useSqrt ? rawVals.map((mu) => Math.sqrt(Math.max(0, mu))) : rawVals;

  // Ensure exact empty sparse fallback never errors
  const coeffC = findCoefficients(pde)?.c ?? 1;
  void SparseAccumulator;
  return new EigenResults(mesh, finalVals, fullVecs, N, coeffC);
}
