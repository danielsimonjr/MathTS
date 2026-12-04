import type { BigNumber } from '@danielsimonjr/mathts-core';
import type { concat } from '@danielsimonjr/mathts-functions';
import type {
  CollectionMatrix,
  MathArray,
  MathCollection,
  MathNumericType,
} from './collection-types.js';

type WithDimension<T extends unknown[]> = T | [...T, number | BigNumber];
type Operands<T> = WithDimension<[T, ...T[]]>;
type MatrixOperands<T extends MathCollection[]> = {
  [I in keyof T]: T[I] extends CollectionMatrix ? true : false;
};

/** Array concatenation preserves rank; any matrix operand selects matrix storage. */
export type CompatConcat = {
  <T extends MathNumericType>(...values: Operands<T[]>): T[];
  <T extends MathNumericType>(...values: Operands<T[][]>): T[][];
  <T extends MathNumericType>(...values: Operands<MathArray<T>>): MathArray<T>;
  <T extends [MathCollection, ...MathCollection[]]>(
    ...values: WithDimension<T>
  ): true extends MatrixOperands<T>[number] ? CollectionMatrix : MathCollection;
  (...values: Operands<MathCollection>): MathCollection;
} & typeof concat;
