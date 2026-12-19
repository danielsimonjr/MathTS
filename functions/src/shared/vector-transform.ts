import type { OutputMatrix } from '@danielsimonjr/mathts-matrix/internal';

export {
  matrixVector,
  vectorResult,
  matrixResult,
  signalVectorFunction,
  unaryVectorTransform,
  optionalVectorTransform,
  binaryVectorTransform,
  type OutputMatrix,
} from '@danielsimonjr/mathts-matrix/internal';

/** Runtime signatures that share an implementation with separate matrix and array overloads. */
export type VectorSignatures<Result = number[]> = Record<
  string,
  (...args: never[]) => Result | OutputMatrix
>;
