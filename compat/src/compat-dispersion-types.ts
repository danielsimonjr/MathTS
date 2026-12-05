import type { UnitInstance } from '@danielsimonjr/mathts-core';
import type { BridgeMatrix, std, variance } from '@danielsimonjr/mathts-functions';
import type { BigNumber } from './bignumber.js';
import type {
  CollectionMatrix,
  MathArray,
  MathCollection,
  MathScalarType,
} from './collection-types.js';
import type { PositiveIntegerAxis } from './compat-statistics-types.js';
import type { Matrix } from './instance-symbols.js';

type DispersionNormalization = 'unbiased' | 'uncorrected' | 'biased';
type DispersionAxis = number | BigNumber;
type DispersionScalar<T extends MathScalarType> = T extends number | bigint
  ? number
  : T extends BigNumber
    ? BigNumber
    : T extends UnitInstance
      ? UnitInstance
      : MathScalarType;

type MatrixDispersionResult<T extends MathScalarType, Axis extends DispersionAxis> =
  | Matrix<DispersionScalar<T>>
  | ([Axis] extends [PositiveIntegerAxis<Axis>] ? never : DispersionScalar<T>);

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
  // A successful positive axis reduction needs rank >= 2 and keeps matrix storage.
  // Axis zero and runtime axes, including BigNumber values, may reduce a vector to a scalar.
  <T extends MathScalarType, Axis extends DispersionAxis = DispersionAxis>(
    values: CollectionMatrix<T>,
    axis: Axis,
    normalization?: DispersionNormalization
  ): MatrixDispersionResult<T, Axis>;
  <Axis extends DispersionAxis>(
    values: BridgeMatrix,
    axis: Axis,
    normalization?: DispersionNormalization
  ): MatrixDispersionResult<MathScalarType, Axis>;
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
