import type { UnitInstance } from '@danielsimonjr/mathts-core';
import type { std, variance } from '@danielsimonjr/mathts-functions';
import type { BigNumber } from './bignumber.js';
import type { MathArray, MathCollection, MathScalarType } from './collection-types.js';

type DispersionNormalization = 'unbiased' | 'uncorrected' | 'biased';
type DispersionAxis = number | BigNumber;
type DispersionScalar<T extends MathScalarType> = T extends number | bigint
  ? number
  : T extends BigNumber
    ? BigNumber
    : T extends UnitInstance
      ? UnitInstance
      : MathScalarType;

type DispersionCalls = {
  <T extends MathScalarType>(first: T, ...rest: T[]): DispersionScalar<T>;
  <T extends MathScalarType>(
    values: MathArray<T>,
    normalization?: DispersionNormalization
  ): DispersionScalar<T>;
  <T extends MathScalarType>(
    values: readonly T[],
    axis: DispersionAxis,
    normalization?: DispersionNormalization
  ): DispersionScalar<T>;
  <T extends MathScalarType>(
    values: readonly (readonly T[])[],
    axis: DispersionAxis,
    normalization?: DispersionNormalization
  ): DispersionScalar<T>[];
  <T extends MathScalarType>(
    values: MathArray<T>,
    axis: DispersionAxis,
    normalization?: DispersionNormalization
  ): DispersionScalar<T> | MathArray<DispersionScalar<T>>;
  (
    values: MathCollection,
    axis: DispersionAxis,
    normalization?: DispersionNormalization
  ): MathScalarType | MathCollection;
};

/** Standard deviation preserves the numeric category and reduces one axis when requested. */
export type CompatStd = DispersionCalls & typeof std;

/** Variance preserves the numeric category and reduces one axis when requested. */
export type CompatVariance = DispersionCalls & typeof variance;
