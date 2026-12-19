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
  ElementwiseOperation,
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
      // Build each signature once. A missing operation resolves to the typed function itself.
      function bindOperation(make: (op: ElementwiseOperation) => MatrixSignatures[string]) {
        return elop ? make(elop) : typed.referToSelf(make);
      }

      // First the dense ones
      const matrixSignatures: MatrixSignatures = {
        'DenseMatrix, DenseMatrix': bindOperation(
          (op) => (x: DenseOperand, y: DenseOperand) => matAlgo13xDD(...broadcast(x, y), op)
        ),
        'Array, Array': bindOperation(
          (op) => (x: unknown[], y: unknown[]) =>
            matAlgo13xDD(...broadcast(...wrapArrayPair(x, y)), op).valueOf()
        ),
        'Array, DenseMatrix': bindOperation(
          (op) => (x: unknown[], y: DenseOperand) => matAlgo13xDD(...broadcast(matrix(x), y), op)
        ),
        'DenseMatrix, Array': bindOperation(
          (op) => (x: DenseOperand, y: unknown[]) => matAlgo13xDD(...broadcast(x, matrix(y)), op)
        ),
      };
      // Now incorporate sparse matrices
      if (options.SS) {
        matrixSignatures['SparseMatrix, SparseMatrix'] = bindOperation(
          (op) => (x: Matrix, y: Matrix) => options.SS!(...broadcast(x, y), op, false)
        );
      }
      if (options.DS) {
        matrixSignatures['DenseMatrix, SparseMatrix'] = bindOperation(
          (op) => (x: Matrix, y: Matrix) => options.DS!(...broadcast(x, y), op, false)
        );
        matrixSignatures['Array, SparseMatrix'] = bindOperation(
          (op) => (x: unknown[], y: Matrix) => options.DS!(...broadcast(matrix(x), y), op, false)
        );
      }
      if (SD) {
        matrixSignatures['SparseMatrix, DenseMatrix'] = bindOperation(
          (op) => (x: Matrix, y: Matrix) => SD(...broadcast(y, x), op, true)
        );
        matrixSignatures['SparseMatrix, Array'] = bindOperation(
          (op) => (x: Matrix, y: unknown[]) => SD(...broadcast(matrix(y), x), op, true)
        );
      }
      // Now add the scalars
      const scalar = options.scalar || 'any';
      const Ds = options.Ds || options.Ss;
      if (Ds) {
        matrixSignatures['DenseMatrix,' + scalar] = bindOperation(
          (op) => (x: DenseScalarArg, y: unknown) => matAlgo14xDs(x, y, op, false)
        );
        matrixSignatures[scalar + ', DenseMatrix'] = bindOperation(
          (op) => (x: unknown, y: DenseScalarArg) => matAlgo14xDs(y, x, op, true)
        );
        matrixSignatures['Array,' + scalar] = bindOperation(
          (op) => (x: unknown[], y: unknown) => matAlgo15xAs(x, y, op, false)
        );
        matrixSignatures[scalar + ', Array'] = bindOperation(
          (op) => (x: unknown, y: unknown[]) => matAlgo15xAs(y, x, op, true)
        );
      }
      const sS = options.sS !== undefined ? options.sS : options.Ss;
      if (options.Ss) {
        matrixSignatures['SparseMatrix,' + scalar] = bindOperation(
          (op) => (x: Matrix, y: unknown) => options.Ss!(x, y, op, false)
        );
      }
      if (sS) {
        matrixSignatures[scalar + ', SparseMatrix'] = bindOperation(
          (op) => (x: unknown, y: Matrix) => sS(y, x, op, true)
        );
      }
      // Also pull in the scalar signatures if the operator is a typed function
      if (elop && elop.signatures) {
        extend(matrixSignatures, elop.signatures);
      }
      return matrixSignatures;
    };
  }
);
