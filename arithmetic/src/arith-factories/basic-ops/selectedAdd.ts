import { factory } from '@danielsimonjr/mathts-core/internal';
import {
  type TypedFunction,
  type AlgorithmFunction,
  createMatAlgo01xDSid,
  createMatAlgo04xSidSid,
  createMatAlgo10xSids,
  createMatrixAlgorithmSuite,
} from '@danielsimonjr/mathts-core/factory-substrate';

interface SelectedAddDependencies {
  typed: TypedFunction;
  matrix: TypedFunction;
  addScalar: TypedFunction;
  DenseMatrix: unknown;
}

/** Build MathJS-compatible addition using the selected scalar and matrix operations. */
export const createSelectedAdd = /* #__PURE__ */ factory(
  'add',
  ['typed', 'matrix', 'addScalar', 'DenseMatrix'],
  ({ typed, matrix, addScalar, DenseMatrix }: SelectedAddDependencies) => {
    const matrixSuite = createMatrixAlgorithmSuite({ typed, matrix });
    return typed(
      'add',
      {
        'any, any': addScalar,
        'any, any, ...any': typed.referToSelf(
          (self: TypedFunction) => (first: unknown, second: unknown, rest: unknown[]) => {
            let sum = self(first, second);
            for (const value of rest) sum = self(sum, value);
            return sum;
          }
        ),
      },
      matrixSuite({
        elop: addScalar,
        DS: createMatAlgo01xDSid({ typed }) as unknown as AlgorithmFunction,
        SS: createMatAlgo04xSidSid({ typed }) as unknown as AlgorithmFunction,
        Ss: createMatAlgo10xSids({ typed, DenseMatrix }) as unknown as AlgorithmFunction,
      })
    );
  }
);
