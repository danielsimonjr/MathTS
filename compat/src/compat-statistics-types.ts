import type { UnitInstance } from '@danielsimonjr/mathts-core';
import type { median, mode } from '@danielsimonjr/mathts-functions';
import type { BigNumber } from './bignumber.js';
import type { MathArray, MathCollection, MathScalarType } from './collection-types.js';

/** Unit medians preserve the quantity type; a mixed numeric sample can select either scalar type. */
export type CompatMedian = {
  (first: UnitInstance, ...rest: UnitInstance[]): UnitInstance;
  (values: MathArray<UnitInstance>): UnitInstance;
} & typeof median &
  ((first: number | BigNumber, ...rest: (number | BigNumber)[]) => number | BigNumber);

/** The modes of a scalar sample are always returned as an array, including ties. */
export type CompatMode = {
  <T extends MathScalarType>(values: MathArray<T>): T[];
  <T extends MathScalarType>(first: T, ...rest: T[]): T[];
  (values: MathCollection): MathScalarType[];
  (first: MathScalarType, ...rest: MathScalarType[]): MathScalarType[];
} & typeof mode;
