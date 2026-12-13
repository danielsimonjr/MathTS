/**
 * G07 (#1555): mathjs 15.3.0 logical/nullish parity on the compat instance only.
 *
 * Native typed logical functions have their own Fraction/Unit/collection rows. Compat
 * additionally binds the mathjs-shaped factories so `create(all)` throws on
 * `nullish({}, 2)` and matches mathjs 15.3.0 instance dispatch. The native `any, any`
 * row (keep a non-nullish left value, including a plain object) is unchanged.
 */
import * as mathFunctions from '@danielsimonjr/mathts-functions';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import {
  createAnd,
  createNot,
  createNullish,
  createOr,
  createXor,
} from '../factories/all-factories.js';
import { BigNumber } from '../bignumber/bignumber.js';
import { CompatComplexBase } from '../complex/mathjs-complex-prototype.js';
import { mathjsFractionClass } from '../fraction/mathjs-fraction-class.js';
import type { CompatMatrixCtors } from '../matrix/compat-matrix-promotion.js';
import { createTyped } from '../linear-algebra/typed.js';

/** Factory-bound logical/nullish callables used on the compat instance (mathjs 15.3.0). */
export type G07LogicalFns = {
  nullish: (...args: unknown[]) => unknown;
  not: (...args: unknown[]) => unknown;
  and: (...args: unknown[]) => unknown;
  or: (...args: unknown[]) => unknown;
  xor: (...args: unknown[]) => unknown;
};

/** Factory-built logical surface matching mathjs 15.3.0. */
export function createG07LogicalParity(
  constructors: Pick<CompatMatrixCtors, 'DenseMatrix' | 'SparseMatrix'>,
  matrix: (data: unknown, format?: string) => unknown
): G07LogicalFns {
  const typed = factory_compatBridge.createCompatTyped();
  const { DenseMatrix, SparseMatrix } = constructors;
  const binaryTyped = createTyped({
    BigNumber,
    Complex: CompatComplexBase,
    DenseMatrix,
    Fraction: mathjsFractionClass,
  });
  const not = createNot({ typed }) as G07LogicalFns['not'];
  const and = createAnd({
    typed: binaryTyped,
    matrix,
    zeros: mathFunctions.zeros,
    not,
  }) as G07LogicalFns['and'];
  const or = createOr({
    typed: binaryTyped,
    matrix,
    DenseMatrix,
  }) as G07LogicalFns['or'];
  const xor = createXor({
    typed: binaryTyped,
    matrix,
    DenseMatrix,
    SparseMatrix,
  }) as G07LogicalFns['xor'];
  const nullish = createNullish({
    typed,
    matrix,
    size: mathFunctions.size,
    flatten: mathFunctions.flatten,
    deepEqual: mathFunctions.deepEqual,
  }) as G07LogicalFns['nullish'];
  return { nullish, not, and, or, xor };
}
