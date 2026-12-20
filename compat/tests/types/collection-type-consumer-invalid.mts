// Negative type fixture (Refs #2691): each INVALID line is a call the public
// compat declarations reject. `collection-type-consumer-2691.test.ts` compiles this file
// and checks that every INVALID line is reported.
import {
  all,
  ceil,
  create,
  fix,
  floor,
  matrix as makeMatrix,
  multiply,
  rotationMatrix,
  round,
  type MathArray,
  type Matrix,
  type MatrixStorageFormat,
} from '@danielsimonjr/mathts-compat';

const matrixStorage: MatrixStorageFormat = 'dense';
const matrixNumbers: MathArray<number> = [
  [6, 8],
  [2, 3],
];
const numericMatrix: Matrix<number> = makeMatrix(matrixNumbers, matrixStorage);
const configured = create(all);
void [ceil, floor];

rotationMatrix(1, 1); // INVALID: The axis must be a collection.
configured.rotationMatrix(1, [0, 0, 1], 'other'); // INVALID: Unknown matrix storage formats are rejected.
round([3.21, 3.82], [1, 2]); // INVALID: Two arrays are unsupported.
configured.ceil(numericMatrix, [1, 2]); // INVALID: An array cannot supply precisions for a matrix.
fix([3.21, 3.82], numericMatrix); // INVALID: A matrix cannot supply precisions for an array.
configured.floor(numericMatrix, numericMatrix); // INVALID: A matrix cannot supply precisions for another matrix.
multiply(); // INVALID: Multiplication needs two operands.
configured.multiply(1); // INVALID: A single operand cannot be multiplied.
