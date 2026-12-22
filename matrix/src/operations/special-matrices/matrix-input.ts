/**
 * Shared input validation, real/complex matrix normalization, and deterministic
 * PRNG helpers for special matrix constructors, image kernels, and structure
 * predicates (#1705).
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import { DenseMatrix, isDenseMatrix } from '../../types/DenseMatrix.js';
import { DENSE_MATRIX_MAX_ELEMENTS } from '../../types/dense/limits.js';
import { SparseMatrix, isSparseMatrix } from '../../types/SparseMatrix.js';
import {
  decompositionInputToNestedArray,
  isPackedMatrixDescriptor,
  type DecompositionMatrixInput,
} from '../as-packed.js';
import { DEFAULT_SOLVER_MAX_ELEMENTS, densifyForSolver } from '../densify.js';

/** Complex scalar value accepted by special matrix constructors and predicates. */
export type ComplexEntry = Complex | { readonly re: number; readonly im: number };

/** Real or complex scalar value accepted by matrix constructors and predicates. */
export type ScalarEntry = number | ComplexEntry;

/** Boxed matrix container supplied by the mathjs-compatible bridge. */
export interface BoxedMatrixLike {
  readonly isMatrix: boolean;
  size(): number[];
  toArray(): unknown;
  create?(data: unknown[][], datatype?: string): BoxedMatrixLike;
  createDenseMatrix?(opts: {
    data: number[][];
    size: number[];
    datatype?: string;
  }): BoxedMatrixLike;
  createSparseMatrix?(opts: {
    values?: unknown[] | null;
    index?: number[];
    ptr?: number[];
    size: number[];
    datatype?: string;
  }): BoxedMatrixLike;
  storage?(): string;
}

/** Real or complex matrix input accepted by predicates and matrix builders. */
export type ComplexOrRealMatrixInput =
  DecompositionMatrixInput | BoxedMatrixLike | ReadonlyArray<ReadonlyArray<ScalarEntry>>;

/** Numeric 1-D vector input accepted by structured matrix constructors. */
export type SpecialMatrixVectorInput =
  readonly number[] | Float64Array | DenseMatrix | SparseMatrix | BoxedMatrixLike;

/** Real or complex 1-D vector input accepted by Toeplitz / Cauchy constructors. */
export type ComplexVectorInput =
  ReadonlyArray<ScalarEntry> | Float64Array | DenseMatrix | SparseMatrix | BoxedMatrixLike;

/** Normalized rectangular matrix representation separated into real and optional imaginary parts. */
export interface ParsedMatrix {
  rows: number;
  cols: number;
  re: number[][];
  im: number[][] | null;
  isComplex: boolean;
}

/** Return a human-readable type label for error messages. */
export function typeNameOf(value: unknown): string {
  if (value === null) return 'null';
  if (value === undefined) return 'undefined';
  if (Array.isArray(value)) return 'Array';
  if (typeof value !== 'object') return typeof value;
  const ctor = (value as { constructor?: { name?: string } }).constructor;
  return ctor?.name || 'object';
}

/** Structural guard for boxed matrices (`isMatrix === true`). */
export function isBoxedMatrixLike(value: unknown): value is BoxedMatrixLike {
  if (typeof value !== 'object' || value === null) return false;
  return (
    'isMatrix' in value &&
    (value as { isMatrix?: unknown }).isMatrix === true &&
    'size' in value &&
    typeof (value as { size?: unknown }).size === 'function' &&
    'toArray' in value &&
    typeof (value as { toArray?: unknown }).toArray === 'function'
  );
}

/** Structural guard for native (`DenseMatrix`/`SparseMatrix`) or boxed matrices. */
export function isAnyMatrixContainer(
  value: unknown
): value is DenseMatrix | SparseMatrix | BoxedMatrixLike {
  return isDenseMatrix(value) || isSparseMatrix(value) || isBoxedMatrixLike(value);
}

/** Structural guard for `Complex` instances or plain `{ re, im }` numeric complex objects. */
export function isComplexEntry(value: unknown): value is ComplexEntry {
  if (value instanceof Complex) return true;
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  if (!('re' in value) || !('im' in value)) return false;
  const candidate = value as { re: unknown; im: unknown };
  return typeof candidate.re === 'number' && typeof candidate.im === 'number';
}

/** Read a scalar real or complex entry as `{ re, im }`, throwing `TypeError` on invalid types. */
export function readScalarEntry(
  fn: string,
  value: unknown,
  context: string
): { re: number; im: number; isComplex: boolean } {
  if (typeof value === 'number') {
    return { re: value, im: 0, isComplex: false };
  }
  if (isComplexEntry(value)) {
    return { re: value.re, im: value.im, isComplex: true };
  }
  throw new TypeError(`${fn}: expected a number or Complex ${context}, got ${typeNameOf(value)}`);
}

/** Assert `value` is a finite number and return it. */
export function requireFiniteNumber(fn: string, param: string, value: unknown): number {
  if (typeof value !== 'number') {
    throw new TypeError(`${fn}: ${param} must be a number, got ${typeNameOf(value)}`);
  }
  if (!Number.isFinite(value)) {
    throw new RangeError(`${fn}: ${param} must be a finite number, got ${value}`);
  }
  return value;
}

/** Assert `value` is a finite integer and return it. */
export function assertFiniteInt(fn: string, param: string, value: unknown): number {
  const n = requireFiniteNumber(fn, param, value);
  if (!Number.isSafeInteger(n)) {
    throw new RangeError(`${fn}: ${param} must be an integer, got ${value}`);
  }
  return n;
}

/** Assert `value` is a non-negative integer and return it. */
export function requireNonNegInt(fn: string, param: string, value: unknown): number {
  const n = assertFiniteInt(fn, param, value);
  if (n < 0) {
    throw new RangeError(`${fn}: ${param} must be a non-negative integer, got ${value}`);
  }
  return n;
}

/** Assert `value` is a positive integer (`>= 1`) and return it. */
export function assertPosInt(fn: string, param: string, value: unknown): number {
  const n = assertFiniteInt(fn, param, value);
  if (n < 1) {
    throw new RangeError(`${fn}: ${param} must be a positive integer, got ${value}`);
  }
  return n;
}

/** Validate an optional non-negative finite tolerance parameter. */
export function assertMatrixTolerance(fn: string, tol: unknown, defaultTol: number): number {
  if (tol === undefined) return defaultTol;
  if (typeof tol !== 'number') {
    throw new TypeError(`${fn}: tol must be a number, got ${typeNameOf(tol)}`);
  }
  if (!Number.isFinite(tol) || tol < 0) {
    throw new RangeError(`${fn}: tol must be a finite non-negative number, got ${tol}`);
  }
  return tol;
}

/** Guard against excessive dense matrix allocations (`rows * cols > DENSE_MATRIX_MAX_ELEMENTS`). */
export function assertMatrixElements(fn: string, rows: number, cols: number): void {
  if (rows > 0 && cols > DENSE_MATRIX_MAX_ELEMENTS / rows) {
    throw new RangeError(
      `${fn}: result too large (${rows}×${cols} exceeds limit of ${DENSE_MATRIX_MAX_ELEMENTS} elements)`
    );
  }
}

/** True when `x` is an iterable or array-like with non-negative integer length (excluding strings). */
function isVectorObject(x: unknown): x is ArrayLike<unknown> | Iterable<unknown> {
  if (typeof x !== 'object' || x === null) return false;
  if (Symbol.iterator in x) return true;
  const len = (x as { length?: unknown }).length;
  return typeof len === 'number' && Number.isInteger(len) && len >= 0;
}

/** Extract flat entries from a 1-D vector or a 1×n / n×1 matrix container. */
function extractRawVectorEntries(fn: string, input: unknown): unknown[] {
  if (isDenseMatrix(input)) {
    if (input.rows !== 1 && input.cols !== 1 && !(input.rows === 0 && input.cols === 0)) {
      throw new RangeError(
        `${fn}: expected a vector, got matrix shape [${input.rows}, ${input.cols}]`
      );
    }
    if (input.rows === 0 || input.cols === 0) return [];
    const arr = input.toArray();
    return input.rows === 1 ? arr[0] : arr.map((row) => row[0]);
  }
  if (isSparseMatrix(input)) {
    const dense = densifyForSolver(input);
    if (!dense) {
      throw new TypeError(`${fn}: expects a vector, got ${typeNameOf(input)}`);
    }
    return extractRawVectorEntries(fn, dense);
  }
  if (isBoxedMatrixLike(input)) {
    const shape = input.size();
    if (shape.length === 1) {
      const raw = input.toArray();
      if (!Array.isArray(raw)) {
        throw new TypeError(`${fn}: expects a vector, got ${typeNameOf(input)}`);
      }
      return raw;
    }
    if (shape.length !== 2 || (shape[0] !== 1 && shape[1] !== 1)) {
      throw new RangeError(`${fn}: expected a vector, got matrix shape [${shape.join(', ')}]`);
    }
    if (shape[0] * shape[1] > DEFAULT_SOLVER_MAX_ELEMENTS) {
      throw new RangeError(`${fn}: matrix shape [${shape.join(', ')}] is too large`);
    }
    const raw = input.toArray();
    if (!Array.isArray(raw)) {
      throw new TypeError(`${fn}: expects a vector, got ${typeNameOf(input)}`);
    }
    if (shape[0] === 0 || shape[1] === 0) return [];
    const rows = raw as unknown[][];
    return shape[0] === 1 ? rows[0] : rows.map((row) => row[0]);
  }
  if (!isVectorObject(input)) {
    throw new TypeError(`${fn}: expects an array of numbers, got a ${typeNameOf(input)}`);
  }
  if (ArrayBuffer.isView(input)) {
    if (
      input instanceof Float64Array ||
      input instanceof Float32Array ||
      input instanceof Int8Array ||
      input instanceof Uint8Array ||
      input instanceof Uint8ClampedArray ||
      input instanceof Int16Array ||
      input instanceof Uint16Array ||
      input instanceof Int32Array ||
      input instanceof Uint32Array
    ) {
      return Array.from(input);
    }
    throw new TypeError(`${fn}: expects number data, got a ${typeNameOf(input)}`);
  }
  return Array.isArray(input) ? input : Array.from(input);
}

/** Parse a real numeric vector, rejecting scalars and non-numeric entries with `TypeError`. */
export function parseRealVector(
  fn: string,
  input: unknown,
  options: { requireFinite?: boolean } = {}
): number[] {
  const raw = extractRawVectorEntries(fn, input);
  const out = new Array<number>(raw.length);
  const requireFinite = options.requireFinite ?? false;
  for (let i = 0; i < raw.length; i++) {
    const v = raw[i];
    if (typeof v !== 'number') {
      throw new TypeError(`${fn}: expects number data, got a ${typeNameOf(v)} at index ${i}`);
    }
    if (requireFinite && !Number.isFinite(v)) {
      throw new RangeError(`${fn}: vector element at index ${i} must be finite, got ${v}`);
    }
    out[i] = v;
  }
  return out;
}

/** Parse a real or complex vector into `{ re, im }` pairs and a complexity flag. */
export function parseComplexVector(
  fn: string,
  input: unknown,
  options: { requireFinite?: boolean } = {}
): { values: Array<{ re: number; im: number }>; isComplex: boolean } {
  const raw = extractRawVectorEntries(fn, input);
  const values = new Array<{ re: number; im: number }>(raw.length);
  const requireFinite = options.requireFinite ?? false;
  let hasComplex = false;
  for (let i = 0; i < raw.length; i++) {
    const entry = readScalarEntry(fn, raw[i], `at index ${i}`);
    if (requireFinite && (!Number.isFinite(entry.re) || !Number.isFinite(entry.im))) {
      throw new RangeError(`${fn}: vector element at index ${i} must be finite`);
    }
    if (entry.isComplex) hasComplex = true;
    values[i] = { re: entry.re, im: entry.im };
  }
  return { values, isComplex: hasComplex };
}

/** Parse a nested 2-D array of real or complex entries into `ParsedMatrix`. */
function parseNested2D(fn: string, rowsRaw: readonly unknown[]): ParsedMatrix {
  const rows = rowsRaw.length;
  if (rows === 0) {
    return { rows: 0, cols: 0, re: [], im: null, isComplex: false };
  }
  const first = rowsRaw[0];
  if (!Array.isArray(first)) {
    throw new TypeError(`${fn}: expected a 2-D matrix, got 1-D Array`);
  }
  const cols = first.length;
  assertMatrixElements(fn, rows, cols);

  const re: number[][] = new Array<number[]>(rows);
  let im: number[][] | null = null;
  let isComplex = false;

  for (let i = 0; i < rows; i++) {
    const row = rowsRaw[i];
    if (!Array.isArray(row)) {
      throw new TypeError(`${fn}: matrix row ${i} is not an Array`);
    }
    if (row.length !== cols) {
      throw new TypeError(
        `${fn}: jagged matrix at row ${i} (length ${row.length}, expected ${cols})`
      );
    }
    const reRow = new Array<number>(cols);
    let imRow = im ? new Array<number>(cols).fill(0) : null;
    for (let j = 0; j < cols; j++) {
      const entry = readScalarEntry(fn, row[j], `at (${i}, ${j})`);
      reRow[j] = entry.re;
      if (entry.isComplex) {
        if (!isComplex) {
          isComplex = true;
          im = Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
          imRow = im[i];
        }
        if (imRow) imRow[j] = entry.im;
      }
    }
    re[i] = reRow;
    if (im && imRow) im[i] = imRow;
  }
  return { rows, cols, re, im, isComplex };
}

/**
 * Parse a real or complex matrix from a nested array, `DenseMatrix`, `SparseMatrix`,
 * boxed `Matrix`, square `Float64Array`, or `{ data, rows, cols }` descriptor.
 *
 * @throws {TypeError} if `input` is not a valid rectangular 2-D numeric/complex matrix.
 * @throws {RangeError} if the matrix dimensions are invalid or exceed allocation limits.
 */
export function parseMatrix(fn: string, input: unknown): ParsedMatrix {
  if (isDenseMatrix(input)) {
    return {
      rows: input.rows,
      cols: input.cols,
      re: input.toArray(),
      im: null,
      isComplex: false,
    };
  }
  if (isSparseMatrix(input)) {
    const dense = densifyForSolver(input);
    if (!dense) {
      throw new TypeError(`${fn}: could not read SparseMatrix input`);
    }
    return {
      rows: dense.rows,
      cols: dense.cols,
      re: dense.toArray(),
      im: null,
      isComplex: false,
    };
  }
  if (input instanceof Float64Array || isPackedMatrixDescriptor(input)) {
    const arr = decompositionInputToNestedArray(input);
    const rows = arr.length;
    const cols = rows > 0 ? arr[0].length : 0;
    return { rows, cols, re: arr, im: null, isComplex: false };
  }
  if (isBoxedMatrixLike(input)) {
    const shape = input.size();
    if (shape.length === 1 && shape[0] === 0) {
      return { rows: 0, cols: 0, re: [], im: null, isComplex: false };
    }
    if (shape.length !== 2 || shape.some((d) => !Number.isSafeInteger(d) || d < 0)) {
      throw new RangeError(`${fn}: expected a 2-D matrix, got shape [${shape.join(', ')}]`);
    }
    const [rows, cols] = shape;
    if (rows * cols > DEFAULT_SOLVER_MAX_ELEMENTS) {
      throw new RangeError(`${fn}: matrix ${rows}×${cols} exceeds dense limit`);
    }
    if (rows === 0 || cols === 0) {
      return { rows, cols, re: [], im: null, isComplex: false };
    }
    const raw = input.toArray();
    if (!Array.isArray(raw)) {
      throw new TypeError(`${fn}: boxed matrix toArray() did not return an Array`);
    }
    const parsed = parseNested2D(fn, raw);
    if (parsed.rows !== rows || parsed.cols !== cols) {
      throw new RangeError(`${fn}: boxed matrix data does not match shape [${rows}, ${cols}]`);
    }
    return parsed;
  }
  if (Array.isArray(input)) {
    return parseNested2D(fn, input);
  }
  throw new TypeError(
    `${fn}: expected a 2-D matrix (Array, DenseMatrix, SparseMatrix, or boxed Matrix), got ${typeNameOf(input)}`
  );
}

/** Check whether every entry in `M` (real and imaginary parts) is finite (`!NaN && !±Infinity`). */
export function isAllFiniteMatrix(M: ParsedMatrix): boolean {
  for (let i = 0; i < M.rows; i++) {
    const reRow = M.re[i];
    const imRow = M.im ? M.im[i] : null;
    for (let j = 0; j < M.cols; j++) {
      if (!Number.isFinite(reRow[j])) return false;
      if (imRow !== null && !Number.isFinite(imRow[j])) return false;
    }
  }
  return true;
}

/** Check whether any entry in `M` is `NaN`. */
export function hasNaNMatrix(M: ParsedMatrix): boolean {
  for (let i = 0; i < M.rows; i++) {
    const reRow = M.re[i];
    const imRow = M.im ? M.im[i] : null;
    for (let j = 0; j < M.cols; j++) {
      if (Number.isNaN(reRow[j])) return true;
      if (imRow !== null && Number.isNaN(imRow[j])) return true;
    }
  }
  return false;
}

/** Generate `count` deterministic standard normal variates using Box–Muller transform. */
export function normalSamples(rng: () => number, count: number): number[] {
  const out = new Array<number>(count);
  let i = 0;
  while (i < count) {
    let u1 = rng();
    while (u1 <= 1e-15) u1 = rng();
    const u2 = rng();
    const r = Math.sqrt(-2 * Math.log(u1));
    const theta = 2 * Math.PI * u2;
    out[i++] = r * Math.cos(theta);
    if (i < count) out[i++] = r * Math.sin(theta);
  }
  return out;
}

/** Create an `m × n` zero-filled `number[][]` matrix. */
export function zeros2D(rows: number, cols: number): number[][] {
  return Array.from({ length: rows }, () => new Array<number>(cols).fill(0));
}

/** Create an `n × n` identity `number[][]` matrix. */
export function eye2D(n: number): number[][] {
  const out = zeros2D(n, n);
  for (let i = 0; i < n; i++) out[i][i] = 1;
  return out;
}
