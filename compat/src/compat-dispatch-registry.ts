import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import { BigNumber } from './bignumber.js';
import { CompatComplexBase } from './mathjs-complex-prototype.js';
import { mathjsFractionClass } from './mathjs-fraction-class.js';
import { createTyped } from './mathjs-linalg/typed.js';

/** Create an independent compatibility dispatcher with the default value classes. */
export function createDefaultCompatRegistry(
  decimalClass: typeof BigNumber = BigNumber,
  matrixClass: typeof DenseMatrix | (new (data: unknown[]) => unknown) = DenseMatrix
) {
  return createTyped({
    BigNumber: decimalClass,
    Complex: CompatComplexBase,
    DenseMatrix: matrixClass,
    Fraction: mathjsFractionClass,
  });
}
