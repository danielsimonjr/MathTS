import { factory } from '../runtime/factory.js';
import { extend } from '../../collections/object.js';
import { createMatAlgo13xDD } from './mat-algo13x-dd.js';
import { createMatAlgo14xDs } from './mat-algo14x-ds.js';
import { createMatAlgo15xAs } from './mat-algo15x-as.js';
import { broadcast } from './broadcast.js';
import type {
  TypedFunction,
  MatrixAlgorithmSuiteOptions,
  MatrixSignatures,
  MatrixInterface,
  DenseMatrixData,
  DenseMatrixConstructorData,
} from '../matrix-model/matrix-types.js';

/**
 * Interface for matrix used in algorithm suite.
 */
interface Matrix extends MatrixInterface {
  _data?: DenseMatrixData;
  _size?: number[];
  _datatype?: string;
}

/**
 * Matrix constructor function type.
 */
type MatrixConstructor = (data: DenseMatrixData) => DenseOperand;

interface DenseOperand extends Matrix {
  _data: DenseMatrixData;
  _size: number[];
  create(data: DenseMatrixData | object, datatype?: string): DenseOperand;
  createDenseMatrix(data: DenseMatrixConstructorData): DenseOperand;
}

const name = 'matrixAlgorithmSuite';
const dependencies = ['typed', 'matrix'];

/**
 * Dependencies for matrixAlgorithmSuite factory.
 */
interface MatrixAlgorithmSuiteDependencies {
  typed: TypedFunction;
  matrix: MatrixConstructor;
}

export const createMatrixAlgorithmSuite = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, matrix }: MatrixAlgorithmSuiteDependencies) => {
    const matAlgo13xDD = createMatAlgo13xDD({ typed });
    const matAlgo14xDs = createMatAlgo14xDs({ typed });
    const matAlgo15xAs = createMatAlgo15xAs({});

    type DenseScalarArg = Parameters<typeof matAlgo14xDs>[0];

    /**
     * Infer `number` from the raw array, not the wrapped `_data`/`_size`.
     * `matrix()` may store a 1-D vector as a flat `_data` with a 2-D `_size`
     * (or the reverse); walking the wrapper then skips the found-callback path
     * and the P7-12 A/B cases stay on generic dispatch.
     *
     * Ragged or mixed-depth arrays stay generic: a raw number impl would see
     * `undefined` for a missing cell (`dotMultiply([[1, 2], [3]], 4)`).
     */
    function rectangularAllNumbers(value: unknown): boolean {
      if (!Array.isArray(value)) return typeof value === 'number';
      if (value.length === 0) return true;
      const first = value[0];
      if (typeof first === 'number') {
        for (let i = 0; i < value.length; i++) {
          if (typeof value[i] !== 'number') return false;
        }
        return true;
      }
      if (!Array.isArray(first)) return false;
      const width = first.length;
      for (let i = 0; i < value.length; i++) {
        const row = value[i];
        if (!Array.isArray(row) || row.length !== width) return false;
        if (!rectangularAllNumbers(row)) return false;
      }
      return true;
    }

    /** Infer `number` only for plain-array operands so `.valueOf()` results stay datatype-free. */
    function wrapArrayPair(x: unknown[], y: unknown[]): [DenseOperand, DenseOperand] {
      const infer = rectangularAllNumbers(x) && rectangularAllNumbers(y);
      const xm = matrix(x);
      const ym = matrix(y);
      if (infer) {
        xm._datatype = 'number';
        ym._datatype = 'number';
      }
      return [xm, ym];
    }

    /**
     * Return a signatures object with the usual boilerplate of
     * matrix algorithms, based on a plain options object with the
     * following properties:
     *   elop: function -- the elementwise operation to use, defaults to self
     *   SS: function -- the algorithm to apply for two sparse matrices
     *   DS: function -- the algorithm to apply for a dense and a sparse matrix
     *   SD: function -- algo for a sparse and a dense; defaults to SD flipped
     *   Ss: function -- the algorithm to apply for a sparse matrix and scalar
     *   sS: function -- algo for scalar and sparse; defaults to Ss flipped
     *   scalar: string -- typed-function type for scalars, defaults to 'any'
     *
     * If Ss is not specified, no matrix-scalar signatures are generated.
     *
     * @param {object} options
     * @return {Object<string, function>} signatures
     */
    return function matrixAlgorithmSuite(options: MatrixAlgorithmSuiteOptions): MatrixSignatures {
      const elop = options.elop;
      const SD = options.SD || options.DS;
      let matrixSignatures: MatrixSignatures;

      if (elop) {
        // First the dense ones
        matrixSignatures = {
          'DenseMatrix, DenseMatrix': (x: DenseOperand, y: DenseOperand) =>
            matAlgo13xDD(...broadcast(x, y), elop),
          'Array, Array': (x: unknown[], y: unknown[]) =>
            matAlgo13xDD(...broadcast(...wrapArrayPair(x, y)), elop).valueOf(),
          'Array, DenseMatrix': (x: unknown[], y: DenseOperand) =>
            matAlgo13xDD(...broadcast(matrix(x), y), elop),
          'DenseMatrix, Array': (x: DenseOperand, y: unknown[]) =>
            matAlgo13xDD(...broadcast(x, matrix(y)), elop),
        };
        // Now incorporate sparse matrices
        if (options.SS) {
          matrixSignatures['SparseMatrix, SparseMatrix'] = (x: Matrix, y: Matrix) =>
            options.SS!(...broadcast(x, y), elop, false);
        }
        if (options.DS) {
          matrixSignatures['DenseMatrix, SparseMatrix'] = (x: Matrix, y: Matrix) =>
            options.DS!(...broadcast(x, y), elop, false);
          matrixSignatures['Array, SparseMatrix'] = (x: unknown[], y: Matrix) =>
            options.DS!(...broadcast(matrix(x), y), elop, false);
        }
        if (SD) {
          matrixSignatures['SparseMatrix, DenseMatrix'] = (x: Matrix, y: Matrix) =>
            SD(...broadcast(y, x), elop, true);
          matrixSignatures['SparseMatrix, Array'] = (x: Matrix, y: unknown[]) =>
            SD(...broadcast(matrix(y), x), elop, true);
        }
      } else {
        // No elop, use this
        // First the dense ones
        matrixSignatures = {
          'DenseMatrix, DenseMatrix': typed.referToSelf(
            (self: (...args: unknown[]) => unknown) => (x: DenseOperand, y: DenseOperand) => {
              return matAlgo13xDD(...broadcast(x, y), self);
            }
          ),
          'Array, Array': typed.referToSelf(
            (self: (...args: unknown[]) => unknown) => (x: unknown[], y: unknown[]) => {
              return matAlgo13xDD(...broadcast(...wrapArrayPair(x, y)), self).valueOf();
            }
          ),
          'Array, DenseMatrix': typed.referToSelf(
            (self: (...args: unknown[]) => unknown) => (x: unknown[], y: DenseOperand) => {
              return matAlgo13xDD(...broadcast(matrix(x), y), self);
            }
          ),
          'DenseMatrix, Array': typed.referToSelf(
            (self: (...args: unknown[]) => unknown) => (x: DenseOperand, y: unknown[]) => {
              return matAlgo13xDD(...broadcast(x, matrix(y)), self);
            }
          ),
        };
        // Now incorporate sparse matrices
        if (options.SS) {
          matrixSignatures['SparseMatrix, SparseMatrix'] = typed.referToSelf(
            (self: (...args: unknown[]) => unknown) => (x: Matrix, y: Matrix) => {
              return options.SS!(...broadcast(x, y), self, false);
            }
          );
        }
        if (options.DS) {
          matrixSignatures['DenseMatrix, SparseMatrix'] = typed.referToSelf(
            (self: (...args: unknown[]) => unknown) => (x: Matrix, y: Matrix) => {
              return options.DS!(...broadcast(x, y), self, false);
            }
          );
          matrixSignatures['Array, SparseMatrix'] = typed.referToSelf(
            (self: (...args: unknown[]) => unknown) => (x: unknown[], y: Matrix) => {
              return options.DS!(...broadcast(matrix(x), y), self, false);
            }
          );
        }
        if (SD) {
          matrixSignatures['SparseMatrix, DenseMatrix'] = typed.referToSelf(
            (self: (...args: unknown[]) => unknown) => (x: Matrix, y: Matrix) => {
              return SD(...broadcast(y, x), self, true);
            }
          );
          matrixSignatures['SparseMatrix, Array'] = typed.referToSelf(
            (self: (...args: unknown[]) => unknown) => (x: Matrix, y: unknown[]) => {
              return SD(...broadcast(matrix(y), x), self, true);
            }
          );
        }
      }

      // Now add the scalars
      const scalar = options.scalar || 'any';
      const Ds = options.Ds || options.Ss;
      if (Ds) {
        if (elop) {
          matrixSignatures['DenseMatrix,' + scalar] = (x: unknown, y: unknown) =>
            matAlgo14xDs(x as DenseScalarArg, y, elop, false);
          matrixSignatures[scalar + ', DenseMatrix'] = (x: unknown, y: unknown) =>
            matAlgo14xDs(y as DenseScalarArg, x, elop, true);
          matrixSignatures['Array,' + scalar] = (x: unknown[], y: unknown) =>
            matAlgo15xAs(x, y, elop, false);
          matrixSignatures[scalar + ', Array'] = (x: unknown, y: unknown[]) =>
            matAlgo15xAs(y, x, elop, true);
        } else {
          matrixSignatures['DenseMatrix,' + scalar] = typed.referToSelf(
            (self: (...args: unknown[]) => unknown) => (x: unknown, y: unknown) => {
              return matAlgo14xDs(x as DenseScalarArg, y, self, false);
            }
          );
          matrixSignatures[scalar + ', DenseMatrix'] = typed.referToSelf(
            (self: (...args: unknown[]) => unknown) => (x: unknown, y: unknown) => {
              return matAlgo14xDs(y as DenseScalarArg, x, self, true);
            }
          );
          matrixSignatures['Array,' + scalar] = typed.referToSelf(
            (self: (...args: unknown[]) => unknown) => (x: unknown[], y: unknown) => {
              return matAlgo15xAs(x, y, self, false);
            }
          );
          matrixSignatures[scalar + ', Array'] = typed.referToSelf(
            (self: (...args: unknown[]) => unknown) => (x: unknown, y: unknown[]) => {
              return matAlgo15xAs(y, x, self, true);
            }
          );
        }
      }
      const sS = options.sS !== undefined ? options.sS : options.Ss;
      if (elop) {
        if (options.Ss) {
          matrixSignatures['SparseMatrix,' + scalar] = (x: Matrix, y: unknown) =>
            options.Ss!(x, y, elop, false);
        }
        if (sS) {
          matrixSignatures[scalar + ', SparseMatrix'] = (x: unknown, y: Matrix) =>
            sS(y, x, elop, true);
        }
      } else {
        if (options.Ss) {
          matrixSignatures['SparseMatrix,' + scalar] = typed.referToSelf(
            (self: (...args: unknown[]) => unknown) => (x: Matrix, y: unknown) => {
              return options.Ss!(x, y, self, false);
            }
          );
        }
        if (sS) {
          matrixSignatures[scalar + ', SparseMatrix'] = typed.referToSelf(
            (self: (...args: unknown[]) => unknown) => (x: unknown, y: Matrix) => {
              return sS(y, x, self, true);
            }
          );
        }
      }
      // Also pull in the scalar signatures if the operator is a typed function
      if (elop && elop.signatures) {
        extend(matrixSignatures, elop.signatures);
      }
      return matrixSignatures;
    };
  }
);
