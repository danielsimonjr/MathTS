import { createNamedDenseMatrix, type NamedDenseMatrix } from '../compat-dense-construction.js';
import { createNamedSparseMatrix, type NamedSparseMatrix } from '../compat-sparse-construction.js';
import { moduleDefaults } from './named-compat-defaults.js';

export const namedSparseTolerance = () => moduleDefaults;

export const namedDenseMatrix: NamedDenseMatrix = /* #__PURE__ */ createNamedDenseMatrix();
export const namedSparseMatrix: NamedSparseMatrix =
  /* #__PURE__ */ createNamedSparseMatrix(namedSparseTolerance);

/** Constructors used by the named compatibility functions. */
export const namedMatrixOwners = { DenseMatrix: namedDenseMatrix, SparseMatrix: namedSparseMatrix };
