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

type QuantileScalar<T extends MathScalarType> = T extends number
  ? number
  : T extends BigNumber
    ? BigNumber
    : T extends UnitInstance
      ? UnitInstance
      : MathScalarType;

type QuantileResult<P extends number, T> = number extends P
  ? T | T[] | undefined
  : P extends 0 | 1
    ? T
    : `${P}` extends `${bigint}`
      ? T[]
      : T;

/** Numeric probabilities select one quantile; integer counts above one select an array. */
export type CompatQuantile = {
  <P extends number>(
    data: MathArray<number>,
    probabilityOrCount: P,
    sorted?: boolean
  ): QuantileResult<P, number>;
  <T extends MathScalarType, P extends number>(
    data: MathCollection<T>,
    probabilityOrCount: P,
    sorted?: boolean
  ): QuantileResult<P, QuantileScalar<T>>;
  (
    data: MathCollection,
    probabilityOrCount: BigNumber,
    sorted?: boolean
  ): BigNumber | BigNumber[] | undefined;
} & typeof import('@danielsimonjr/mathts-functions').quantileSeq;

/** The modes of a scalar sample are always returned as an array, including ties. */
export type CompatMode = {
  <T extends MathScalarType>(values: MathArray<T>): T[];
  <T extends MathScalarType>(first: T, ...rest: T[]): T[];
  (values: MathCollection): MathScalarType[];
  (first: MathScalarType, ...rest: MathScalarType[]): MathScalarType[];
} & typeof mode;
