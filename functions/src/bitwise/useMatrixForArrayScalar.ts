import { factory } from '@danielsimonjr/mathts-core/internal';
import {
  type TypedFunction,
  type BigNumberInstance as BigNumber,
} from '@danielsimonjr/mathts-core/factory-substrate';

// Type definitions for useMatrixForArrayScalar
interface Matrix {
  valueOf(): unknown[][];
}

interface MatrixConstructor {
  (data: unknown[]): Matrix;
}

interface UseMatrixDependencies {
  typed: TypedFunction;
  matrix: MatrixConstructor;
}

export const createUseMatrixForArrayScalar = /* #__PURE__ */ factory(
  'useMatrixForArrayScalar',
  ['typed', 'matrix'],
  ({ typed, matrix }: UseMatrixDependencies) => {
    const referTo = typed.referTo;

    return {
      'Array, number': referTo(
        'DenseMatrix, number',
        (selfDn) =>
          (x: unknown[], y: number): unknown[] =>
            (selfDn(matrix(x), y) as Matrix).valueOf() as unknown[]
      ),

      'Array, BigNumber': referTo(
        'DenseMatrix, BigNumber',
        (selfDB) =>
          (x: unknown[], y: BigNumber): unknown[] =>
            (selfDB(matrix(x), y) as Matrix).valueOf() as unknown[]
      ),

      'number, Array': referTo(
        'number, DenseMatrix',
        (selfnD) =>
          (x: number, y: unknown[]): unknown[] =>
            (selfnD(x, matrix(y)) as Matrix).valueOf() as unknown[]
      ),

      'BigNumber, Array': referTo(
        'BigNumber, DenseMatrix',
        (selfBD) =>
          (x: BigNumber, y: unknown[]): unknown[] =>
            (selfBD(x, matrix(y)) as Matrix).valueOf() as unknown[]
      ),
    };
  }
);
