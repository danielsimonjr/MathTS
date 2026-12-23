/** Composite operations built on factory or typed functions. */
export { nanmedian } from './nan-reductions.js';

// Gap-analysis 2026-11-04 Batch E2 — special matrices, linalg extras, geometry predicates/curves.
export {
  hilbertMatrix,
  invHilbertMatrix,
  hadamardMatrix,
  pascalMatrix,
  dftMatrix,
  hankelMatrix,
  blockDiag,
  khatriRao,
  fiedlerMatrix,
  leslieMatrix,
  helmertMatrix,
  HadamardMatrix,
  type HadamardMatrixOptions,
} from './linalg-special-matrices.js';
export {
  subspaceAngles,
  signm,
  fractionalMatrixPower,
  choleskyUpdate,
  choleskyDowndate,
} from './linalg-extra2.js';
export { unifiedAddVertex as addVertex } from './domain-unified.js';
