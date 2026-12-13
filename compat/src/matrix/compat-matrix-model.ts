/**
 * mathjs 15.3.0 matrix model parity (#1785): compat-only wrappers around
 * `factory_compatBridge` matrix constructors (no native package prototype mutation).
 */

import { setFunctionMetadata } from '../function-metadata.js';
import { toMathjsError } from '../errors/error-mapping.js';
import { callbackTyped, typedElementCallback } from '../errors/matrix-callback-errors.js';
import { isMatrix as coreIsMatrix } from '@danielsimonjr/mathts-core';
import {
  arraySize,
  clone,
  isIndex,
  resize as resizeArray,
  validate,
  type NestedArray,
  type JsonTypeTag,
} from '@danielsimonjr/mathts-core/internal';
import { config as mathtsConfig } from '@danielsimonjr/mathts-functions';
import { isDenseMatrix, isSparseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  NEW_OPERATOR_MESSAGE,
  newOperatorGuard,
  type CompatClass,
} from '../instance/constructors-without-new.js';
import {
  G09_MATRIX_SUBSET_PATCHED,
  installG09BridgeMatrixSubsetPatch,
} from '../parity/mathjs-parity-g09.js';
import {
  applyCompatLegacySubsetGet,
  forwardSubsetArgs,
  applySubsetGetMatrixShape,
} from '../parity/mathjs-parity-1785-surfaces.js';
import { compatJsonTag } from '../serialization/json-type-key.js';
import { wrapCompatSparseMatrixClass } from './compat-sparse-matrix.js';
import {
  bindCompatMatrixInterface,
  COMPAT_MATRIX_WRAPPER,
  isFactoryOwnedPrototype,
  compatMatrixKind,
  matrixResultPrototype,
  matrixInterfaceMethods,
  MATRIX_RESULT_PROTOTYPE,
} from './compat-matrix-ownership.js';
export { COMPAT_MATRIX_WRAPPER } from './compat-matrix-ownership.js';

const immutableDenseResultMethods = [
  'create',
  'createDenseMatrix',
  'map',
  'diagonal',
  'rowList',
  'columnList',
  'multiply',
  'transpose',
];

/** Give a fresh immutable factory class the supplied dense constructor and result ownership. */
export function ownSelectedImmutableDenseResults(prototype: object, DenseMatrix: unknown): void {
  if (typeof DenseMatrix !== 'function') return;
  Reflect.deleteProperty(prototype, 'constructor');
  if (!Object.hasOwn(DenseMatrix, MATRIX_RESULT_PROTOTYPE)) return;
  const empty = Reflect.construct(DenseMatrix, []);
  for (const field of ['_data', '_size', '_datatype']) {
    const descriptor = Object.getOwnPropertyDescriptor(empty, field);
    if (descriptor) Object.defineProperty(prototype, field, descriptor);
  }
  ownMatrixResults(prototype, prototype, DenseMatrix.prototype, immutableDenseResultMethods);
}

type SparseBignumberFn = (value: unknown) => unknown;

type MatrixChecks = {
  isMatrix(value: unknown): boolean;
  isDenseMatrix(value: unknown): boolean;
  isSparseMatrix(value: unknown): boolean;
};

type MatrixLike = {
  type?: string;
  isMatrix?: boolean;
  _data: unknown;
  _size: number[];
  _datatype?: string;
  toArray(): unknown;
  size(): number[];
  valueOf(): unknown;
};

/** Constructor shape for a native matrix class wired through compat (#1785). */
export type MatrixCtorForCompat = new (...args: unknown[]) => unknown;
type MatrixCtor = MatrixCtorForCompat;

/** A constructor target that inherits native statics and owns its compatibility factories. */
export function ownMatrixStatics<T extends MatrixCtor>(Native: T, prototype = Native.prototype): T {
  const target = Native.bind(undefined);
  Object.setPrototypeOf(target, Native);
  Object.defineProperties(target, {
    name: { value: Native.name, configurable: true },
    prototype: { value: prototype },
  });
  return target as T;
}

/** Decorate the fresh matrices (or lists of them) returned by these native matrix methods. */
export function ownMatrixResults(
  target: object,
  source: object,
  resultPrototype: object,
  methods: readonly string[]
): void {
  for (const name of methods) {
    const method: unknown = Reflect.get(source, name);
    if (typeof method !== 'function') continue;
    Object.defineProperty(target, name, {
      value(this: unknown, ...args: unknown[]) {
        const result = Reflect.apply(method, this, args);
        const prototype = matrixResultPrototype(this, resultPrototype);
        if (Array.isArray(result)) {
          for (const matrix of result) Object.setPrototypeOf(matrix, prototype);
        } else {
          Object.setPrototypeOf(result, prototype);
        }
        return result;
      },
      configurable: true,
      enumerable: true,
      writable: true,
    });
  }
}

type DenseInstance = MatrixLike &
  Record<string, unknown> & {
    get(index: unknown, col?: unknown): unknown;
    set(index: unknown, value?: unknown, defaultValue?: unknown): unknown;
    subset(index: unknown, replacement?: unknown, defaultValue?: unknown): unknown;
    map(callback: unknown, skipZeros?: unknown, isUnary?: unknown): MatrixLike;
    forEach(callback: unknown): void;
    clone(): DenseInstance;
    resize(size: unknown, defaultValue?: unknown, copy?: boolean): MatrixLike | number;
    toJSON(): Record<string, unknown>;
    create(data: unknown, datatype?: string): MatrixLike;
    createDenseMatrix?(opts: { data: unknown; size: number[]; datatype?: string }): MatrixLike;
  };

type DenseHelpers = {
  checks: MatrixChecks;
  typeOf(value: unknown): string;
};

/** Reports whether `value` was built by a compat matrix wrapper prototype (#1785). */
export function isCompatWrappedMatrix(value: unknown): boolean {
  return compatMatrixKind(value) != null;
}

/** The wrapper prototypes of one set of compat matrix classes, read from a sample instance. */
const wrapperPrototypes = new WeakMap<object, object>();

/**
 * Give a matrix that a matrix algorithm built the prototype of the compat class, in
 * place. The compat classes decorate the instances they construct in the same way; an
 * algorithm of the functions package creates its result from an operand and skips the
 * constructor, so the result would lack the compat methods (a pattern matrix would
 * accept `map`). The storage is kept: a pattern matrix stays a pattern matrix.
 *
 * @param value - A result of a function.
 * @param ctors - The compat matrix classes of the instance.
 * @returns `value`.
 */
export function adoptCompatMatrix(value: unknown, ctors: CompatMatrixCtors): unknown {
  if (typeof value !== 'object' || value === null) return value;
  const type = (value as { type?: unknown; isMatrix?: unknown }).type;
  if ((value as { isMatrix?: unknown }).isMatrix !== true) return value;
  if (type !== 'DenseMatrix' && type !== 'SparseMatrix') return value;
  if (isCompatWrappedMatrix(value)) return value;
  const constructor = ctors[type];
  let prototype = wrapperPrototypes.get(constructor);
  if (!prototype) {
    prototype = Object.getPrototypeOf(Reflect.construct(constructor, [[]])) as object;
    wrapperPrototypes.set(constructor, prototype);
  }
  Object.setPrototypeOf(value, prototype);
  return value;
}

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

/**
 * True for a matrix of `@danielsimonjr/mathts-matrix`: the native class, not a mathjs Matrix.
 * mathjs has no such class; the compat package converts it to the compat matrix of the same
 * data and storage, and the call then takes the mathjs path (#1853).
 */
export function isNativeMatrix(value: unknown): boolean {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  if (Reflect.get(value, 'isMatrix') === true) return false;
  return isDenseMatrix(value) || isSparseMatrix(value);
}

/** Re-wrap bridge matrix instances with compat prototypes (#1785). */
export function promoteToCompatMatrix(value: unknown, ctors?: CompatMatrixCtors): unknown {
  const resolved = ctors ?? compatMatrixCtors;
  if (resolved == null) return value;
  if (value == null || typeof value !== 'object') return value;
  if (isCompatWrappedMatrix(value)) return value;
  const m = value as MatrixLike & {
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

function isString(x: unknown): x is string {
  return typeof x === 'string';
}

function isArray(x: unknown): x is unknown[] {
  return Array.isArray(x);
}

function isCompatMatrix(value: unknown, checks: MatrixChecks): value is MatrixLike {
  if (typeof value !== 'object' || value === null) return false;
  return (
    checks.isMatrix(value) ||
    coreIsMatrix(value) ||
    (value as { isMatrix?: boolean }).isMatrix === true
  );
}

function preprocessMatrixData(data: unknown, checks: MatrixChecks): unknown {
  if (isCompatMatrix(data, checks)) {
    return preprocessMatrixData(data.valueOf(), checks);
  }
  if (isArray(data)) {
    return data.map((entry) => preprocessMatrixData(entry, checks));
  }
  return data;
}

/** The type name that the mathjs `typeOf` of `utils/is.js` gives (`number`, `Object`, ...). */
function typeName(value: unknown): string {
  if (value === null) return 'null';
  if (typeof value !== 'object') return typeof value;
  if (Array.isArray(value)) return 'Array';
  return (value as { constructor?: { name?: string } }).constructor?.name ?? 'Object';
}

function decorateDenseInstance(
  inst: MatrixLike & Record<string, unknown>,
  wrapperProto: object
): void {
  Object.setPrototypeOf(inst, wrapperProto);
}

function defineEnumerableMatrixFlags(proto: Record<string, unknown>): void {
  Object.defineProperty(proto, COMPAT_MATRIX_WRAPPER, {
    value: 'dense',
    enumerable: false,
    configurable: true,
  });
  for (const [key, value] of [
    ['isMatrix', true],
    ['isDenseMatrix', true],
    ['type', 'DenseMatrix'],
  ] as const) {
    Object.defineProperty(proto, key, {
      value,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }
}

/**
 * Let the current engine describe the non-callable value, then use the call expression
 * MathJS exposes in JavaScriptCore's error message.
 */
function callNonFunctionCallback(callback: unknown, expression: string): never {
  const fastCallbackFn = callback as () => never;
  try {
    return fastCallbackFn();
  } catch (error) {
    if (error instanceof TypeError) {
      error.message = error.message.replace("In 'fastCallbackFn()'", `In '${expression}'`);
    }
    throw error;
  }
}

/**
 * `map` and `forEach` of a dense matrix with the callback contract of mathjs 15.3.0. An
 * error of a plain callback passes unchanged, whatever its class: mathjs wraps only a
 * typed-function callback. The element-wise functions (`gcd(matrix, 2.5)`,
 * `mod(matrix, complex)`, ...) map a plain callback, so their own error reaches the caller.
 */
function wrapDenseCallbackMethod<R>(
  nativeMethod: (this: MatrixLike, callback: unknown, skipZeros?: unknown, isUnary?: unknown) => R,
  method: 'map' | 'forEach'
): (this: MatrixLike, callback: unknown, skipZeros?: unknown, isUnary?: unknown) => R {
  return function withMathjsCallback(
    this: MatrixLike,
    callback: unknown,
    skipZeros?: unknown,
    isUnary?: unknown
  ): R {
    if (typeof callback !== 'function') {
      // mathjs reads `callback.length` first, so `null` and `undefined` fail there; any
      // other value fails when the first element calls it, and never on an empty matrix.
      void (callback as { length: unknown }).length;
      const rankOne = this.size().length === 1;
      const expression =
        method === 'map'
          ? rankOne
            ? 'fastCallbackFn(inputData[i], [i], me)'
            : 'fastCallbackFn(data[_i2], index.slice(), me)'
          : rankOne
            ? 'fastCallbackFn(me._data[i], [i], me)'
            : 'fastCallbackFn(data[_i6], index.slice(), me)';
      return nativeMethod.call(
        this,
        () => callNonFunctionCallback(callback, expression),
        skipZeros,
        isUnary
      );
    }
    if (!callbackTyped.isTypedFunction(callback)) {
      return nativeMethod.call(this, callback, skipZeros, isUnary);
    }
    return nativeMethod.call(
      this,
      typedElementCallback(callback as (...args: unknown[]) => unknown, isUnary),
      skipZeros,
      isUnary
    );
  };
}

function denseIterator(
  this: MatrixLike & { _data: unknown[]; _size: number[] }
): Generator<{ value: unknown; index: number[] }, void, undefined> {
  const maxDepth = this._size.length - 1;
  if (maxDepth < 0) {
    return (function* empty() {})();
  }
  if (maxDepth === 0) {
    const data = this._data as unknown[];
    return (function* oneD() {
      for (let i = 0; i < data.length; i++) {
        yield { value: data[i], index: [i] };
      }
    })();
  }
  const dataRoot = this._data;
  const size = this._size;
  return (function* multiD() {
    const index = Array(maxDepth + 1).fill(0);
    const total = size.reduce((a: number, b: number) => a * b, 1);
    for (let count = 0; count < total; count++) {
      let current: unknown = dataRoot;
      for (let d = 0; d < maxDepth; d++) {
        current = (current as unknown[])[index[d]];
      }
      yield {
        value: (current as unknown[])[index[maxDepth]],
        index: index.slice(),
      };
      for (let d = maxDepth; d >= 0; d--) {
        index[d]++;
        if (index[d] < size[d]) break;
        index[d] = 0;
      }
    }
  })();
}

/** mathjs `Matrix` interface class with guard + `Symbol.hasInstance` parity. */
export function createCompatMatrixClass(checks: MatrixChecks): new () => {
  type: string;
  isMatrix: boolean;
} {
  // `checks` stays in the signature for callers that build a Matrix with the
  // instance's matrix predicates. `instanceof` uses the prototype chain, not
  // that duck test, so a matrix from another factory is not an instance here.
  void checks;
  function Matrix(this: { type: string; isMatrix: boolean }): void {
    if (!(this instanceof Matrix)) {
      throw new SyntaxError(NEW_OPERATOR_MESSAGE);
    }
  }
  Matrix.prototype.type = 'Matrix';
  Matrix.prototype.isMatrix = true;
  for (const name of matrixInterfaceMethods) {
    (Matrix.prototype as Record<string | symbol, unknown>)[name] = function matrixInterfaceStub() {
      if (name === Symbol.iterator) {
        throw new Error('Cannot iterate a Matrix interface');
      }
      throw new Error(`Cannot invoke ${String(name)} on a Matrix interface`);
    };
  }
  const Guarded = newOperatorGuard(Matrix as unknown as CompatClass);
  const Wrapped = new Proxy(Guarded, {
    apply() {
      throw new SyntaxError(NEW_OPERATOR_MESSAGE);
    },
  }) as new () => { type: string; isMatrix: boolean };
  Object.defineProperty(Wrapped, Symbol.hasInstance, {
    configurable: true,
    value(value: unknown): boolean {
      // Same-factory matrices sit on this prototype chain (`X.prototype = new Matrix()`).
      // A native MathTS matrix has the core brand and no compat wrapper. A matrix built
      // by another compat factory is neither: mathjs `instanceof` is false across factories.
      if (Function.prototype[Symbol.hasInstance].call(this, value)) return true;
      if (this !== Wrapped || typeof value !== 'object' || value === null || !coreIsMatrix(value)) {
        return false;
      }
      const prototype = Object.getPrototypeOf(value);
      // Another factory's matrices use that factory's prototype. A native bridge does not.
      return (
        prototype === null || typeof prototype !== 'object' || !isFactoryOwnedPrototype(prototype)
      );
    },
  });
  Matrix.prototype.constructor = Wrapped;
  return Wrapped;
}

/** Patches a native dense matrix prototype with mathjs 15.3.0 compat behavior (#1785). */
export function patchCompatDenseMatrixPrototype(Native: MatrixCtor): object {
  const wrapperProto = Object.create(Native.prototype) as Record<string, unknown>;
  defineEnumerableMatrixFlags(wrapperProto);
  const nativeProto = Native.prototype as Record<string, unknown>;

  ownMatrixResults(wrapperProto, nativeProto, wrapperProto, [
    'diagonal',
    'rowList',
    'columnList',
    'multiply',
  ]);
  const originalSubset = nativeProto.subset as (
    index: unknown,
    replacement?: unknown,
    defaultValue?: unknown
  ) => unknown;
  wrapperProto.subset = function subsetWrapped(
    this: MatrixLike,
    index: unknown,
    replacement?: unknown,
    defaultValue?: unknown
  ): unknown {
    switch (arguments.length) {
      case 1:
        if (!isIndex(index)) {
          throw new TypeError('Invalid index');
        }
        break;
      case 2:
      case 3:
        if (
          typeof index !== 'object' ||
          index === null ||
          (index as { isIndex?: boolean }).isIndex !== true
        ) {
          throw new TypeError('Invalid index');
        }
        break;
      default:
        throw new SyntaxError('Wrong number of arguments');
    }
    const legacy = () => (mathtsConfig() as { legacySubset?: boolean }).legacySubset === true;
    const matrixFromScalar = (value: unknown): unknown =>
      Reflect.construct(Native, [[value]]) as MatrixLike;
    const invoke = (i: unknown, r?: unknown, d?: unknown) => originalSubset.call(this, i, r, d);
    if (arguments.length === 1) {
      const result = forwardSubsetArgs(invoke, index);
      const legacyOn = legacy();
      const adjusted = applyCompatLegacySubsetGet(result, index, legacyOn, matrixFromScalar);
      const shaped = applySubsetGetMatrixShape(
        adjusted,
        index,
        legacyOn,
        (data) => Reflect.construct(Native, [data]) as MatrixLike
      );
      if (
        shaped instanceof Native &&
        (shaped !== result || !(index as { isScalar(): boolean }).isScalar())
      ) {
        Object.setPrototypeOf(shaped, matrixResultPrototype(this, wrapperProto));
      }
      return shaped;
    }
    if (arguments.length === 2) {
      return forwardSubsetArgs(invoke, index, replacement);
    }
    return forwardSubsetArgs(invoke, index, replacement, defaultValue);
  };

  const originalGet = nativeProto.get as (index: unknown) => unknown;
  wrapperProto.get = function getWrapped(this: MatrixLike, index: unknown): unknown {
    try {
      // mathjs DenseMatrix#get takes one array index (`utils/array.get`).
      if (!isArray(index)) {
        throw new Error('Array expected for index');
      }
      return originalGet.call(this, index);
    } catch (error) {
      throw toMathjsError(error);
    }
  };

  const boundMap = nativeProto.map as (
    callback: unknown,
    skipZeros?: unknown,
    isUnary?: unknown
  ) => MatrixLike;
  wrapperProto.map = wrapDenseCallbackMethod(function mapNative(
    this: MatrixLike,
    callback: unknown,
    skipZeros?: unknown,
    isUnary?: unknown
  ) {
    const result = boundMap.call(this, callback, skipZeros, isUnary);
    // mathjs 15.3.0 `DenseMatrix.map` gives the result the datatype of the matrix
    // (`me.create(undefined, me._datatype)`), whatever the callback returns (#1791).
    const datatype = (this as { _datatype?: unknown })._datatype;
    if (datatype !== undefined && result !== this) {
      (result as { _datatype?: unknown })._datatype = datatype;
    }
    Object.setPrototypeOf(result, matrixResultPrototype(this, wrapperProto));
    return result;
  }, 'map');

  const boundForEach = nativeProto.forEach as (
    callback: unknown,
    skipZeros?: unknown,
    isUnary?: unknown
  ) => void;
  wrapperProto.forEach = wrapDenseCallbackMethod(function forEachNative(
    this: MatrixLike,
    callback: unknown,
    skipZeros?: unknown,
    isUnary?: unknown
  ) {
    boundForEach.call(this, callback, skipZeros, isUnary);
  }, 'forEach');

  Object.defineProperty(wrapperProto, Symbol.iterator, {
    value: denseIterator,
    writable: true,
    configurable: true,
  });

  const originalResize = nativeProto.resize as (
    size: unknown,
    defaultValue?: unknown,
    copy?: boolean
  ) => MatrixLike | number;
  wrapperProto.resize = function resizeWrapped(
    this: MatrixLike & { _data: unknown; _size: number[]; clone(): DenseInstance },
    size: unknown,
    defaultValue?: unknown,
    copy?: boolean
  ): MatrixLike | number {
    if (defaultValue !== null) {
      return originalResize.call(this, size, defaultValue, copy);
    }
    const target = (copy ? this.clone() : this) as MatrixLike & {
      _data: unknown;
      _size: number[];
    };
    const sizeList = (size as { valueOf(): unknown }).valueOf();
    const dims = (Array.isArray(sizeList) ? sizeList : [sizeList]).map((v) => {
      if (Array.isArray(v) && v.length === 1) return v[0] as number;
      return v as number;
    });
    if (dims.length === 0) {
      let v: unknown = target._data;
      while (Array.isArray(v)) v = v[0];
      return v as number;
    }
    target._size = dims.slice();
    const base = copy ? clone(target._data) : target._data;
    target._data = resizeArray(base as NestedArray<unknown>, dims, null);
    if (copy) {
      target._data = clone(target._data);
    }
    return target;
  };

  wrapperProto.datatype = function datatypeWrapped(this: MatrixLike): string | undefined {
    return this._datatype;
  };

  const originalToJSON = nativeProto.toJSON as () => JsonTypeTag;
  wrapperProto.toJSON = function toJSONWrapped(this: MatrixLike): Record<string, unknown> {
    return { ...compatJsonTag(originalToJSON.call(this)), datatype: this._datatype };
  };

  const originalClone = nativeProto.clone as () => DenseInstance;
  wrapperProto.clone = function cloneWrapped(this: MatrixLike): MatrixLike {
    const c = originalClone.call(this) as MatrixLike & { _data: unknown; _size: number[] };
    c._data = clone(c._data);
    c._datatype = this._datatype;
    decorateDenseInstance(c, matrixResultPrototype(this, wrapperProto));
    return c;
  };

  const originalTranspose = nativeProto.transpose as (() => MatrixLike) | undefined;
  if (typeof originalTranspose === 'function') {
    wrapperProto.transpose = function transposeWrapped(this: MatrixLike): MatrixLike {
      const t = originalTranspose.call(this) as MatrixLike & { _datatype?: string };
      t._datatype = this._datatype;
      decorateDenseInstance(t, matrixResultPrototype(this, wrapperProto));
      return t;
    };
  }

  return wrapperProto;
}

function buildDenseConstructorArgs(argArray: unknown[], helpers: DenseHelpers): unknown[] {
  const [data, datatype] = argArray;
  if (datatype !== undefined && !isString(datatype)) {
    throw new Error(`Invalid datatype: ${datatype}`);
  }
  if (argArray.length === 0 || data === undefined) {
    return [];
  }
  if (isCompatMatrix(data, helpers.checks)) {
    const source = data as MatrixLike;
    if (source.type === 'DenseMatrix' || helpers.checks.isDenseMatrix(source)) {
      return [
        {
          data: clone(source._data),
          size: clone(source._size),
        },
      ];
    }
    return [
      {
        data: source.toArray(),
        size: source.size(),
      },
    ];
  }
  if (
    typeof data === 'object' &&
    data !== null &&
    isArray((data as { data?: unknown }).data) &&
    isArray((data as { size?: unknown }).size)
  ) {
    const block = data as { data: unknown[]; size: number[]; datatype?: string };
    validate(block.data as NestedArray<unknown>, block.size);
    return block.datatype !== undefined
      ? [{ data: block.data, size: block.size, datatype: block.datatype }]
      : [{ data: block.data, size: block.size }];
  }
  if (isArray(data)) {
    const processed = preprocessMatrixData(data, helpers.checks);
    const size = arraySize(processed as NestedArray<unknown>);
    validate(processed as NestedArray<unknown>, size);
    return [{ data: processed, size, datatype }];
  }
  throw new TypeError(`Unsupported type of data (${helpers.typeOf(data)})`);
}

/** Wraps the factory dense matrix constructor with compat guards and promotion (#1785). */
export function wrapCompatDenseMatrixClass(
  NativeDense: MatrixCtor,
  helpers: DenseHelpers,
  wrapperProto = patchCompatDenseMatrixPrototype(NativeDense)
): MatrixCtor {
  const Guarded = ownMatrixStatics(NativeDense);
  let Wrapped!: MatrixCtor;

  Wrapped = new Proxy(Guarded, {
    construct(_target, argArray: unknown[], newTarget) {
      const nativeArgs = buildDenseConstructorArgs(argArray, helpers);
      const inst = Reflect.construct(
        NativeDense,
        nativeArgs.length ? nativeArgs : [],
        newTarget
      ) as MatrixLike & Record<string, unknown>;
      const [rawData, rawDatatype] = argArray;
      if (typeof rawDatatype === 'string') {
        inst._datatype = rawDatatype;
      } else if (isCompatMatrix(rawData, helpers.checks)) {
        inst._datatype = (rawData as MatrixLike)._datatype;
      } else if (
        typeof rawData === 'object' &&
        rawData !== null &&
        typeof (rawData as { datatype?: string }).datatype === 'string'
      ) {
        inst._datatype = (rawData as { datatype: string }).datatype;
      }
      // A selected ImmutableDenseMatrix extends this constructor. Its super() call
      // must keep the derived prototype installed by Reflect.construct.
      if (newTarget.prototype === Wrapped.prototype) decorateDenseInstance(inst, wrapperProto);
      return inst;
    },
    apply() {
      throw new SyntaxError(NEW_OPERATOR_MESSAGE);
    },
  }) as MatrixCtor;

  setFunctionMetadata(Wrapped, 'name', 'DenseMatrix');
  Object.defineProperty(Wrapped, 'length', { value: 2 });
  Object.defineProperty(Wrapped, MATRIX_RESULT_PROTOTYPE, { value: wrapperProto });
  ownMatrixResults(Wrapped, NativeDense, wrapperProto, ['diagonal']);
  const nativeCreate = (NativeDense.prototype as { create: unknown }).create as (
    this: MatrixLike,
    data: unknown,
    datatype?: string
  ) => MatrixLike;
  (wrapperProto as Record<string, unknown>).create = function createWrapped(
    this: MatrixLike,
    data: unknown,
    datatype?: string
  ): unknown {
    // mathjs `reduce` skips `create` when the reduced value is a scalar (#1785).
    if (data !== null && data !== undefined && !Array.isArray(data) && typeof data !== 'object') {
      return data;
    }
    const result =
      data === undefined
        ? (new Wrapped(undefined, datatype) as MatrixLike)
        : isCompatMatrix(data, helpers.checks) ||
            (typeof data === 'object' &&
              data !== null &&
              isArray((data as { data?: unknown }).data) &&
              isArray((data as { size?: unknown }).size))
          ? (new Wrapped(data, datatype) as MatrixLike)
          : (nativeCreate.call(this, data, datatype) as MatrixLike);
    decorateDenseInstance(
      result as MatrixLike & Record<string, unknown>,
      matrixResultPrototype(this, wrapperProto)
    );
    return result;
  };
  if (
    typeof (NativeDense.prototype as { createDenseMatrix?: unknown }).createDenseMatrix ===
    'function'
  ) {
    const nativeCreateDenseMatrix = (
      NativeDense.prototype as {
        createDenseMatrix: (opts: {
          data: unknown;
          size: number[];
          datatype?: string;
        }) => MatrixLike;
      }
    ).createDenseMatrix;
    (wrapperProto as Record<string, unknown>).createDenseMatrix = function createDenseMatrixWrapped(
      this: MatrixLike,
      opts: { data: unknown; size: number[]; datatype?: string }
    ): MatrixLike {
      const result = nativeCreateDenseMatrix.call(this, opts);
      decorateDenseInstance(
        result as MatrixLike & Record<string, unknown>,
        matrixResultPrototype(this, wrapperProto)
      );
      return result;
    };
  }

  if (!Reflect.get(wrapperProto, G09_MATRIX_SUBSET_PATCHED)) {
    const g09Sample = Reflect.construct(NativeDense, [[]]) as MatrixLike & Record<string, unknown>;
    decorateDenseInstance(g09Sample, wrapperProto);
    installG09BridgeMatrixSubsetPatch(g09Sample);
    Object.defineProperty(wrapperProto, G09_MATRIX_SUBSET_PATCHED, { value: true });
  }

  (Wrapped as { fromJSON?: unknown }).fromJSON = function fromJSON(json: {
    data: unknown;
    size: number[];
    datatype?: string;
  }): MatrixLike {
    return new Wrapped(json, json.datatype) as MatrixLike;
  };

  return Wrapped;
}

/** Wraps the mathjs FibonacciHeap constructor for compat type/layout parity (#1785). */
export function wrapCompatFibonacciHeapClass(NativeFibonacci: MatrixCtor): MatrixCtor {
  function FibonacciHeap(...args: unknown[]) {
    const heap = Reflect.construct(NativeFibonacci, args, new.target);
    Reflect.deleteProperty(heap, 'type');
    Reflect.deleteProperty(heap, 'isFibonacciHeap');
    return heap;
  }
  const prototype = FibonacciHeap.prototype;
  Object.setPrototypeOf(prototype, NativeFibonacci.prototype);
  Object.assign(prototype, { type: 'FibonacciHeap', isFibonacciHeap: true });
  for (const name of ['insert', 'size', 'clear', 'isEmpty', 'extractMinimum', 'remove']) {
    Reflect.set(prototype, name, Reflect.get(NativeFibonacci.prototype, name));
  }
  const Wrapped = newOperatorGuard(FibonacciHeap);
  prototype.constructor = Wrapped;
  return Wrapped as unknown as MatrixCtor;
}

const IMMUTABLE_METHODS_ON_DENSE = [
  'subset',
  'resize',
  'reshape',
  'set',
  'swapRows',
  'min',
  'max',
] as const;

function patchCompatImmutableDensePrototype(
  NativeImmutable: MatrixCtor,
  denseWrapperProto: object,
  ImmutableCtor: MatrixCtor
): object {
  const nativeProto = NativeImmutable.prototype as Record<string, unknown>;
  const denseProto = denseWrapperProto as Record<string, unknown>;
  const immutableProto = Object.create(nativeProto) as Record<string, unknown>;
  if (typeof denseProto.get === 'function') {
    immutableProto.get = denseProto.get;
  }
  for (const key of IMMUTABLE_METHODS_ON_DENSE) {
    if (key === 'subset') continue;
    const method = nativeProto[key];
    if (typeof method === 'function') {
      immutableProto[key] = method;
    }
  }
  if (typeof nativeProto._extreme === 'function') {
    Object.defineProperty(immutableProto, '_extreme', {
      value: nativeProto._extreme,
      writable: true,
      configurable: true,
    });
  }
  const nativeToJSON = nativeProto.toJSON as () => JsonTypeTag;
  immutableProto.toJSON = function (this: MatrixLike) {
    return compatJsonTag(nativeToJSON.call(this));
  };
  ownMatrixResults(immutableProto, nativeProto, immutableProto, ['clone']);
  // These inherited methods return mutable dense matrices even on an immutable receiver.
  ownMatrixResults(immutableProto, nativeProto, denseWrapperProto, immutableDenseResultMethods);
  const denseSubset = denseProto.subset as (
    index: unknown,
    replacement?: unknown,
    defaultValue?: unknown
  ) => unknown;
  immutableProto.subset = function subsetImmutableWrapped(
    this: MatrixLike,
    index: unknown,
    replacement?: unknown,
    defaultValue?: unknown
  ): unknown {
    switch (arguments.length) {
      case 1:
        break;
      case 2:
      case 3:
        if (arguments.length >= 2 && replacement !== undefined) {
          throw new Error('Cannot invoke set subset on an Immutable Matrix instance');
        }
        break;
      default:
        throw new SyntaxError('Wrong number of arguments');
    }
    const result = denseSubset.call(this, index, replacement, defaultValue);
    if (result && typeof result === 'object' && (result as { isMatrix?: boolean }).isMatrix) {
      const m = result as MatrixLike;
      const imm = Reflect.construct(ImmutableCtor, [m.toArray(), m._datatype]) as MatrixLike &
        Record<string, unknown>;
      decorateDenseInstance(imm, immutableProto);
      return removeCompatImmutableOwnMarkers(imm);
    }
    return result;
  };
  Object.defineProperty(immutableProto, 'type', {
    value: 'ImmutableDenseMatrix',
    enumerable: true,
    writable: true,
    configurable: true,
  });
  Object.defineProperty(immutableProto, 'isImmutableDenseMatrix', {
    value: true,
    enumerable: true,
    writable: true,
    configurable: true,
  });
  return immutableProto;
}

function immutableConstructorArgs(argArray: unknown[]): unknown[] {
  const [data, datatype] = argArray;
  if (
    data &&
    typeof data === 'object' &&
    (data as { isMatrix?: boolean }).isMatrix === true &&
    !Array.isArray(data) &&
    !('data' in (data as object) && 'size' in (data as object))
  ) {
    const source = data as MatrixLike & { toArray(): unknown; size(): number[] };
    const next: unknown[] = [source.toArray()];
    if (datatype !== undefined) next.push(datatype);
    else if (source._datatype !== undefined) next.push(source._datatype);
    return next;
  }
  return argArray;
}

/** Remove native field initializers that MathJS keeps on the immutable prototype. */
export function removeCompatImmutableOwnMarkers(value: object): object {
  Reflect.deleteProperty(value, 'type');
  Reflect.deleteProperty(value, 'isImmutableDenseMatrix');
  return value;
}

/** Wraps immutable dense matrices with compat subset and iterator rules (#1785). */
export function wrapCompatImmutableDenseMatrixClass(
  NativeImmutable: MatrixCtor,
  denseWrapperProto: object
): MatrixCtor {
  const immutableProto = patchCompatImmutableDensePrototype(
    NativeImmutable,
    denseWrapperProto,
    NativeImmutable
  );
  const Guarded = ownMatrixStatics(NativeImmutable, immutableProto);
  Object.defineProperty(immutableProto, COMPAT_MATRIX_WRAPPER, {
    value: 'immutable',
    enumerable: false,
    configurable: true,
  });
  const Wrapped = new Proxy(Guarded, {
    construct(_target, argArray: unknown[], newTarget) {
      const inst: unknown = Reflect.construct(NativeImmutable, immutableConstructorArgs(argArray));
      if (typeof inst !== 'object' || inst === null) {
        throw new TypeError('ImmutableDenseMatrix constructor must return an object');
      }
      Object.setPrototypeOf(inst, newTarget.prototype);
      const [, rawDatatype] = argArray;
      if (typeof rawDatatype === 'string') {
        Reflect.set(inst, '_datatype', rawDatatype);
      }
      // MathJS exposes these immutable markers on the prototype rather than as
      // enumerable own fields. The native MathTS class declares them as fields,
      // so remove only the duplicated own markers at the compat boundary; the
      // prototype markers above remain available to guards and algorithms.
      return removeCompatImmutableOwnMarkers(inst);
    },
    apply() {
      throw new SyntaxError(NEW_OPERATOR_MESSAGE);
    },
  }) as MatrixCtor;
  Object.defineProperty(Wrapped, 'fromJSON', {
    value: (json: unknown) => new Wrapped(json),
    writable: true,
    configurable: true,
  });
  return Wrapped;
}

type IndexConstructor =
  typeof import('@danielsimonjr/mathts-functions/internal/factories').factory_compatBridge.constructors.Index;

function isBareImmutableIndexDimension(d: unknown): boolean {
  if (typeof d !== 'object' || d === null) return false;
  if (isCompatWrappedMatrix(d)) return false;
  const m = d as {
    isMatrix?: boolean;
    type?: string;
    isImmutableDenseMatrix?: boolean;
    _size?: number[];
  };
  if (m.isMatrix !== true) return false;
  if (m.type === 'ImmutableDenseMatrix' || m.isImmutableDenseMatrix === true) return true;
  return Array.isArray(m._size) && m._size.length === 1;
}

function rewrapIndexDimensions(index: { _dimensions: unknown[] }, ImmutableCtor: MatrixCtor): void {
  index._dimensions = index._dimensions.map((dim) => {
    if (isCompatWrappedMatrix(dim)) {
      const marked = dim as { type?: string; isImmutableDenseMatrix?: boolean };
      return marked.type === 'ImmutableDenseMatrix' || marked.isImmutableDenseMatrix === true
        ? removeCompatImmutableOwnMarkers(dim as object)
        : dim;
    }
    if (!isBareImmutableIndexDimension(dim)) return dim;
    const src = dim as { toArray(): unknown[]; _datatype?: string };
    return Reflect.construct(ImmutableCtor, [src.toArray(), src._datatype]);
  });
}

function deleteIndexMarkers(index: object): void {
  Reflect.deleteProperty(index, 'type');
  Reflect.deleteProperty(index, 'isIndex');
}

/**
 * Index stores {@link ImmutableDenseMatrix} dimensions from the factory closure;
 * re-wrap them with the compat instance constructors (#1785).
 */
export function wrapCompatIndexClass(
  NativeIndex: IndexConstructor,
  ImmutableDenseMatrix: MatrixCtor
): IndexConstructor {
  class Index extends NativeIndex {
    constructor(...args: unknown[]) {
      super(...args);
      deleteIndexMarkers(this);
      rewrapIndexDimensions(this, ImmutableDenseMatrix);
    }

    override clone() {
      const copy = super.clone();
      Object.setPrototypeOf(copy, Index.prototype);
      deleteIndexMarkers(copy);
      rewrapIndexDimensions(copy, ImmutableDenseMatrix);
      return copy;
    }

    override toJSON() {
      return compatJsonTag(super.toJSON());
    }

    static override create(dimensions: unknown[]) {
      return new Index(...dimensions);
    }

    static override fromJSON(json: Parameters<typeof NativeIndex.fromJSON>[0]) {
      return Index.create(json.dimensions);
    }
  }
  setFunctionMetadata(Index, 'name', 'Index');
  const Wrapped = newOperatorGuard(Index);
  const prototype = Index.prototype;
  const { clone, toJSON } = prototype;
  Reflect.deleteProperty(prototype, 'clone');
  Reflect.deleteProperty(prototype, 'toJSON');
  prototype.constructor = Wrapped;
  for (const [name, value] of [
    ['type', 'Index'],
    ['isIndex', true],
    ['clone', clone],
    ...[
      'size',
      'max',
      'min',
      'forEach',
      'dimension',
      'isObjectProperty',
      'getObjectProperty',
      'isScalar',
      'toArray',
      'valueOf',
      'toString',
    ].map((key) => [key, Reflect.get(NativeIndex.prototype, key)] as const),
    ['toJSON', toJSON],
  ] as const) {
    Object.defineProperty(prototype, name, {
      value,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }
  return Wrapped;
}

const freshMatrixChecks: MatrixChecks = {
  isMatrix: (value: unknown): boolean =>
    typeof value === 'object' &&
    value !== null &&
    (value as { isMatrix?: boolean }).isMatrix === true,
  isDenseMatrix: (value: unknown): boolean =>
    typeof value === 'object' &&
    value !== null &&
    (value as { isDenseMatrix?: boolean }).isDenseMatrix === true,
  isSparseMatrix: (value: unknown): boolean =>
    typeof value === 'object' &&
    value !== null &&
    (value as { isSparseMatrix?: boolean }).isSparseMatrix === true,
};

/** A Matrix interface that belongs to one `create()` call, not the named export. */
export function createFreshCompatMatrixClass(): ReturnType<typeof createCompatMatrixClass> {
  return createCompatMatrixClass(freshMatrixChecks);
}

/** Builds wrapped matrix constructors for `create(all)` export wiring (#1785). */
export function buildCompatMatrixWrappers<T extends Record<string, MatrixCtor>>(
  checks: MatrixChecks,
  constructors: T,
  bignumber: SparseBignumberFn
): {
  Matrix: ReturnType<typeof createCompatMatrixClass>;
  DenseMatrix: MatrixCtor;
  SparseMatrix: MatrixCtor;
  ImmutableDenseMatrix: MatrixCtor;
  FibonacciHeap: MatrixCtor;
} {
  const Matrix = createCompatMatrixClass(checks);
  bindCompatMatrixInterface(Matrix);
  const helpers: DenseHelpers = {
    checks,
    typeOf: typeName,
  };
  const denseWrapperProto = patchCompatDenseMatrixPrototype(constructors.DenseMatrix as MatrixCtor);
  const DenseMatrix = wrapCompatDenseMatrixClass(
    constructors.DenseMatrix as MatrixCtor,
    helpers,
    denseWrapperProto
  );
  const SparseMatrix = wrapCompatSparseMatrixClass(
    constructors.SparseMatrix as Parameters<typeof wrapCompatSparseMatrixClass>[0],
    bignumber
  ) as unknown as MatrixCtor;
  const ImmutableDenseMatrix = wrapCompatImmutableDenseMatrixClass(
    constructors.ImmutableDenseMatrix as MatrixCtor,
    denseWrapperProto
  );
  const FibonacciHeap = wrapCompatFibonacciHeapClass(constructors.FibonacciHeap as MatrixCtor);
  return {
    Matrix,
    DenseMatrix,
    SparseMatrix,
    ImmutableDenseMatrix,
    FibonacciHeap,
  };
}
