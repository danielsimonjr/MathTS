/**
 * Datatype and promotion helpers of the compat matrix classes (#1785): read, stamp and
 * inherit the mathjs `_datatype` of a matrix, and re-wrap a bridge matrix with the compat
 * class of its storage. They depend only on the ownership marker of
 * `compat-matrix-ownership.ts`, so the matrix model, the sparse wrapper and the parity
 * surfaces import them without importing one another.
 */

import { isDenseMatrix, isSparseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  isCompatWrappedMatrix,
  type MatrixCtorForCompat as MatrixCtor,
} from './compat-matrix-ownership.js';

/** The storage fields and methods of a mathjs matrix instance that the compat wrappers read. */
export type CompatStorageMatrix = {
  type?: string;
  isMatrix?: boolean;
  _data: unknown;
  _size: number[];
  _datatype?: string;
  toArray(): unknown;
  size(): number[];
  valueOf(): unknown;
};

/** Read mathjs-style `_datatype` / `datatype()` from a matrix instance (#1785). */
export function readMatrixDatatype(value: unknown): string | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  const m = value as { _datatype?: string; datatype?: () => string };
  if (typeof m._datatype === 'string') return m._datatype;
  if (typeof m.datatype === 'function') {
    const dt = m.datatype();
    if (typeof dt === 'string') return dt;
  }
  return undefined;
}

/** Set `_datatype` on a compat or bridge matrix (#1785). */
export function stampMatrixDatatype(value: unknown, datatype: string | undefined): void {
  if (datatype === undefined || typeof value !== 'object' || value === null) return;
  (value as { _datatype?: string })._datatype = datatype;
}

/** Copy `_datatype` from operands onto a matrix result when present (#1785). */
export function inheritMatrixDatatype(result: unknown, sources: readonly unknown[]): unknown {
  if (typeof result !== 'object' || result === null) return result;
  if ((result as { isMatrix?: boolean }).isMatrix !== true) return result;
  for (const source of sources) {
    const dt = readMatrixDatatype(source);
    if (dt !== undefined) {
      stampMatrixDatatype(result, dt);
      return result;
    }
  }
  return result;
}

/** Compat-wrapped matrix constructors surfaced on `create(all)` (#1785). */
export type CompatMatrixCtors = {
  DenseMatrix: MatrixCtor;
  SparseMatrix: MatrixCtor;
  ImmutableDenseMatrix: MatrixCtor;
};

let compatMatrixCtors: CompatMatrixCtors | null = null;

/** Wire compat matrix constructors for bridge→wrapper promotion (#1785). */
export function bindCompatMatrixPromotion(ctors: CompatMatrixCtors): void {
  compatMatrixCtors = ctors;
}

function readPromoteMatrixSize(m: {
  size?: (() => number[]) | { rows: number; cols: number };
  _size?: number[];
  rows?: number;
  cols?: number;
}): number[] | undefined {
  if (typeof m.size === 'function') return m.size();
  if (Array.isArray(m._size)) return m._size;
  if (typeof m.size === 'object' && m.size !== null && 'rows' in m.size && 'cols' in m.size) {
    const block = m.size as { rows: number; cols: number };
    return [block.rows, block.cols];
  }
  if (typeof m.rows === 'number' && typeof m.cols === 'number') return [m.rows, m.cols];
  return undefined;
}

/** Re-wrap bridge matrix instances with compat prototypes (#1785). */
export function promoteToCompatMatrix(value: unknown, ctors?: CompatMatrixCtors): unknown {
  const resolved = ctors ?? compatMatrixCtors;
  if (resolved == null) return value;
  if (value == null || typeof value !== 'object') return value;
  if (isCompatWrappedMatrix(value)) return value;
  const m = value as CompatStorageMatrix & {
    storage?: () => string;
    type?: string;
    isImmutableDenseMatrix?: boolean;
    isSparseMatrix?: boolean;
    toArray(): unknown;
    _datatype?: string;
    isMatrix?: boolean;
  };
  if (m.isMatrix !== true && !isDenseMatrix(value) && !isSparseMatrix(value)) return value;
  const datatype = readMatrixDatatype(m);
  if (m.isImmutableDenseMatrix === true || m.type === 'ImmutableDenseMatrix') {
    return Reflect.construct(resolved.ImmutableDenseMatrix, [m.toArray(), datatype]);
  }
  if (
    isSparseMatrix(value) ||
    m.isSparseMatrix === true ||
    m.type === 'SparseMatrix' ||
    m.storage?.() === 'sparse'
  ) {
    const sparseSize = readPromoteMatrixSize(m);
    const sparseData = m.toArray();
    if (sparseSize === undefined) {
      return Reflect.construct(resolved.SparseMatrix, [sparseData, datatype]);
    }
    const sparseArg =
      sparseSize.length >= 2 &&
      (sparseSize.some((d) => d === 0) ||
        (Array.isArray(sparseData) && sparseData.length === 0 && sparseSize.length > 1))
        ? { data: sparseData, size: sparseSize }
        : sparseData;
    return Reflect.construct(resolved.SparseMatrix, [sparseArg, datatype]);
  }
  const size = readPromoteMatrixSize(m);
  const data = m.toArray();
  if (size === undefined) {
    return Reflect.construct(resolved.DenseMatrix, [data, datatype]);
  }
  const denseArg =
    size.length >= 2 &&
    (size.some((d) => d === 0) || (Array.isArray(data) && data.length === 0 && size.length > 1))
      ? { data, size }
      : data;
  return Reflect.construct(resolved.DenseMatrix, [denseArg, datatype]);
}
