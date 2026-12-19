/**
 * Compat sparse matrix wrappers (#1582, #1785): mathjs 15.3.0 SparseMatrix model on
 * `BridgeSparseMatrix` without mutating the functions implementation.
 */

import { setFunctionMetadata } from '../function-metadata.js';
import { toMathjsError } from '../errors/error-mapping.js';
import { callbackTyped, typedElementCallback } from '../errors/matrix-callback-errors.js';
import { DimensionError, isBigNumber } from '@danielsimonjr/mathts-core';
import {
  arraySize,
  clone,
  isArray,
  isIndex,
  validateIndex,
  type NestedArray,
  type JsonTypeTag,
} from '@danielsimonjr/mathts-core/internal';
import { numeric } from '@danielsimonjr/mathts-functions';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import { compatDecimalResult } from '../bignumber/bignumber.js';
import { compatJsonTag } from '../serialization/json-type-key.js';
import {
  COMPAT_MATRIX_WRAPPER,
  isFactoryOwnedPrototype,
  matrixResultPrototype,
  MATRIX_RESULT_PROTOTYPE,
  ownMatrixResults,
  ownMatrixStatics,
} from './compat-matrix-ownership.js';
import { CompatComplexBase } from '../complex/complex-prototype.js';
import { NEW_OPERATOR_MESSAGE } from '../instance/constructors-without-new.js';
import { mathjsFractionClass } from '../fraction/fraction-class.js';
import {
  assertSparseCellStorable,
  assertSparseDataStorable,
  hasSparseArrayCells,
  sanitizeDenseSparseInput,
} from './sparse-structural-zero.js';

/** Sanitize nested sparse input before `_factorySparse` (valueless Unit throw). */
export function sanitizeSparseNestedInput(data: unknown[]): unknown[] {
  return sanitizeDenseSparseInput(data);
}

let compatSparseBignumber: ((value: unknown) => unknown) | null = null;

/** Use the compat instance `BigNumber` constructor for sparse valueOf/zero (#1785). */
export function setCompatSparseBignumberFactory(fn: (value: unknown) => unknown): void {
  compatSparseBignumber = fn;
}

/** Use the owning instance's decimal converter while constructing a sparse matrix. */
export function withSparseBignumber<T>(
  convert: ((value: unknown) => unknown) | undefined,
  construct: () => T
): T {
  if (!convert) return construct();
  const previous = compatSparseBignumber;
  compatSparseBignumber = convert;
  try {
    return construct();
  } finally {
    compatSparseBignumber = previous;
  }
}

function coerceSparseBigNumber(value: unknown, helpers: SparseHelpers): unknown {
  if (compatSparseBignumber) return compatSparseBignumber(value);
  return helpers.bignumber(value);
}

type SparseInstance = {
  _datatype?: string;
  _values: unknown[] | null;
  _index: number[];
  _ptr: number[];
  _size: number[];
  zero: unknown;
  isZero: (value: unknown) => boolean;
  valueOf(): unknown[][];
  toArray(): unknown[][];
  get(index: unknown): unknown;
  set(index: number[], value: unknown, defaultValue?: unknown): SparseInstance;
  map(callback: unknown): unknown;
  forEach(callback: unknown): void;
  clone(): SparseInstance;
  subset(index: unknown, replacement?: unknown, defaultValue?: unknown): unknown;
};

type SparseHelpers = {
  bignumber: (value: unknown) => unknown;
  fraction: (value: unknown) => unknown;
};

type SparseConstructable = new (...args: unknown[]) => SparseInstance & {
  storage(): string;
  type?: string;
};

const typed = factory_compatBridge.createCompatTyped();

function isMatrixInput(data: unknown): data is {
  isMatrix: true;
  type?: string;
  _datatype?: string;
  _size?: number[];
  valueOf(): unknown[];
} {
  return (
    typeof data === 'object' && data !== null && (data as { isMatrix?: boolean }).isMatrix === true
  );
}

function validateSparseCellConversion(value: unknown, datatype: string): void {
  try {
    typed.convert(value, datatype);
  } catch {
    numeric(value, datatype);
  }
}

/** Adapt array-valued cells for MathJS sparse construction while retaining native CSC packing (#2479). */
function normalizeSparseArrayCells(data: unknown[], datatype?: string): unknown[] {
  if (!hasSparseArrayCells(data)) {
    assertSparseDataStorable(data);
    return data;
  }
  if (datatype !== undefined) validateSparseCellConversion(0, datatype);
  const width = data.reduce<number>(
    (max, row) => Math.max(max, Array.isArray(row) ? row.length : 1),
    0
  );
  const rows: unknown[][] = Array.from(data, () => []);
  for (let column = 0; column < width; column++) {
    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      if (Array.isArray(row) && column >= row.length) continue;
      const cell = Array.isArray(row) ? row[column] : row;
      if (datatype === undefined) {
        assertSparseCellStorable(cell);
      } else {
        validateSparseCellConversion(cell, datatype);
      }
      // The untyped isZero result for an array is itself an array, so MathJS skips that cell.
      rows[i].push(Array.isArray(cell) ? 0 : cell);
    }
  }
  return rows;
}

function convertSparseValue(value: unknown, datatype: string | undefined): unknown {
  if (!datatype) return value;
  if (datatype === 'number' && isBigNumber(value)) return value.toNumber();
  if (datatype === 'Fraction') return new mathjsFractionClass(value as number);
  if (datatype === 'BigNumber') return compatDecimalResult(value);
  if (datatype === 'bigint') return typeof value === 'bigint' ? value : BigInt(value as number);
  try {
    const converted = typed.convert(value, datatype);
    return datatype === 'Complex' &&
      Object.getPrototypeOf(converted) !== CompatComplexBase.prototype
      ? CompatComplexBase.fromJSON(converted as { re: number; im: number })
      : converted;
  } catch {
    return value;
  }
}

function decorateSparseInstance(inst: SparseInstance, wrapperProto: object): void {
  Object.setPrototypeOf(inst, wrapperProto);
}

function defineSparseTypeFlags(proto: Record<string, unknown>): void {
  Object.defineProperty(proto, COMPAT_MATRIX_WRAPPER, {
    value: 'sparse',
    enumerable: false,
    configurable: true,
  });
  Object.defineProperty(proto, 'type', {
    value: 'SparseMatrix',
    enumerable: true,
    writable: true,
    configurable: true,
  });
  Object.defineProperty(proto, 'isSparseMatrix', {
    value: true,
    enumerable: true,
    writable: true,
    configurable: true,
  });
  Object.defineProperty(proto, 'isMatrix', {
    value: true,
    enumerable: true,
    writable: true,
    configurable: true,
  });
}

function patchSparseValueOf(sparse: SparseInstance, helpers: SparseHelpers): void {
  const native = sparse.valueOf.bind(sparse);
  const toBn = compatSparseBignumber ?? helpers.bignumber;
  sparse.valueOf = function () {
    const arr = native();
    const zero = sparse.zero;
    const dt = sparse._datatype;
    return arr.map((row) =>
      row.map((cell) => {
        if (cell === 0 || (typeof cell === 'number' && Object.is(cell, -0))) {
          return dt === 'BigNumber' ? toBn(zero) : compatDecimalResult(zero);
        }
        return dt === 'BigNumber' ? toBn(cell) : compatDecimalResult(cell);
      })
    );
  };
}

function applySparseDatatype(inst: SparseInstance, datatype: string, helpers: SparseHelpers): void {
  inst._datatype = datatype;
  const convert = (value: unknown): unknown =>
    datatype === 'BigNumber'
      ? coerceSparseBigNumber(value, helpers)
      : datatype === 'Fraction'
        ? helpers.fraction(value)
        : convertSparseValue(value, datatype);
  if (inst._values) {
    inst._values = inst._values.map((entry) => convert(entry));
  }
  inst.zero = convert(0) as typeof inst.zero;
  if (datatype === 'BigNumber') patchSparseValueOf(inst, helpers);
}

function sparseResizeForSet(
  matrix: SparseInstance,
  rows: number,
  columns: number,
  defaultValue: unknown
): void {
  const values = matrix._values;
  if (!values) return;
  let value: unknown = defaultValue || 0;
  if (typeof matrix._datatype === 'string') {
    value = convertSparseValue(value, matrix._datatype);
  }
  const ins = !matrix.isZero(value);
  const r = matrix._size[0];
  let c = matrix._size[1];
  if (columns > c) {
    for (let j = c; j < columns; j++) {
      matrix._ptr[j] = values.length;
      if (ins) {
        for (let i = 0; i < r; i++) {
          values.push(value);
          matrix._index.push(i);
        }
      }
    }
    matrix._ptr[columns] = values.length;
  } else if (columns < c) {
    matrix._ptr.splice(columns + 1, c - columns);
    values.splice(matrix._ptr[columns], values.length);
    matrix._index.splice(matrix._ptr[columns], matrix._index.length);
  }
  c = columns;
  if (rows > r) {
    if (ins) {
      let n = 0;
      for (let j = 0; j < c; j++) {
        matrix._ptr[j] = matrix._ptr[j] + n;
        const k = matrix._ptr[j + 1] + n;
        let p = 0;
        for (let i = r; i < rows; i++, p++) {
          values.splice(k + p, 0, value);
          matrix._index.splice(k + p, 0, i);
          n++;
        }
      }
      matrix._ptr[c] = values.length;
    }
  } else if (rows < r) {
    let d = 0;
    for (let j = 0; j < c; j++) {
      matrix._ptr[j] = matrix._ptr[j] - d;
      const k0 = matrix._ptr[j];
      const k1 = matrix._ptr[j + 1] - d;
      for (let k = k0; k < k1; k++) {
        const i = matrix._index[k];
        if (i > rows - 1) {
          values.splice(k, 1);
          matrix._index.splice(k, 1);
          d++;
        }
      }
    }
    matrix._ptr[c] = values.length;
  }
  matrix._size = [rows, columns];
}

function patchCompatSparseMatrixPrototype(
  NativeSparse: SparseConstructable,
  WrappedCtor: SparseConstructable
): object {
  const wrapperProto = Object.create(NativeSparse.prototype) as Record<string, unknown>;
  defineSparseTypeFlags(wrapperProto);
  const nativeProto = NativeSparse.prototype as Record<string, unknown>;

  const nativeGet = nativeProto.get as (index: unknown) => unknown;
  function getSparseCell(matrix: SparseInstance, index: unknown): unknown {
    const value = nativeGet.call(matrix, index);
    return value === 0 ? matrix.zero : value;
  }
  wrapperProto.get = function getWrapped(this: SparseInstance, index: unknown): unknown {
    try {
      if (arguments.length === 2 && typeof index === 'number') {
        const col = arguments[1];
        if (typeof col === 'number') {
          validateIndex(index, this._size[0]);
          validateIndex(col, this._size[1]);
          return getSparseCell(this, [index, col]);
        }
      }
      if (!isArray(index)) {
        throw new TypeError('Array expected');
      }
      if (index.length !== this._size.length) {
        throw new DimensionError(index.length, this._size.length);
      }
      if (!this._values) {
        throw new Error('Cannot invoke get on a Pattern only matrix');
      }
      const [i, j] = index as [number, number];
      validateIndex(i, this._size[0]);
      validateIndex(j, this._size[1]);
      return getSparseCell(this, index);
    } catch (error) {
      throw toMathjsError(error);
    }
  };

  const nativeSet = nativeProto.set as (
    index: number[],
    value: unknown,
    defaultValue?: unknown,
    prepend?: boolean
  ) => SparseInstance;
  wrapperProto.set = function setWrapped(
    this: SparseInstance,
    index: number[],
    value?: unknown,
    defaultValue?: unknown
  ): SparseInstance {
    if (!isArray(index)) {
      throw new TypeError('Array expected');
    }
    if (index.length !== this._size.length) {
      throw new DimensionError(index.length, this._size.length);
    }
    if (!this._values) {
      throw new Error('Cannot invoke set on a Pattern only matrix');
    }
    const [i, j] = index;
    const rows = this._size[0];
    const columns = this._size[1];
    if (i > rows - 1 || j > columns - 1) {
      sparseResizeForSet(this, Math.max(i + 1, rows), Math.max(j + 1, columns), defaultValue);
    }
    if (typeof this._datatype === 'string' && arguments.length >= 2) {
      value = convertSparseValue(value, this._datatype);
    }
    validateIndex(i, this._size[0]);
    validateIndex(j, this._size[1]);
    return nativeSet.call(this, index, value, defaultValue, true);
  };

  ownMatrixResults(wrapperProto, nativeProto, wrapperProto, [
    'diagonal',
    'rowList',
    'columnList',
    'createSparseMatrix',
  ]);
  const nativeDiagonal = nativeProto.diagonal as (offset: unknown) => SparseInstance;
  wrapperProto.diagonal = function diagonalWrapped(
    this: SparseInstance,
    offset: unknown = 0
  ): SparseInstance {
    const result = nativeDiagonal.call(this, offset);
    if (result._size[0] === 0) {
      // MathJS exposes the unclamped extent for an out-of-bounds sparse diagonal.
      const k = Number(offset);
      const [rows, columns] = this._size;
      result._size[0] = Math.min(rows - Math.max(0, -k), columns - Math.max(0, k));
    }
    decorateSparseInstance(result, matrixResultPrototype(this, wrapperProto));
    return result;
  };

  const nativeToJSON = nativeProto.toJSON as () => JsonTypeTag;
  wrapperProto.toJSON = function toJSONWrapped(this: SparseInstance): Record<string, unknown> {
    return { ...compatJsonTag(nativeToJSON.call(this)), datatype: this._datatype };
  };

  wrapperProto.datatype = function datatypeSparse(this: SparseInstance): string | undefined {
    return this._datatype;
  };

  const nativeMap = nativeProto.map as (
    callback: unknown,
    skipZeros?: unknown,
    isUnary?: boolean,
    valueAdapter?: { zero: unknown; convert: (value: unknown) => unknown }
  ) => SparseInstance;
  wrapperProto.map = function mapWrapped(
    this: SparseInstance,
    callback: unknown,
    skipZeros?: unknown
  ): unknown {
    if (!this._values) {
      throw new Error('Cannot invoke map on a Pattern only matrix');
    }
    const adapted =
      typeof callback === 'function' && callbackTyped.isTypedFunction(callback)
        ? typedElementCallback(callback as (...args: unknown[]) => unknown, false)
        : callback;
    const datatype = this._datatype;
    const valueAdapter =
      datatype === undefined
        ? undefined
        : {
            zero: this.zero ?? typed.convert(0, datatype),
            convert: (value: unknown) => typed.convert(value, datatype),
          };
    const mapped = nativeMap.call(this, adapted, skipZeros, undefined, valueAdapter);
    // MathJS converts callback results to the source datatype but omits the result's declaration.
    mapped._datatype = undefined;
    decorateSparseInstance(mapped, matrixResultPrototype(this, wrapperProto));
    return mapped;
  };

  const nativeForEach = nativeProto.forEach as (callback: unknown, skipZeros?: unknown) => void;
  wrapperProto.forEach = function forEachWrapped(
    this: SparseInstance,
    callback: unknown,
    skipZeros?: unknown
  ): void {
    if (!this._values) {
      throw new Error('Cannot invoke forEach on a Pattern only matrix');
    }
    nativeForEach.call(this, callback, skipZeros);
  };

  const nativeToArray = nativeProto.toArray as () => unknown[][];
  wrapperProto.toArray = function toArrayWrapped(this: SparseInstance): unknown[][] {
    const arr = nativeToArray.call(this);
    if (this._datatype === undefined) return arr;
    const z = this.zero;
    const isImplicitZero = (cell: unknown): boolean =>
      cell === 0 || (typeof cell === 'number' && Object.is(cell, -0)) || (z !== 0 && cell === z);
    return arr.map((row) => row.map((cell) => (isImplicitZero(cell) ? z : cell)));
  };

  const nativeClone = nativeProto.clone as () => SparseInstance;
  wrapperProto.clone = function cloneWrapped(this: SparseInstance): SparseInstance {
    const c = nativeClone.call(this);
    if (c._values) c._values = c._values.map((entry) => clone(entry));
    decorateSparseInstance(c, matrixResultPrototype(this, wrapperProto));
    return c;
  };

  const nativeReshape = nativeProto.reshape as (sizes: number[], copy?: boolean) => SparseInstance;
  wrapperProto.reshape = function reshape(
    this: SparseInstance,
    sizes: number[],
    copy?: boolean
  ): SparseInstance {
    // The bridge replaces these arrays even for an in-place reshape. Keep the original
    // column traversal and use its validated output pointers as insertion boundaries.
    const { _values: values, _index: index, _ptr: ptr } = this;
    const result = nativeReshape.call(this, sizes, copy);
    const width = result._size[1];
    const oldWidth = ptr.length - 1;
    if (width === oldWidth || !values || !result._values) return result;
    // Mathjs prepends each visited entry, so fill each destination column backwards.
    const ends = result._ptr.slice(1);
    for (let col = 0; col < oldWidth; col++) {
      for (let k = ptr[col]; k < ptr[col + 1]; k++) {
        const flat = index[k] * oldWidth + col;
        const dest = --ends[flat % width];
        result._index[dest] = Math.floor(flat / width);
        result._values[dest] = values[k];
      }
    }
    return result;
  };

  const nativeResize = nativeProto.resize as (
    size: unknown,
    defaultValue?: unknown,
    copy?: boolean
  ) => SparseInstance;
  wrapperProto.resize = function resizeWrapped(
    this: SparseInstance,
    size: unknown,
    defaultValue?: unknown,
    copy?: boolean
  ): SparseInstance {
    const numberFill = this._datatype === 'number' && isBigNumber(defaultValue);
    const fill = numberFill ? convertSparseValue(defaultValue, this._datatype) : defaultValue;
    // The native resize treats a falsy default as zero. A BigNumber NaN is truthy
    // before conversion, so retain it during insertion and convert just those entries.
    const fillIsNaN = numberFill && Number.isNaN(fill);
    const result = nativeResize.call(this, size, fillIsNaN ? defaultValue : fill, copy);
    if (fillIsNaN && result._values) {
      for (let i = 0; i < result._values.length; i++) {
        if (result._values[i] === defaultValue) result._values[i] = fill;
      }
    }
    if (result !== this) decorateSparseInstance(result, matrixResultPrototype(this, wrapperProto));
    return result;
  };

  const nativeSubset = nativeProto.subset as (
    index: unknown,
    replacement?: unknown,
    defaultValue?: unknown
  ) => unknown;
  wrapperProto.subset = function subsetWrapped(
    this: SparseInstance,
    index: unknown,
    replacement?: unknown,
    defaultValue?: unknown
  ): unknown {
    if (!this._values) {
      throw new Error('Cannot invoke subset on a Pattern only matrix');
    }
    switch (arguments.length) {
      case 1:
      case 2:
      case 3:
        break;
      default:
        throw new SyntaxError('Wrong number of arguments');
    }
    if (
      arguments.length >= 2 &&
      replacement !== undefined &&
      isIndex(index) &&
      (index as unknown as { isScalar: () => boolean }).isScalar() === true
    ) {
      let repSize: number[];
      if (
        typeof replacement === 'object' &&
        replacement !== null &&
        (replacement as { isMatrix?: boolean }).isMatrix === true
      ) {
        repSize = (replacement as { size(): number[] }).size();
      } else {
        repSize = arraySize(replacement as NestedArray<unknown>);
      }
      if (repSize.length !== 0) {
        throw new TypeError('Scalar expected');
      }
    }
    if (arguments.length === 1 && isIndex(index)) {
      const runtime = index as unknown as { isScalar?: () => boolean; min?: () => number[] };
      if (runtime.isScalar?.() === true && typeof runtime.min === 'function') {
        return (this as { get: (i: number[]) => unknown }).get(runtime.min());
      }
    }
    switch (arguments.length) {
      case 1: {
        const result = nativeSubset.call(this, index);
        if (result instanceof NativeSparse)
          Object.setPrototypeOf(result, matrixResultPrototype(this, wrapperProto));
        return result;
      }
      case 2:
        return nativeSubset.call(this, index, replacement);
      default:
        return nativeSubset.call(this, index, replacement, defaultValue);
    }
  };

  Object.defineProperty(wrapperProto, Symbol.iterator, {
    value: function* sparseIterator(
      this: SparseInstance
    ): Generator<{ value: unknown; index: number[] }, void, undefined> {
      if (!this._values) {
        throw new Error('Cannot iterate a Pattern only matrix');
      }
      const columns = this._size[1];
      for (let j = 0; j < columns; j++) {
        const k0 = this._ptr[j];
        const k1 = this._ptr[j + 1];
        for (let k = k0; k < k1; k++) {
          const i = this._index[k];
          yield { value: this._values[k], index: [i, j] };
        }
      }
    },
    writable: true,
    configurable: true,
  });

  (wrapperProto as { create?: unknown }).create = function createWrapped(
    this: SparseInstance,
    data: unknown,
    datatype?: string
  ): SparseInstance {
    // Reductions construct new data with the owning instance's zero tolerances.
    const prototype = matrixResultPrototype(this, wrapperProto);
    const Ctor = isFactoryOwnedPrototype(prototype)
      ? (prototype.constructor as SparseConstructable)
      : WrappedCtor;
    const result = new Ctor(data, datatype) as SparseInstance;
    return Object.setPrototypeOf(result, prototype);
  };

  return wrapperProto;
}

/**
 * mathjs accepts `new SparseMatrix(matrix, 'BigNumber')` and exposes `zero` /
 * `valueOf()` with BigNumber entries (#1780). Prototype patches match mathjs 15.3.0 (#1785).
 */
export function wrapCompatSparseMatrixClass(
  NativeSparse: SparseConstructable,
  bignumber: (value: unknown) => unknown
): SparseConstructable {
  const helpers: SparseHelpers = {
    bignumber,
    fraction: (value) => new mathjsFractionClass(value as number),
  };
  const Guarded = ownMatrixStatics(NativeSparse);
  let wrapperProto!: object;
  const Wrapped = new Proxy(Guarded, {
    construct(target, argArray: unknown[], newTarget) {
      const [data, requestedDatatype] = argArray;
      if (requestedDatatype !== undefined && typeof requestedDatatype !== 'string') {
        throw new Error(`Invalid datatype: ${String(requestedDatatype)}`);
      }
      let datatype = requestedDatatype;
      let dataArg = data;
      if (argArray.length === 1 && typeof data === 'number') {
        if (data) throw new TypeError('Unsupported type of data (number)');
        dataArg = undefined;
      }
      if (
        typeof data === 'object' &&
        data !== null &&
        'index' in data &&
        'ptr' in data &&
        (data as { values?: unknown }).values === undefined
      ) {
        dataArg = { ...(data as Record<string, unknown>), values: null };
      }
      if (Array.isArray(data)) {
        dataArg = normalizeSparseArrayCells(data, datatype);
      } else if (
        isMatrixInput(data) &&
        data.type !== 'SparseMatrix' &&
        (data._size?.length ?? 0) > 2
      ) {
        datatype = datatype || data._datatype;
        dataArg = normalizeSparseArrayCells(data.valueOf(), datatype);
      }
      const nativeArgs = dataArg !== data ? [dataArg, datatype, ...argArray.slice(2)] : argArray;
      const inst = Reflect.construct(target, nativeArgs, newTarget) as SparseInstance;
      if (isMatrixInput(data)) {
        const source = data as unknown as SparseInstance;
        // The native constructor copies CSC storage only for `instanceof BridgeSparseMatrix`.
        // A compat-wrapped source has a different prototype, so the CSC path keeps the
        // caller's arrays. Copy them here (#1785).
        if (source._values && inst._values === source._values) {
          inst._values = source._values.slice();
          inst._index = source._index.slice();
          inst._ptr = source._ptr.slice();
          inst._size = source._size.slice();
        }
      }
      if (typeof datatype === 'string') {
        applySparseDatatype(inst, datatype, helpers);
      } else if (isMatrixInput(data)) {
        const source = data as { _datatype?: string; datatype?: () => string };
        const sourceDatatype =
          source._datatype ??
          (typeof source.datatype === 'function' ? source.datatype() : undefined);
        if (sourceDatatype) {
          applySparseDatatype(inst, sourceDatatype, helpers);
        } else if (inst._datatype === 'BigNumber') {
          applySparseDatatype(inst, 'BigNumber', helpers);
        }
      }
      if (newTarget.prototype === Wrapped.prototype) decorateSparseInstance(inst, wrapperProto);
      return inst;
    },
    apply() {
      throw new SyntaxError(NEW_OPERATOR_MESSAGE);
    },
  }) as SparseConstructable;

  setFunctionMetadata(Wrapped, 'name', 'SparseMatrix');
  Object.defineProperty(Wrapped, 'length', { value: 2 });
  wrapperProto = patchCompatSparseMatrixPrototype(NativeSparse, Wrapped);
  Object.defineProperty(Wrapped, MATRIX_RESULT_PROTOTYPE, { value: wrapperProto });

  const nativeFromJSON = (
    NativeSparse as unknown as { fromJSON?: (json: unknown) => SparseInstance }
  ).fromJSON;
  (Wrapped as unknown as { fromJSON: (json: unknown) => SparseInstance }).fromJSON = (
    json: unknown
  ) => {
    const matrix = typeof nativeFromJSON === 'function' ? nativeFromJSON(json) : new Wrapped(json);
    decorateSparseInstance(matrix, wrapperProto);
    const datatype = matrix._datatype;
    if (datatype === 'Complex' || datatype === 'Fraction') {
      matrix.zero = convertSparseValue(0, datatype);
    }
    return matrix;
  };

  const nativeDiagonal = (
    NativeSparse as unknown as {
      diagonal?: (...args: unknown[]) => SparseInstance;
    }
  ).diagonal;
  if (typeof nativeDiagonal === 'function') {
    (Wrapped as unknown as { diagonal: (...args: unknown[]) => SparseInstance }).diagonal = (
      ...args: unknown[]
    ) => {
      const m = nativeDiagonal.apply(NativeSparse, args);
      const datatype = args[4];
      if (typeof datatype === 'string') {
        applySparseDatatype(m, datatype, helpers);
      }
      decorateSparseInstance(m, wrapperProto);
      return m;
    };
  }

  return Wrapped;
}
