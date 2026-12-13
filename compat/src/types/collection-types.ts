import type {
  BigNumber as NativeBigNumber,
  Complex,
  UnitInstance,
} from '@danielsimonjr/mathts-core';
import type {
  BridgeMatrix,
  diff,
  matrix,
  matrixFromFunction,
  rotationMatrix,
} from '@danielsimonjr/mathts-functions';
import type { BigNumber } from '../bignumber/bignumber.js';
import type { mathjsFractionClass as Fraction } from '../fraction/mathjs-fraction-class.js';

/** Drops numeric, string, and boolean literal types to their primitive types. */
export type NoLiteralType<T> = T extends number
  ? number
  : T extends string
    ? string
    : T extends boolean
      ? boolean
      : T;

/** Numeric scalar types accepted by the MathJS collection functions. */
export type MathNumericType = number | bigint | BigNumber | Fraction | Complex;
/** Scalar values, including quantities with units. */
export type MathScalarType = MathNumericType | UnitInstance;
/** A scalar at the leaf of a numeric collection. */
export type MathGeneric<T extends MathScalarType = MathNumericType> = T;
/** A vector of entries, or an array of vectors or higher-dimensional arrays. */
export type MathArray<T = MathGeneric> = T[] | Array<MathArray<T>>;
/** Storage formats supported by the MathJS matrix factory. */
export type MatrixStorageFormat = 'dense' | 'sparse';

/** A bridge matrix with a known element type. */
export interface CollectionMatrix<T = MathGeneric> extends BridgeMatrix {
  toArray(): MathArray<T>;
  valueOf(): MathArray<T>;
  clone(): CollectionMatrix<T>;
}

/** An array or a matrix containing elements of the same type. */
export type MathCollection<T = MathGeneric> = MathArray<T> | CollectionMatrix<T>;

/** A numeric scalar, a unit, or a collection of numeric values. */
export type MathType = MathScalarType | MathCollection;

/** Rotation matrices use the configured storage unless an axis or explicit format selects it. */
export type CompatRotationMatrix = {
  (): MathCollection;
  (format: MatrixStorageFormat): CollectionMatrix;
  (theta: RotationAngle): MathCollection;
  (theta: RotationAngle, format: MatrixStorageFormat): CollectionMatrix;
  (theta: RotationAngle, axis: MathArray): MathArray;
  (theta: RotationAngle, axis: BridgeMatrix): CollectionMatrix;
  (
    theta: RotationAngle,
    axis: MathArray | BridgeMatrix,
    format: MatrixStorageFormat
  ): CollectionMatrix;
  (
    theta: RotationAngle,
    axis: MathArray | BridgeMatrix,
    format?: MatrixStorageFormat
  ): MathCollection;
} & Pick<typeof rotationMatrix, keyof typeof rotationMatrix>;

type RotationAngle = number | NativeBigNumber | Complex | UnitInstance;

/** Finite differences preserve array or matrix storage for number collections. */
export type CompatNumberDiff = {
  (values: number[], dimension?: number | BigNumber): number[];
  (values: number[][], dimension?: number | BigNumber): number[][];
  (values: MathArray<number>, dimension?: number | BigNumber): MathArray<number>;
  (values: CollectionMatrix<number>, dimension?: number | BigNumber): CollectionMatrix<number>;
} & typeof diff;

/** Preserve element types for matrix calls that do not request datatype conversion. */
export type CompatMatrixFactory = {
  (format?: MatrixStorageFormat): CollectionMatrix;
  // Number rows with different literal elements infer no single `T`, so they are typed first.
  (data: number[] | number[][], format?: MatrixStorageFormat): CollectionMatrix<number>;
  <T extends MathScalarType>(
    data: MathCollection<T>,
    format?: MatrixStorageFormat
  ): CollectionMatrix<T>;
} & typeof matrix;

/** The coordinate passed to the matrix generator is always a zero-based number array. */
export type MatrixFromFunctionCallback<T extends MathScalarType> = (index: number[]) => T;

/** Numeric array sizes return arrays. Matrix sizes and explicit formats return matrices. */
export type CompatMatrixFromFunction = {
  (size: [number], generate: MatrixFromFunctionCallback<number>): number[];
  (size: [number, number], generate: MatrixFromFunctionCallback<number>): number[][];
  (size: number[], generate: MatrixFromFunctionCallback<number>): MathArray<number>;
  (
    size: CollectionMatrix<number>,
    generate: MatrixFromFunctionCallback<MathNumericType>
  ): CollectionMatrix;
  (
    size: number[] | CollectionMatrix<number>,
    generate: MatrixFromFunctionCallback<MathNumericType>,
    format: MatrixStorageFormat,
    datatype?: string
  ): CollectionMatrix;
  (
    size: number[] | CollectionMatrix<number>,
    format: MatrixStorageFormat,
    generate: MatrixFromFunctionCallback<MathNumericType>
  ): CollectionMatrix;
} & typeof matrixFromFunction;

/** Extracting a row or column from a matrix preserves its element type. */
export type CompatMatrixSlice<F> = (<T>(
  data: CollectionMatrix<T>,
  index: number
) => CollectionMatrix<T>) &
  F;

type BuilderVector = unknown[] | CollectionMatrix<unknown>;
type VectorElement<V> =
  V extends CollectionMatrix<infer T>
    ? T
    : V extends (infer T)[][]
      ? T
      : V extends (infer T)[]
        ? T
        : never;
type ArrayOperands<V extends BuilderVector[]> = {
  [I in keyof V]: V[I] extends unknown[] ? true : false;
};

/** All-matrix inputs yield a matrix. An array in any position yields a nested array. */
export type CompatVectorBuilder = <V extends [BuilderVector, ...BuilderVector[]]>(
  ...vectors: V
) => V extends CollectionMatrix<unknown>[]
  ? CollectionMatrix<VectorElement<V[number]>>
  : true extends ArrayOperands<V>[number]
    ? VectorElement<V[number]>[][]
    : VectorElement<V[number]>[][] | CollectionMatrix<VectorElement<V[number]>>;
