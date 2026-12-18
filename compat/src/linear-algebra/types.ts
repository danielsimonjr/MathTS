/**
 * Shared types of the mathjs 15.3.0 linear-algebra ports (#1791).
 *
 * A scalar is `unknown` on purpose: every port takes number, BigNumber, Fraction, Complex,
 * bigint and Unit entries, and reaches them only through the scalar functions of the scope
 * (`addScalar`, `divideScalar`, ...), which dispatch on the runtime type as mathjs does.
 */
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { validate } from '@danielsimonjr/mathts-core/internal';

/** The mathjs `factory(name, dependencies, create)` helper of the functions package. */
export const factory: typeof factory_compatBridge.factory = factory_compatBridge.factory;

/** A matrix entry of any numeric type. */
export type Scalar = unknown;

/** A function of the scope; the scope functions are typed functions, so they take any value. */
export type Fn = (...args: unknown[]) => unknown;
/** A scalar function of two operands. */
export type Binary = (a: Scalar, b: Scalar) => Scalar;
/** A scalar function of one operand. */
export type Unary = (a: Scalar) => Scalar;
/** A scalar predicate of one operand. */
export type Test = (a: Scalar) => boolean;
/** A scalar relation. */
export type Relation = (a: Scalar, b: Scalar) => boolean;

/** The signature map that `typed(name, signatures)` takes. */
export type Signatures = Record<string, (...args: never[]) => unknown>;

/** `typed` as the ports use it. */
export interface Typed {
  (name: string, ...signatures: (Signatures | Fn)[]): Fn;
  referTo: (
    signature: string,
    callback: (referred: Fn) => (...args: never[]) => unknown
  ) => (...args: never[]) => unknown;
  referToSelf: (
    callback: (self: Fn) => (...args: never[]) => unknown
  ) => (...args: never[]) => unknown;
  /** The implementation of one signature; an unknown signature throws. */
  find: (fn: unknown, signature: unknown) => Fn;
  /** The signature that the arguments select, with its implementation. */
  resolve: (fn: unknown, args: unknown[]) => { implementation: Fn };
  /** `value` converted to the named type. */
  convert: (value: unknown, type: string) => unknown;
}

/** The members of a mathjs Matrix that the ports read. */
export interface MatrixLike {
  type: string;
  isMatrix: true;
  _size: number[];
  _datatype?: string;
  size(): number[];
  storage(): string;
  datatype(): string | undefined;
  valueOf(): unknown[];
  toArray(): unknown[];
  clone(): this;
  toString(): string;
  get(index: number[]): Scalar;
  set(index: number[], value: Scalar, defaultValue?: Scalar): this;
  map(
    callback: (value: Scalar, index: number[], matrix: this) => Scalar,
    skipZeros?: boolean
  ): this;
  forEach(
    callback: (value: Scalar, index: number[], matrix: this) => void,
    skipZeros?: boolean
  ): void;
  subset(index: unknown, replacement?: unknown, defaultValue?: unknown): unknown;
  resize(size: number[], defaultValue?: Scalar, copy?: boolean): this;
  reshape(size: number[], copy?: boolean): this;
  getDataType(): string;
}

/** A mathjs DenseMatrix. */
export interface Dense extends MatrixLike {
  isDenseMatrix: true;
  _data: unknown[];
}

/** A mathjs SparseMatrix (compressed column storage). */
export interface Sparse extends MatrixLike {
  isSparseMatrix: true;
  _values?: Scalar[];
  _index: number[];
  _ptr: number[];
  createSparseMatrix(init: SparseInit): Sparse;
}

/** The constructor argument of a DenseMatrix built from its parts. */
export interface DenseInit {
  data: unknown[];
  size: number[];
  datatype?: string;
}

/** The constructor argument of a SparseMatrix built from its parts. */
export interface SparseInit {
  values?: Scalar[];
  index: number[];
  ptr: number[];
  size: number[];
  datatype?: string;
}

/** The DenseMatrix class. */
export interface DenseCtor {
  new (init: DenseInit | unknown[], datatype?: string): Dense;
  _swapRows(i: number, j: number, data: unknown[]): void;
}

/** The SparseMatrix class. */
export interface SparseCtor {
  new (init: SparseInit | unknown[], datatype?: string): Sparse;
  _swapRows(
    x: number,
    y: number,
    columns: number,
    values: Scalar[] | undefined,
    index: number[],
    ptr: number[]
  ): void;
  _forEachRow(
    j: number,
    values: Scalar[],
    index: number[],
    ptr: number[],
    callback: (i: number, value: Scalar) => void
  ): void;
}

/** The sparse accumulator of mathjs. */
export interface SpaLike {
  set(i: number, value: Scalar): void;
  get(i: number): Scalar;
  accumulate(i: number, value: Scalar): void;
  forEach(from: number, to: number, callback: (i: number, value: Scalar) => void): void;
  swap(i: number, j: number): void;
}

/** `matrix(data, storage?, datatype?)` of the scope. */
export type MatrixFn = {
  (): Dense;
  (data: unknown, storage?: string, datatype?: string): Dense | Sparse;
};

/** The config keys that the ports read. */
export interface LinalgConfig {
  relTol: number;
  absTol: number;
  matrix: 'Matrix' | 'Array';
  number: string;
  precision: number;
  predictable: boolean;
}

/** True for a value that carries the given type flag (`isComplex`, `isBigNumber`, ...). */
export function hasFlag(value: unknown, flag: string): boolean {
  return typeof value === 'object' && value !== null && Reflect.get(value, flag) === true;
}

/** True for a mathjs Matrix of any storage. */
export function isMatrixValue(value: unknown): value is Dense | Sparse {
  return hasFlag(value, 'isMatrix');
}

/** True for a mathjs DenseMatrix. */
export function isDense(value: unknown): value is Dense {
  return hasFlag(value, 'isDenseMatrix');
}

/** True for a mathjs SparseMatrix. */
export function isSparse(value: unknown): value is Sparse {
  return hasFlag(value, 'isSparseMatrix');
}

/** A mathjs factory: called with a scope, it picks its dependencies and builds its value. */
export type LinalgFactory = ((scope: Record<string, unknown>) => unknown) & {
  isFactory: true;
  fn: string;
  dependencies: string[];
};

/** `new DenseMatrix({ data, size, datatype })` of mathjs, which validates the dimensions. */
export function newDense(DenseMatrix: DenseCtor, init: DenseInit): Dense {
  (validate as (array: unknown[], size: number[]) => void)(init.data, init.size);
  return new DenseMatrix(init);
}
