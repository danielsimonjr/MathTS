import type { TypedFunction, UnitInstance } from '@danielsimonjr/mathts-core';
import type { BridgeMatrix, median, mode } from '@danielsimonjr/mathts-functions';
import type { Matrix } from '../instance/instance-symbols.js';
import type { BigNumber } from '../bignumber/bignumber.js';
import type {
  CollectionMatrix,
  MathArray,
  MathCollection,
  MathScalarType,
} from './collection-types.js';
import { withTypedSurface } from '../function-metadata.js';

type MeanScalar<T extends MathScalarType> = T extends number | bigint
  ? number
  : T extends BigNumber
    ? BigNumber
    : T extends UnitInstance
      ? UnitInstance
      : MathScalarType;

type MeanAxis = number | BigNumber;
/** Matches positive integer literal axes, which require rank >= 2 and preserve matrix storage. */
export type PositiveIntegerAxis<Axis extends number | BigNumber> = Axis extends number
  ? `${Axis}` extends `${bigint}`
    ? `${Axis}` extends '0' | `-${string}`
      ? never
      : Axis
    : never
  : never;

type MatrixMeanResult<T extends MathScalarType, Axis extends MeanAxis> =
  Matrix<MeanScalar<T>> | ([Axis] extends [PositiveIntegerAxis<Axis>] ? never : MeanScalar<T>);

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
  // A successful positive axis reduction needs rank >= 2 and keeps matrix storage.
  // Axis zero and runtime axes, including BigNumber values, may reduce a vector to a scalar.
  <T extends MathScalarType, Axis extends MeanAxis = MeanAxis>(
    values: CollectionMatrix<T>,
    axis: Axis
  ): MatrixMeanResult<T, Axis>;
  <Axis extends MeanAxis>(values: BridgeMatrix, axis: Axis): MatrixMeanResult<MathScalarType, Axis>;
  (values: MathCollection, axis: number | BigNumber): MathScalarType | MathCollection;
} & typeof import('@danielsimonjr/mathts-functions').mean;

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
  (data: number[], probabilities: number[], sorted?: boolean): number[];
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

type NumericSumValue = number | bigint | BigNumber;
type SumAxis = number | BigNumber;
type NonemptyArray<T> = readonly [T, ...T[]];
type MatrixSumResult<T extends MathScalarType, Axis extends SumAxis> =
  Matrix<T> | ([Axis] extends [PositiveIntegerAxis<Axis>] ? never : T | undefined);

/** Sum preserves scalar types on nonempty homogeneous inputs and reduces one axis at a time. */
export type CompatSum = {
  (first: number, ...rest: number[]): number;
  (first: bigint, ...rest: bigint[]): bigint;
  (first: BigNumber, ...rest: BigNumber[]): BigNumber;
  (first: UnitInstance, ...rest: UnitInstance[]): UnitInstance;
  (values: readonly number[]): number;
  (values: NonemptyArray<bigint>): bigint;
  (values: NonemptyArray<BigNumber>): BigNumber;
  (values: NonemptyArray<UnitInstance>): UnitInstance;
  (values: MathCollection): MathScalarType;
  (values: NonemptyArray<number>, axis: SumAxis): number;
  (values: NonemptyArray<bigint>, axis: SumAxis): bigint;
  (values: NonemptyArray<BigNumber>, axis: SumAxis): BigNumber;
  (values: NonemptyArray<UnitInstance>, axis: SumAxis): UnitInstance;
  (values: NonemptyArray<readonly number[]>, axis: SumAxis): number[];
  (values: NonemptyArray<NonemptyArray<bigint>>, axis: SumAxis): bigint[];
  (values: NonemptyArray<NonemptyArray<BigNumber>>, axis: SumAxis): BigNumber[];
  (
    values: MathArray<NumericSumValue>,
    axis: SumAxis
  ): MathArray<NumericSumValue> | NumericSumValue | undefined;
  // A successful positive axis reduction needs rank >= 2 and keeps matrix storage.
  // Axis zero and runtime axes, including BigNumber values, may reduce a vector to a scalar or undefined.
  <T extends MathScalarType, Axis extends SumAxis = SumAxis>(
    values: CollectionMatrix<T>,
    axis: Axis
  ): MatrixSumResult<T, Axis>;
  <Axis extends SumAxis>(values: BridgeMatrix, axis: Axis): MatrixSumResult<MathScalarType, Axis>;
  (
    values: MathCollection,
    axis: SumAxis
  ): MathArray | CollectionMatrix | MathScalarType | undefined;
} & TypedFunction;

type ExtremumAxis = number | BigNumber;
type MatrixExtremumResult<T extends MathScalarType, Axis extends ExtremumAxis> =
  Matrix<T> | ([Axis] extends [PositiveIntegerAxis<Axis>] ? never : T | undefined);

/** Min and max select an existing scalar; reducing a collection removes one dimension. */
export type CompatExtremum = {
  <T extends MathScalarType>(first: T, ...rest: T[]): T;
  (first: MathScalarType, ...rest: MathScalarType[]): MathScalarType;
  <T extends MathScalarType>(values: MathArray<T>): T;
  <T extends MathScalarType>(values: CollectionMatrix<T>): T;
  (values: BridgeMatrix): MathScalarType;
  (values: MathCollection): MathScalarType;
  <T extends MathScalarType>(values: readonly T[], dimension: ExtremumAxis): T;
  <T extends MathScalarType>(values: readonly (readonly T[])[], dimension: ExtremumAxis): T[];
  <T extends MathScalarType>(values: MathArray<T>, dimension: ExtremumAxis): T | MathArray<T>;
  // A successful positive axis reduction needs rank >= 2 and keeps matrix storage.
  // Axis zero and runtime axes, including BigNumber values, may reduce a vector to a scalar or undefined.
  <T extends MathScalarType, Axis extends ExtremumAxis = ExtremumAxis>(
    values: CollectionMatrix<T>,
    dimension: Axis
  ): MatrixExtremumResult<T, Axis>;
  <Axis extends ExtremumAxis>(
    values: BridgeMatrix,
    dimension: Axis
  ): MatrixExtremumResult<MathScalarType, Axis>;
  (values: MathCollection, dimension: ExtremumAxis): MathScalarType | MathCollection;
} & TypedFunction;

/** Wrap a typed-function `sum` implementation with the `CompatSum` overload surface without casts. */
export function createCompatSum(impl: TypedFunction): CompatSum {
  function fn(first: number, ...rest: number[]): number;
  function fn(first: bigint, ...rest: bigint[]): bigint;
  function fn(first: BigNumber, ...rest: BigNumber[]): BigNumber;
  function fn(first: UnitInstance, ...rest: UnitInstance[]): UnitInstance;
  function fn(values: readonly number[]): number;
  function fn(values: NonemptyArray<bigint>): bigint;
  function fn(values: NonemptyArray<BigNumber>): BigNumber;
  function fn(values: NonemptyArray<UnitInstance>): UnitInstance;
  function fn(values: MathCollection): MathScalarType;
  function fn(values: NonemptyArray<number>, axis: SumAxis): number;
  function fn(values: NonemptyArray<bigint>, axis: SumAxis): bigint;
  function fn(values: NonemptyArray<BigNumber>, axis: SumAxis): BigNumber;
  function fn(values: NonemptyArray<UnitInstance>, axis: SumAxis): UnitInstance;
  function fn(values: NonemptyArray<readonly number[]>, axis: SumAxis): number[];
  function fn(values: NonemptyArray<NonemptyArray<bigint>>, axis: SumAxis): bigint[];
  function fn(values: NonemptyArray<NonemptyArray<BigNumber>>, axis: SumAxis): BigNumber[];
  function fn(
    values: MathArray<NumericSumValue>,
    axis: SumAxis
  ): MathArray<NumericSumValue> | NumericSumValue | undefined;
  function fn<T extends MathScalarType, Axis extends SumAxis = SumAxis>(
    values: CollectionMatrix<T>,
    axis: Axis
  ): MatrixSumResult<T, Axis>;
  function fn<Axis extends SumAxis>(
    values: BridgeMatrix,
    axis: Axis
  ): MatrixSumResult<MathScalarType, Axis>;
  function fn(
    values: MathCollection,
    axis: SumAxis
  ): MathArray | CollectionMatrix | MathScalarType | undefined;
  function fn(...args: unknown[]): unknown;
  function fn(...args: unknown[]): unknown {
    return impl(...args);
  }
  return withTypedSurface(
    Object.assign(fn, {
      signatures: impl.signatures,
      _typedFunctionData: impl._typedFunctionData,
    }),
    impl
  );
}

/** Wrap a typed-function `min`/`max` implementation with the `CompatExtremum` overload surface without casts. */
export function createCompatExtremum(impl: TypedFunction): CompatExtremum {
  function fn<T extends MathScalarType>(first: T, ...rest: T[]): T;
  function fn(first: MathScalarType, ...rest: MathScalarType[]): MathScalarType;
  function fn<T extends MathScalarType>(values: MathArray<T>): T;
  function fn<T extends MathScalarType>(values: CollectionMatrix<T>): T;
  function fn(values: BridgeMatrix): MathScalarType;
  function fn(values: MathCollection): MathScalarType;
  function fn<T extends MathScalarType>(values: readonly T[], dimension: ExtremumAxis): T;
  function fn<T extends MathScalarType>(
    values: readonly (readonly T[])[],
    dimension: ExtremumAxis
  ): T[];
  function fn<T extends MathScalarType>(
    values: MathArray<T>,
    dimension: ExtremumAxis
  ): T | MathArray<T>;
  function fn<T extends MathScalarType, Axis extends ExtremumAxis = ExtremumAxis>(
    values: CollectionMatrix<T>,
    dimension: Axis
  ): MatrixExtremumResult<T, Axis>;
  function fn<Axis extends ExtremumAxis>(
    values: BridgeMatrix,
    dimension: Axis
  ): MatrixExtremumResult<MathScalarType, Axis>;
  function fn(values: MathCollection, dimension: ExtremumAxis): MathScalarType | MathCollection;
  function fn(...args: unknown[]): unknown;
  function fn(...args: unknown[]): unknown {
    return impl(...args);
  }
  return withTypedSurface(
    Object.assign(fn, {
      signatures: impl.signatures,
      _typedFunctionData: impl._typedFunctionData,
    }),
    impl
  );
}
