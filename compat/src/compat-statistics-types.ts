import type { TypedFunction, UnitInstance } from '@danielsimonjr/mathts-core';
import type { median, mode } from '@danielsimonjr/mathts-functions';
import type { BigNumber } from './bignumber.js';
import type {
  CollectionMatrix,
  MathArray,
  MathCollection,
  MathScalarType,
} from './collection-types.js';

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

type NumericSumValue = number | bigint | BigNumber;
type SumAxis = number | BigNumber;
type NonemptyArray<T> = readonly [T, ...T[]];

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
  (
    values: MathCollection,
    axis: SumAxis
  ): MathArray | CollectionMatrix | MathScalarType | undefined;
} & TypedFunction;
