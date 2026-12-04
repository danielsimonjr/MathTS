import type { Complex, UnitInstance } from '@danielsimonjr/mathts-core';
import type { BridgeMatrix, matrix } from '@danielsimonjr/mathts-functions';
import type { BigNumber } from './bignumber.js';
import type { mathjsFractionClass as Fraction } from './mathjs-fraction-class.js';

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

/** Preserve element types for matrix calls that do not request datatype conversion. */
export type CompatMatrixFactory = {
  (format?: MatrixStorageFormat): CollectionMatrix;
  <T extends MathScalarType>(
    data: MathCollection<T>,
    format?: MatrixStorageFormat
  ): CollectionMatrix<T>;
} & typeof matrix;
