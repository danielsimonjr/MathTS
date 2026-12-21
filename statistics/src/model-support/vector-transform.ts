import type { OutputMatrix } from '@danielsimonjr/mathts-geometry/internal';

export {
  type OutputMatrix,
  matrixVector,
  vectorResult,
  matrixResult,
  signalVectorFunction,
  unaryVectorTransform,
  optionalVectorTransform,
  binaryVectorTransform,
} from '@danielsimonjr/mathts-geometry/internal';

/** Runtime signatures that share an implementation with separate matrix and array overloads. */
export type VectorSignatures<Result = number[]> = Record<
  string,
  (...args: never[]) => Result | OutputMatrix
>;
