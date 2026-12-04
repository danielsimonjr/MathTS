import type { UnitInstance } from '@danielsimonjr/mathts-core';
import type { median, mode } from '@danielsimonjr/mathts-functions';
import type { BigNumber } from './bignumber.js';
import type { MathArray, MathCollection, MathScalarType } from './collection-types.js';

type MeanScalar<T extends MathScalarType> = T extends number | bigint
  ? number
  : T extends BigNumber
    ? BigNumber
    : T extends UnitInstance
      ? UnitInstance
      : MathScalarType;

/** Mean preserves decimal and unit values and reduces the rank along a selected axis. */
export type CompatMean = {
  <T extends MathScalarType>(first: T, ...rest: T[]): MeanScalar<T>;
  <T extends MathScalarType>(values: MathArray<T>): MeanScalar<T>;
  <T extends MathScalarType>(values: readonly T[], axis: number | BigNumber): MeanScalar<T>;
  <T extends MathScalarType>(
    values: readonly (readonly T[])[],
    axis: number | BigNumber
  ): MeanScalar<T>[];
  <T extends MathScalarType>(
    values: MathArray<T>,
    axis: number | BigNumber
  ): MeanScalar<T> | MathArray<MeanScalar<T>>;
  (values: MathCollection, axis: number | BigNumber): MathScalarType | MathCollection;
} & typeof import('@danielsimonjr/mathts-functions').mean;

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
