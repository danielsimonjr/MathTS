import type { BigNumber, Fraction } from '@danielsimonjr/mathts-core';

/**
 * The matrix values that `matrix()` and `sparse()` return, and that the statistics functions
 * read. The runtime classes (`BridgeDenseMatrix`, `BridgeSparseMatrix`) are not public, and they
 * are not the matrix-package `DenseMatrix` and `SparseMatrix`: a size is a method here, and a
 * property there. These two interfaces name the members that both bridge classes have.
 */

/** Any matrix object: the two members every matrix has. */
export interface BridgeMatrixValue {
  readonly isMatrix: boolean;
  toArray(): unknown;
}

/** The matrix that `matrix()` and `sparse()` return, dense or sparse. */
export interface BridgeMatrix extends BridgeMatrixValue {
  readonly rows: number;
  readonly cols: number;
  /** The size of each dimension, `[rows, cols]` for a 2-D matrix. */
  size(): number[];
  /** One entry, by an index array or by a row and a column. */
  get(indexOrRow: number[] | number, col?: number): unknown;
  valueOf(): unknown;
  /** One entry set in place, by an index array. Returns the same matrix. */
  set(index: number[], value: unknown, defaultValue?: unknown): BridgeMatrix;
  /** Read a scalar or matrix by index, or replace the selection in place. */
  subset(index: unknown, replacement?: unknown, defaultValue?: unknown): unknown;
  /** A new matrix of the callback result for each entry. */
  map(callback: (value: unknown, index: number[], matrix: BridgeMatrix) => unknown): BridgeMatrix;
  /** Call the callback for each entry. */
  forEach(callback: (value: unknown, index: number[], matrix: BridgeMatrix) => void): void;
  /** The matrix with a new size; new entries take `defaultValue`. */
  resize(size: number[], defaultValue?: unknown, copy?: boolean): BridgeMatrix;
  /** The same entries in a new shape. */
  reshape(size: number[], copy?: boolean): BridgeMatrix;
  clone(): BridgeMatrix;
  storage(): string;
  /** Swap two rows of a 2-D matrix in place. */
  swapRows(i: number, j: number): this;
  format(options?: unknown): string;
  toString(): string;
}

// Public matrix contract historically exposed by functions. Keep it separate from
// the smaller BridgeMatrix implementation interface used by internal algorithms.
type MathGeneric = number | BigNumber | bigint | Fraction | PublicComplex;
type MathArray<T = MathGeneric> = T[] | Array<MathArray<T>>;
type MathCollection = MathArray | PublicMatrix;

/** Structural matrix accepted by the public boxed operations and signal factories. */
export interface PublicMatrix<T = MathGeneric> {
  type: string;
  storage(): string;
  datatype(): string;
  create(data: MathArray, datatype?: string): void;
  density(): number;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  subset(index: PublicIndex, replacement?: any, defaultValue?: any): PublicMatrix;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  get(index: number[]): any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  set(index: number[], value: any, defaultValue?: number | string): PublicMatrix;
  resize(size: MathCollection, defaultValue?: number | string): PublicMatrix;
  clone(): PublicMatrix<T>;
  size(): number[];
  map(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    callback: (a: any, b: number[], c: PublicMatrix) => any,
    skipZeros?: boolean
  ): PublicMatrix;
  forEach(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    callback: (a: any, b: number[], c: PublicMatrix) => void,
    skipZeros?: boolean
  ): void;
  toArray(): MathArray<T>;
  valueOf(): MathArray<T>;
  format(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    options?: PublicFormatOptions | number | BigNumber | ((value: any) => string)
  ): string;
  toString(): string;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  toJSON(): any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  diagonal(k?: number | BigNumber): any[];
  swapRows(i: number, j: number): PublicMatrix<T>;
}

/** Structural complex number returned by the public signal factories. */
export interface PublicComplex {
  re: number;
  im: number;
  clone(): PublicComplex;
  equals(other: PublicComplex): boolean;
  format(precision?: number): string;
  fromJSON(json: object): PublicComplex;
  fromPolar(polar: object): PublicComplex;
  fromPolar(r: number, phi: number): PublicComplex;
  toJSON(): object;
  toPolar(): PublicPolarCoordinates;
  toString(): string;
  compare(a: PublicComplex, b: PublicComplex): number;
}

/** Magnitude and phase returned by a complex value in polar form. */
export interface PublicPolarCoordinates {
  r: number;
  phi: number;
}

/** Number formatting options accepted by the public matrix contract. */
export interface PublicFormatOptions {
  /**
   * Number notation. Choose from: 'fixed' Always use regular number
   * notation. For example '123.40' and '14000000' 'exponential' Always
   * use exponential notation. For example '1.234e+2' and '1.4e+7' 'auto'
   * (default) Regular number notation for numbers having an absolute
   * value between lower and upper bounds, and uses exponential notation
   * elsewhere. Lower bound is included, upper bound is excluded. For
   * example '123.4' and '1.4e7'.
   */
  notation?: 'fixed' | 'exponential' | 'engineering' | 'auto' | 'hex' | 'bin' | 'oct';

  /**
   * A number between 0 and 16 to round the digits of the number. In case
   * of notations 'exponential' and 'auto', precision defines the total
   * number of significant digits returned and is undefined by default. In
   * case of notation 'fixed', precision defines the number of significant
   * digits after the decimal point, and is 0 by default.
   */
  precision?: number | BigNumber;

  /**
   * Exponent determining the lower boundary for formatting a value with
   * an exponent when notation='auto. Default value is -3.
   */
  lowerExp?: number | BigNumber;

  /**
   * Exponent determining the upper boundary for formatting a value with
   * an exponent when notation='auto. Default value is 5.
   */
  upperExp?: number | BigNumber;

  /**
   * Available values: 'ratio' (default) or 'decimal'. For example
   * format(fraction(1, 3)) will output '1/3' when 'ratio' is configured,
   * and will output 0.(3) when 'decimal' is configured.
   */
  fraction?: string;

  /**
   * The word size in bits to use for formatting in binary, octal, or
   * hexadecimal notation. To be used only with `'bin'`, `'oct'`, or `'hex'`
   * values for `notation` option. When this option is defined the value
   * is formatted as a signed twos complement integer of the given word
   * size and the size suffix is appended to the output.
   */
  wordSize?: number | BigNumber;
}

// eslint-disable-next-line @typescript-eslint/no-empty-object-type
/** Index accepted by the public matrix subset operations. */
export interface PublicIndex {}
