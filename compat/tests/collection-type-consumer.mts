import {
  all,
  bignumber,
  create,
  matrix as makeMatrix,
  type BigNumber,
  type MathArray,
  type MathCollection,
  type Matrix,
  type MatrixStorageFormat,
} from '@danielsimonjr/mathts-compat';

const matrixStorage: MatrixStorageFormat = 'dense';
const matrixNumbers: MathArray<number> = [
  [6, 8],
  [2, 3],
];
const numericMatrix: Matrix<number> = makeMatrix(matrixNumbers, matrixStorage);
export const numericCollection: MathCollection<number> = numericMatrix;
export const numericValues: MathArray<number> = numericMatrix.clone().toArray();
const decimalMatrix = create(all).matrix([bignumber(7), bignumber(8)]);
export const decimalCollection: MathCollection<BigNumber> = decimalMatrix;
export const decimalValues: MathArray<BigNumber> = decimalMatrix.valueOf();

// @ts-expect-error A numeric matrix is not a collection of strings.
export const wrongCollection: MathCollection<string> = numericMatrix;
// @ts-expect-error A BigNumber matrix does not return a number array.
export const wrongValues: MathArray<number> = decimalMatrix.toArray();
