import { factory, extend } from '@danielsimonjr/mathts-core/internal';
import {
  createMatAlgo12xSfs,
  createMatAlgo14xDs,
} from '@danielsimonjr/mathts-core/factory-substrate';

// Type definitions
interface TypedFunction<T = unknown> {
  // `typed(name, signatures, ...)` creates a typed function; without this overload
  // the factory's result was typed as a value and the public export was uncallable.
  (
    name: string,
    signatures: Record<string, (...args: never[]) => unknown>,
    ...moreSignatures: Record<string, (...args: never[]) => unknown>[]
  ): (...args: unknown[]) => T;
  (...args: unknown[]): T;
  // A typed function always exposes its signature map.
  signatures: Record<string, (...args: unknown[]) => unknown>;
}

type DenseMatrix = Parameters<ReturnType<typeof createMatAlgo14xDs>>[0];
type SparseMatrix = Parameters<ReturnType<typeof createMatAlgo12xSfs>>[0];
type Matrix = DenseMatrix | SparseMatrix | ReturnType<ReturnType<typeof createMatAlgo12xSfs>>;

interface MatrixConstructor {
  (data: unknown[]): DenseMatrix;
  (data: unknown[] | unknown[][], storage?: 'dense' | 'sparse'): Matrix;
}

interface NodeOperations {
  createBinaryNode: (op: string, fn: string, left: unknown, right: unknown) => unknown;
  hasNodeArg: (...args: unknown[]) => boolean;
}

interface Dependencies {
  typed: TypedFunction;
  matrix: MatrixConstructor;
  multiply: TypedFunction;

  divideScalar: TypedFunction;

  inv: TypedFunction;
  DenseMatrix: unknown; // class dependency
}

const name = 'divide';
const dependencies = ['typed', 'matrix', 'multiply', 'divideScalar', 'inv', 'DenseMatrix'];

function createDivision(
  { typed, matrix, multiply, divideScalar, DenseMatrix }: Dependencies,
  inverse: TypedFunction,
  nodeOperations?: NodeOperations
) {
  const matAlgo12xSfs = createMatAlgo12xSfs({
    typed,
    DenseMatrix,
  });
  const matAlgo14xDs = createMatAlgo14xDs({ typed });

  /**
   * Divide two values, `x / y`.
   * To divide matrices, `x` is multiplied with the pseudoinverse of `y`: `x * pinv(y)`.
   *
   * Syntax:
   *
   *    math.divide(x, y)
   *
   * Examples:
   *
   *    math.divide(2, 3)            // returns number 0.6666666666666666
   *
   *    const a = math.complex(5, 14)
   *    const b = math.complex(4, 1)
   *    math.divide(a, b)            // returns Complex 2 + 3i
   *
   *    const c = [[7, -6], [13, -4]]
   *    const d = [[1, 2], [4, 3]]
   *    math.divide(c, d)            // returns Array [[-9, 4], [-11, 6]]
   *
   *    const e = math.unit('18 km')
   *    math.divide(e, 4.5)          // returns Unit 4 km
   *
   * See also:
   *
   *    multiply
   *
   * @param  {number | BigNumber | bigint | Fraction | Complex | Unit | Array | Matrix} x   Numerator
   * @param  {number | BigNumber | bigint | Fraction | Complex | Array | Matrix} y          Denominator
   * @return {number | BigNumber | bigint | Fraction | Complex | Unit | Array | Matrix}                      Quotient, `x / y`
   */
  return typed(
    'divide',
    extend(
      {
        ...(nodeOperations && {
          'Node, Node': (x: unknown, y: unknown) =>
            nodeOperations.createBinaryNode('/', 'divide', x, y),

          'number, Node': (x: number, y: unknown) =>
            nodeOperations.createBinaryNode('/', 'divide', x, y),
          'Node, number': (x: unknown, y: number) =>
            nodeOperations.createBinaryNode('/', 'divide', x, y),

          'BigNumber, Node': (x: unknown, y: unknown) =>
            nodeOperations.createBinaryNode('/', 'divide', x, y),
          'Node, BigNumber': (x: unknown, y: unknown) =>
            nodeOperations.createBinaryNode('/', 'divide', x, y),

          'Complex, Node': (x: unknown, y: unknown) =>
            nodeOperations.createBinaryNode('/', 'divide', x, y),
          'Node, Complex': (x: unknown, y: unknown) =>
            nodeOperations.createBinaryNode('/', 'divide', x, y),

          'Fraction, Node': (x: unknown, y: unknown) =>
            nodeOperations.createBinaryNode('/', 'divide', x, y),
          'Node, Fraction': (x: unknown, y: unknown) =>
            nodeOperations.createBinaryNode('/', 'divide', x, y),

          'Unit, Node': (x: unknown, y: unknown) =>
            nodeOperations.createBinaryNode('/', 'divide', x, y),
          'Node, Unit': (x: unknown, y: unknown) =>
            nodeOperations.createBinaryNode('/', 'divide', x, y),

          'string, Node': (x: string, y: unknown) =>
            nodeOperations.createBinaryNode('/', 'divide', x, y),
          'Node, string': (x: unknown, y: string) =>
            nodeOperations.createBinaryNode('/', 'divide', x, y),
        }),

        'Array | Matrix, Array | Matrix': function (
          x: unknown[] | Matrix,
          y: unknown[] | Matrix
        ): unknown[] | Matrix {
          return multiply(x, inverse(y)) as unknown[] | Matrix;
        },

        'DenseMatrix, any': function (x: DenseMatrix, y: unknown): DenseMatrix {
          return matAlgo14xDs(x, y, divideScalar, false);
        },

        'SparseMatrix, any': function (x: SparseMatrix, y: unknown): Matrix {
          // the result is only sparse when 0 / y is zero, which is not the case
          // for a divisor like 0 or NaN (#1565)
          return matAlgo12xSfs(x, y, divideScalar, false);
        },

        'Array, any': function (x: unknown[], y: unknown): unknown[] {
          // use matrix implementation
          return matAlgo14xDs(matrix(x), y, divideScalar, false).valueOf() as unknown[];
        },

        'any, Array | Matrix': function (x: unknown, y: unknown[] | Matrix): unknown[] | Matrix {
          return multiply(x, inverse(y)) as unknown[] | Matrix;
        },
      },
      divideScalar.signatures
    )
  );
}

export const createDivide = /* #__PURE__ */ factory(
  name,
  [...dependencies, 'pinv', 'nodeOperations'],
  (deps: Dependencies & { pinv: TypedFunction; nodeOperations: NodeOperations }) =>
    createDivision(deps, deps.pinv, deps.nodeOperations)
);

export const createSelectedDivide = /* #__PURE__ */ factory(
  name,
  dependencies,
  (deps: Dependencies & { inv: TypedFunction }) => createDivision(deps, deps.inv)
);
