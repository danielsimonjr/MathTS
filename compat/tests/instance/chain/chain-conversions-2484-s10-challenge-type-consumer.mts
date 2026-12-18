// Slice 10 challenge (Refs #2484, Refs #1855): mathjs 15.3.0 declares
// `bignumber(Matrix): Matrix` and `complex(Matrix): Matrix`, and both runtimes
// return a DenseMatrix / SparseMatrix (probed: `.type` is DenseMatrix,
// DenseMatrix, SparseMatrix). compat must type these as a Matrix too.
import { all, create, type Matrix } from '@danielsimonjr/mathts-compat';

const math = create(all);

export const bignumberMatrix: Matrix = math.bignumber(math.matrix([1, 2]));
export const bignumberSparse: Matrix = math.bignumber(math.sparse([[1]]));
export const complexMatrix: Matrix = math.complex(math.matrix([1, 2]));
export const bigintMatrix: Matrix = math.bigint(math.matrix([1, 2]));
