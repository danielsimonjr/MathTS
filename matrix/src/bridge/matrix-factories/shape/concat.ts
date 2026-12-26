import {
  isNumber,
  clone,
  validateDimension,
  arraySize,
  matrixSize,
  concat as _concat,
  DimensionError,
  factory,
} from '@danielsimonjr/mathts-core/internal';
import {
  factoryIsMatrix as isMatrix,
  factoryIsBigNumber as isBigNumber,
  type TypedFunction,
} from '@danielsimonjr/mathts-core/factory-substrate';
import { assertAllocSize } from '../../allocation.js';
import type { BridgeMatrix as Matrix } from '../../bridge-matrix.js';

/** Shape used only for the allocation precheck. Unknown shapes fall through to the existing errors. */
function concatOperandShape(arg: unknown): number[] | undefined {
  if (isMatrix(arg)) return matrixSize(arg);
  if (Array.isArray(arg)) return arraySize(arg);
  return undefined;
}

/**
 * Result shape of a concatenation, or `undefined` when the operands are not a
 * compatible set. Incompatible shapes keep the existing DimensionError path.
 */
function concatResultShape(shapes: number[][], dim: number): number[] | undefined {
  const rank = shapes[0]?.length;
  if (rank === undefined || dim < 0 || dim >= rank) return undefined;
  const out = shapes[0]!.slice();
  for (let i = 1; i < shapes.length; i++) {
    const shape = shapes[i]!;
    if (shape.length !== rank) return undefined;
    for (let k = 0; k < rank; k++) {
      if (k === dim) out[k] = (out[k] ?? 0) + (shape[k] ?? 0);
      else if (shape[k] !== out[k]) return undefined;
    }
  }
  return out;
}

interface ConcatDependencies {
  typed: TypedFunction;
  matrix: (data: unknown) => Matrix;
  isInteger: (x: unknown) => boolean;
}

const name = 'concat';
const dependencies = ['typed', 'matrix', 'isInteger'];

export const createConcat = /* #__PURE__ */ createConcatFactory(false);
export const createConcatForCompat = /* #__PURE__ */ createConcatFactory(true);

function createConcatFactory(validateAfterOperands: boolean) {
  return factory(name, dependencies, ({ typed, matrix, isInteger }: ConcatDependencies) => {
    /**
     * Concatenate two or more matrices.
     *
     * Syntax:
     *
     *     math.concat(A, B, C, ...)
     *     math.concat(A, B, C, ..., dim)
     *
     * Where:
     *
     * - `dim: number` is a zero-based dimension over which to concatenate the matrices.
     *   By default the last dimension of the matrices.
     *
     * Examples:
     *
     *    const A = [[1, 2], [5, 6]]
     *    const B = [[3, 4], [7, 8]]
     *
     *    math.concat(A, B)                  // returns [[1, 2, 3, 4], [5, 6, 7, 8]]
     *    math.concat(A, B, 0)               // returns [[1, 2], [5, 6], [3, 4], [7, 8]]
     *    math.concat('hello', ' ', 'world') // returns 'hello world'
     *
     * See also:
     *
     *    size, squeeze, subset, transpose
     *
     * @param {... Array | Matrix} args     Two or more matrices
     * @return {Array | Matrix} Concatenated matrix
     */
    return typed(name, {
      '...Array | Matrix | number | BigNumber': function (args: unknown[]): unknown {
        const len = args.length;
        if (len === 0) {
          throw new SyntaxError('At least one matrix expected');
        }

        const lastArg = args[len - 1];
        const hasDim = isNumber(lastArg) || isBigNumber(lastArg);
        const dimIndex = hasDim ? len - 1 : len;

        let dim = -1; // zero-based dimension
        if (hasDim) {
          dim = validateAfterOperands
            ? Number(lastArg)
            : (lastArg as { valueOf(): number }).valueOf();
          if (!validateAfterOperands && !isInteger(dim)) {
            throw new TypeError('Integer number expected for dimension');
          }
        }

        let asMatrix = false;
        let prevDim = -1;
        const matrices: unknown[][] = []; // contains multi dimensional arrays

        // Reject an oversized result before cloning the operands into nested arrays.
        const previewShapes: number[][] = [];
        let previewKnown = dimIndex > 0;
        for (let i = 0; i < dimIndex && previewKnown; i++) {
          const shape = concatOperandShape(args[i]);
          if (!shape) previewKnown = false;
          else previewShapes.push(shape);
        }
        if (previewKnown) {
          const previewDim = hasDim ? dim : (previewShapes[0]?.length ?? 1) - 1;
          if (Number.isInteger(previewDim)) {
            const resultShape = concatResultShape(previewShapes, previewDim);
            if (resultShape) assertAllocSize('concat', resultShape);
          }
        }

        for (let i = 0; i < dimIndex; i++) {
          const arg = args[i];

          if (isNumber(arg) || isBigNumber(arg)) {
            throw new Error('Dimension must be specified as last argument');
          }

          // test whether we need to return a Matrix (if not we return an Array)
          if (isMatrix(arg)) {
            asMatrix = true;
          }

          // this is a matrix or array
          const m = (clone(arg) as { valueOf(): unknown }).valueOf() as unknown[];
          const size = arraySize(m);
          matrices.push(m);

          const currentDim = size.length - 1;

          // verify whether each of the matrices has the same number of dimensions
          if (i === 0) {
            prevDim = currentDim;
          } else if (currentDim !== prevDim) {
            throw new DimensionError(prevDim + 1, currentDim + 1);
          }
        }

        if (validateAfterOperands && hasDim) {
          if (!isInteger(dim)) {
            throw new TypeError('Integer number expected for dimension');
          }
          if (dim < 0) validateDimension(dim, prevDim + 1);
        }

        if (matrices.length === 0) {
          throw new SyntaxError('At least one matrix expected');
        }

        if (hasDim) {
          validateDimension(dim, prevDim + 1);
        } else {
          dim = prevDim;
        }

        let res = matrices.shift();
        while (matrices.length) {
          res = _concat(res, matrices.shift(), dim);
        }

        return asMatrix ? matrix(res) : res;
      },

      '...string': function (args: string[]): string {
        return args.join('');
      },
    });
  });
}
