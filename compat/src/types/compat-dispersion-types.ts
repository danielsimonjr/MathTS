import type { UnitInstance } from '@danielsimonjr/mathts-core';
import type { BridgeMatrix, std, variance } from '@danielsimonjr/mathts-functions';
import type { BigNumber } from '../bignumber/bignumber.js';
import type {
  CollectionMatrix,
  MathArray,
  MathCollection,
  MathNumericType,
  MathScalarType,
} from './collection-types.js';
import type { PositiveIntegerAxis } from './compat-statistics-types.js';
import { withTypedSurface } from '../function-metadata.js';
import type { Matrix } from '../instance/instance-symbols.js';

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
  // For recursive numeric arrays, mathjs leaves both rank and numeric type open.
  (
    values: MathArray<MathNumericType>,
    axis: DispersionAxis,
    normalization?: DispersionNormalization
  ): MathNumericType | MathArray<MathNumericType>;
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

/** Wrap a typed-function `variance` implementation with the `CompatVariance` overload surface without casts. */
export function createCompatVariance(impl: typeof variance): CompatVariance {
  function fn<T extends MathScalarType>(first: T, ...rest: T[]): DispersionScalar<T>;
  function fn<T extends MathScalarType>(
    values: MathArray<T>,
    normalization?: DispersionNormalization
  ): DispersionScalar<T>;
  function fn<T extends MathScalarType>(
    values: readonly T[],
    axis: DispersionAxis,
    normalization?: DispersionNormalization
  ): DispersionScalar<T>;
  function fn<T extends MathScalarType>(
    values: readonly (readonly T[])[],
    axis: DispersionAxis,
    normalization?: DispersionNormalization
  ): DispersionScalar<T>[];
  function fn<T extends MathScalarType>(
    values: MathArray<T>,
    axis: DispersionAxis,
    normalization?: DispersionNormalization
  ): DispersionScalar<T> | MathArray<DispersionScalar<T>>;
  function fn<T extends MathScalarType, Axis extends DispersionAxis = DispersionAxis>(
    values: CollectionMatrix<T>,
    axis: Axis,
    normalization?: DispersionNormalization
  ): MatrixDispersionResult<T, Axis>;
  function fn<Axis extends DispersionAxis>(
    values: BridgeMatrix,
    axis: Axis,
    normalization?: DispersionNormalization
  ): MatrixDispersionResult<MathScalarType, Axis>;
  function fn(
    values: MathCollection,
    axis: DispersionAxis,
    normalization?: DispersionNormalization
  ): MathScalarType | MathCollection;
  function fn(...args: readonly unknown[]): never;
  function fn(...args: unknown[]): unknown {
    return Reflect.apply(impl, undefined, args);
  }
  return withTypedSurface(Object.assign(fn, { signatures: impl.signatures }), impl);
}

/** Wrap a typed-function `std` implementation with the `CompatStd` overload surface without casts. */
export function createCompatStd(
  call: (...args: unknown[]) => unknown,
  typedSurface: typeof std
): CompatStd {
  function fn<T extends MathScalarType>(first: T, ...rest: T[]): DispersionScalar<T>;
  function fn<T extends MathScalarType>(
    values: MathArray<T>,
    normalization?: DispersionNormalization
  ): DispersionScalar<T>;
  function fn<T extends MathScalarType>(
    values: readonly T[],
    axis: DispersionAxis,
    normalization?: DispersionNormalization
  ): DispersionScalar<T>;
  function fn<T extends MathScalarType>(
    values: readonly (readonly T[])[],
    axis: DispersionAxis,
    normalization?: DispersionNormalization
  ): DispersionScalar<T>[];
  function fn<T extends MathScalarType>(
    values: MathArray<T>,
    axis: DispersionAxis,
    normalization?: DispersionNormalization
  ): DispersionScalar<T> | MathArray<DispersionScalar<T>>;
  function fn<T extends MathScalarType, Axis extends DispersionAxis = DispersionAxis>(
    values: CollectionMatrix<T>,
    axis: Axis,
    normalization?: DispersionNormalization
  ): MatrixDispersionResult<T, Axis>;
  function fn<Axis extends DispersionAxis>(
    values: BridgeMatrix,
    axis: Axis,
    normalization?: DispersionNormalization
  ): MatrixDispersionResult<MathScalarType, Axis>;
  function fn(
    values: MathCollection,
    axis: DispersionAxis,
    normalization?: DispersionNormalization
  ): MathScalarType | MathCollection;
  function fn(...args: readonly unknown[]): never;
  function fn(...args: unknown[]): unknown {
    return call(...args);
  }
  return withTypedSurface(Object.assign(fn, { signatures: typedSurface.signatures }), typedSurface);
}
