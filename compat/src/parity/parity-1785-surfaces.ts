/**
 * mathjs 15.3.0 matrix/statistics surface adapters for #1785 (compat-only).
 */

import { BigNumber as NativeBigNumber, isBigNumber, isFraction } from '@danielsimonjr/mathts-core';
import { factory_compatBridge } from '@danielsimonjr/mathts-functions/internal/factories';
import {
  deepMapArray,
  DimensionError,
  flatten,
  isIndex,
  type Index,
} from '@danielsimonjr/mathts-core/internal';
import { createDefaultCompatRegistry } from '../dispatch/compat-dispatch-registry.js';
import { withCompatErrors } from '../errors/error-mapping.js';
import { defineLazyTypedSurface } from '../function-metadata.js';
import { callbackTyped, typedElementCallback } from '../errors/matrix-callback-errors.js';
import { isCompatFractionValue, compatFractionClass } from '../fraction/fraction-class.js';
import {
  inheritMatrixDatatype,
  promoteToCompatMatrix,
  type CompatMatrixCtors,
} from '../matrix/compat-matrix-promotion.js';
import { isFactoryOwnedPrototype } from '../matrix/compat-matrix-ownership.js';

type MatrixLike = {
  isMatrix?: boolean;
  storage?: () => string;
  toArray: () => unknown;
  size?: () => number[];
};

function isMatrixValue(value: unknown): value is MatrixLike {
  return typeof value === 'object' && value !== null && (value as MatrixLike).isMatrix === true;
}

type MapCall = (...args: unknown[]) => unknown;

type SparseMapResult = Parameters<typeof factory_compatBridge.createMapWithSparseResult>[0];
const emptySparseMapResult: SparseMapResult = (source, size) => {
  const sparse = source as typeof source & {
    createSparseMatrix?(data: Record<string, unknown>): typeof source & {
      toJSON(): { size: number[]; values: unknown[]; ptr: number[] };
    };
  };
  if (typeof sparse.createSparseMatrix !== 'function') return;
  const result = sparse.createSparseMatrix({
    values: [],
    index: [],
    ptr: new Array(size[1] + 1).fill(0),
    size: size.slice(),
  });
  const toJSON = result.toJSON;
  Object.defineProperty(result, 'toJSON', {
    configurable: true,
    writable: true,
    value(this: typeof result) {
      const json = toJSON.call(this);
      // MathJS reports a compact empty pointer for the original result.
      if (json.values.length === 0 && json.size.every((length, axis) => length === size[axis])) {
        json.ptr = [0];
      }
      return json;
    },
  });
  return result;
};

let sparseResultMap: MapCall | undefined;
function compatMapImplementation(): MapCall {
  return (sparseResultMap ??= factory_compatBridge.createMapWithSparseResult(
    emptySparseMapResult
  ) as MapCall);
}

/** Expose MathJS map dispatch and adapt native callback errors and jagged arrays. */
export function createCompatMap(nativeMap: MapCall): MapCall {
  const wrapped = (...args: unknown[]): unknown => {
    try {
      const [value, callback] = args;
      if (
        args.length === 2 &&
        Array.isArray(value) &&
        Array.isArray(value[0]) &&
        value[0].length === 0 &&
        typeof callback === 'function' &&
        callbackTyped.isTypedFunction(callback)
      ) {
        return deepMapArray(value, typedElementCallback(callback as MapCall, false));
      }
      return args.length < 3 ? nativeMap(...args) : compatMapImplementation()(...args);
    } catch (err) {
      if (err instanceof TypeError && err.message.includes('AnyFunction map')) {
        throw new TypeError(err.message.replaceAll('AnyFunction map', 'Function map'));
      }
      throw err;
    }
  };
  const unary = (value: unknown, callback: unknown) => wrapped(value, callback);
  let typed: object | undefined;
  defineLazyTypedSurface(
    wrapped,
    () =>
      (typed ??= (
        createDefaultCompatRegistry() as (
          name: string,
          signatures: Record<string, MapCall>
        ) => object
      )('map', {
        // Keep the native rest handlers, which accept a packed array of trailing arguments.
        ...(compatMapImplementation() as MapCall & { signatures: Record<string, MapCall> })
          .signatures,
        'Array,function': unary,
        'Matrix,function': unary,
      }))
  );
  return wrapped;
}

function densifyMatrixFromResult(
  result: unknown,
  matrixFn: (data: unknown, storage?: 'dense') => unknown,
  ctors: CompatMatrixCtors
): unknown {
  if (!isMatrixValue(result)) return result;
  if (result.storage?.() === 'sparse') {
    const dense = matrixFn(result.toArray());
    return promoteToCompatMatrix(dense, ctors);
  }
  const promoted = promoteToCompatMatrix(result, ctors);
  if (typeof promoted !== 'object' || promoted === null) return promoted;
  const prototype = Object.getPrototypeOf(promoted);
  if (typeof prototype === 'object' && prototype !== null && isFactoryOwnedPrototype(prototype)) {
    return promoted;
  }
  const data = (promoted as { toArray?: () => unknown }).toArray?.();
  // A single array argument takes the ownership factory. A storage argument stays on the bridge.
  return data === undefined ? promoted : matrixFn(data);
}

/** Sparse row/column builders return dense matrices in mathjs 15.3.0 (#1785). */
export function createCompatMatrixFromRows(
  native: (...args: unknown[]) => unknown,
  matrixFn: (data: unknown, storage?: 'dense') => unknown,
  ctors: CompatMatrixCtors
): (...args: unknown[]) => unknown {
  return (...args: unknown[]): unknown => {
    const result = native(...args);
    if (Array.isArray(result)) return result;
    return densifyMatrixFromResult(result, matrixFn, ctors);
  };
}

/** The MathJS matrix generator stores newly visited rows at the head of each column. */
function orderGeneratedSparseColumns(value: MatrixLike): void {
  const { _ptr, _index, _values } = value as MatrixLike & {
    _ptr: number[];
    _index: number[];
    _values: unknown[] | null;
  };
  if (!_values) return;
  for (let column = 0; column < _ptr.length - 1; column++) {
    let left = _ptr[column];
    let right = _ptr[column + 1] - 1;
    while (left < right) {
      [_index[left], _index[right]] = [_index[right], _index[left]];
      [_values[left], _values[right]] = [_values[right], _values[left]];
      left++;
      right--;
    }
  }
}

/** Promote `matrixFromFunction` results so iterators match mathjs DenseMatrix (#1785). */
export function createCompatMatrixFromFunction(
  native: (...args: unknown[]) => unknown,
  ctors: CompatMatrixCtors
): (...args: unknown[]) => unknown {
  return (...args: unknown[]): unknown => {
    const result = promoteToCompatMatrix(inheritMatrixDatatype(native(...args), args), ctors);
    if (isMatrixValue(result) && result.storage?.() === 'sparse') {
      orderGeneratedSparseColumns(result);
    }
    return result;
  };
}

function stripTinySparseZeros(arr: unknown[][]): unknown[][] {
  return arr.map((row) =>
    row.map((cell) => {
      if (typeof cell === 'number' && Math.abs(cell) < 1e-14) return 0;
      return cell;
    })
  );
}

/** Rebuild sparse rotation matrices without IEEE dust in CSC storage (#1785). */
export function normalizeCompatRotationMatrix(
  value: unknown,
  matrixFn: (...args: unknown[]) => unknown,
  promote: (v: unknown) => unknown
): unknown {
  if (!isMatrixValue(value) || value.storage?.() !== 'sparse') {
    return promote(value);
  }
  const data = stripTinySparseZeros(value.toArray() as unknown[][]);
  return promote(matrixFn(data, 'sparse'));
}

/** mathjs reshape errors and BigNumber array promotion (#1785). */
export function createCompatReshape(
  native: (...args: unknown[]) => unknown,
  BigNumberClass: new (value: string | number) => unknown
): (...args: unknown[]) => unknown {
  const reshape = (...args: unknown[]): unknown => {
    if (isMatrixValue(args[0]) && args[0].constructor?.name === 'Matrix') {
      if (args.length === 2 && (Array.isArray(args[1]) || isMatrixValue(args[1]))) {
        throw new Error('Cannot invoke reshape on a Matrix interface');
      }
      // The native dispatcher excludes abstract matrices. Its Array signature validates
      // the dimensions and arity under the same rules as the MathJS Matrix signature.
      return native([], ...args.slice(1));
    }
    const normalizeInput = (x: unknown): unknown => {
      if (!Array.isArray(x)) return x;
      let hasBn = false;
      const walk = (entry: unknown): void => {
        if (Array.isArray(entry)) entry.forEach(walk);
        else if (isBigNumber(entry)) hasBn = true;
      };
      walk(x);
      if (!hasBn) return x;
      const mapBn = (entry: unknown): unknown =>
        Array.isArray(entry)
          ? entry.map(mapBn)
          : isBigNumber(entry)
            ? new BigNumberClass((entry as { toString(): string }).toString())
            : entry;
      return mapBn(x);
    };
    let exactMinusOne = 0;
    const normalizeSizes = (sizes: unknown): unknown => {
      if (Array.isArray(sizes)) {
        return sizes.map((dim) => {
          if (isBigNumber(dim) || (dim && typeof dim === 'object' && 'isBigNumber' in dim)) {
            const text = (dim as { toString(): string }).toString();
            if (text === '-1') exactMinusOne++;
            return Number(text);
          }
          return dim;
        });
      }
      if (
        typeof sizes === 'object' &&
        sizes !== null &&
        (sizes as { isMatrix?: boolean }).isMatrix === true &&
        typeof (sizes as { toArray?: () => unknown }).toArray === 'function'
      ) {
        const arr = (sizes as { toArray(): unknown[] }).toArray();
        return normalizeSizes(arr);
      }
      return sizes;
    };
    const callArgs = args.map((a, i) => {
      if (i === 0) return normalizeInput(a);
      if (i === 1) return normalizeSizes(a);
      return a;
    });
    const [input, dimensions] = callArgs;
    if (
      args.length === 2 &&
      exactMinusOne === 1 &&
      Array.isArray(dimensions) &&
      dimensions.filter((dim) => dim === -1).length === 1 &&
      dimensions.every((dim) => dim === -1 || (Number.isInteger(dim) && dim > 0))
    ) {
      // MathJS only infers a dimension for the primitive number -1.
      const matrix = isMatrixValue(input) ? input : undefined;
      if (matrix?.storage?.() === 'sparse') {
        throw new TypeError(
          `Invalid size, must contain positive integers or -1 (size: [${dimensions.join(', ')}])`
        );
      }
      const elementCount = Array.isArray(input)
        ? flatten(input).length
        : matrix?.size?.().reduce((size, dim) => size * dim, 1);
      if (elementCount !== undefined) {
        throw new DimensionError(
          dimensions.reduce((size, dim) => size * dim, 1),
          elementCount,
          '!='
        );
      }
    }
    try {
      return native(...callArgs);
    } catch (err) {
      if (err instanceof TypeError) {
        const msg = err.message;
        if (msg.includes('Invalid size for dimension')) {
          if (msg.includes('no number') || callArgs.some((a) => a === null || a === undefined)) {
            throw new TypeError('Cannot convert "undefined" to a number');
          }
        }
      }
      throw err;
    }
  };
  const signature = withCompatErrors((value: unknown, dimensions: unknown) =>
    reshape(value, dimensions)
  );
  return Object.assign(reshape, {
    signatures: { 'Matrix,Array': signature, 'Array,Array': signature },
  });
}

type InstanceBigNumberCtor = new (value: string | number) => unknown;

function isInstanceBigNumber(
  value: unknown,
  BigNumberClass: InstanceBigNumberCtor
): value is InstanceType<InstanceBigNumberCtor> {
  return typeof value === 'object' && value !== null && value instanceof BigNumberClass;
}

function isBigNumberLike(
  value: unknown,
  BigNumberClass: InstanceBigNumberCtor
): value is InstanceType<InstanceBigNumberCtor> | NativeBigNumber {
  return (
    value instanceof NativeBigNumber ||
    isInstanceBigNumber(value, BigNumberClass) ||
    isBigNumber(value)
  );
}

function toNativeBigNumber(
  value: unknown,
  BigNumberClass: InstanceBigNumberCtor
): NativeBigNumber | unknown {
  if (value instanceof NativeBigNumber) return value;
  if (isBigNumberLike(value, BigNumberClass)) {
    return new NativeBigNumber((value as { toString(): string }).toString());
  }
  return value;
}

/**
 * Instance BigNumber is not always typed as `BigNumber`; fix boolean `includeEnd`
 * arity and promote number/ Fraction endpoints for mathjs `range` (#1785).
 */
function coerceRangeEndpoint(
  value: unknown,
  BigNumberClass: InstanceBigNumberCtor,
  toFraction: (value: unknown) => unknown
): unknown {
  if (isInstanceBigNumber(value, BigNumberClass)) {
    return new NativeBigNumber((value as { toString(): string }).toString());
  }
  if (typeof value === 'number') return toFraction(value);
  if (isCompatFractionValue(value) || isFraction(value)) return value;
  return value;
}

/** Typed-function dispatch for `range` with BigNumber endpoints and `includeEnd` (#1785). */
export function createCompatRangeDispatch(
  native: (...args: unknown[]) => unknown,
  BigNumberClass: InstanceBigNumberCtor,
  toFraction: (value: unknown) => unknown,
  loopDeps?: RangeLoopDeps
): (...args: unknown[]) => unknown {
  return (...args: unknown[]): unknown => {
    const [first] = args;
    if (args.length === 1) {
      if (isCompatFractionValue(first) || isFraction(first)) {
        throw new TypeError(
          'Too few arguments in function range (expected: Fraction or bigint or number or string or boolean or BigNumber, index: 1)'
        );
      }
      if (isBigNumberLike(first, BigNumberClass)) {
        throw new TypeError(
          'Too few arguments in function range (expected: BigNumber or number or bigint or Fraction or string or boolean, index: 1)'
        );
      }
    }
    const coerced = args.map((entry) => {
      if (typeof entry === 'boolean') return entry;
      if (isInstanceBigNumber(entry, BigNumberClass)) {
        return new NativeBigNumber((entry as { toString(): string }).toString());
      }
      return entry;
    });
    const last = coerced[coerced.length - 1];
    if (typeof last === 'boolean') {
      const includeEnd = last;
      const head = coerced.slice(0, -1).map((entry) => toNativeBigNumber(entry, BigNumberClass));
      if (head.length >= 2 && head.every((x) => isBigNumberLike(x, BigNumberClass))) {
        const nativeHead = head.map((x) => toNativeBigNumber(x, BigNumberClass));
        if (head.length === 2) {
          const result = native(nativeHead[0], nativeHead[1], new NativeBigNumber(1), includeEnd);
          if (includeEnd && loopDeps) {
            const toArr = (value: unknown): unknown[] => {
              if (typeof value === 'object' && value !== null) {
                const boxed = value as { isMatrix?: boolean; toArray?: () => unknown[] };
                if (boxed.isMatrix && typeof boxed.toArray === 'function') {
                  return boxed.toArray();
                }
              }
              return Array.isArray(value) ? value : [];
            };
            const arr = toArr(result);
            const endText = String(nativeHead[1]);
            const lastText = arr.length > 0 ? String(arr[arr.length - 1]) : '';
            if (lastText !== endText) {
              return loopDeps.matrixOut([...arr, nativeHead[1]]);
            }
          }
          return result;
        }
        return native(...nativeHead, includeEnd);
      }
    }
    const hasFraction = (entry: unknown): boolean =>
      isCompatFractionValue(entry) || isFraction(entry);
    if (coerced.some(hasFraction)) {
      let params: unknown[] = coerced.filter((entry) => typeof entry !== 'boolean');
      let includeEnd = false;
      if (typeof coerced[coerced.length - 1] === 'boolean') {
        includeEnd = coerced[coerced.length - 1] as boolean;
        params = coerced.slice(0, -1).filter((entry) => typeof entry !== 'boolean');
      }
      const promoted = params.map((entry) =>
        coerceRangeEndpoint(entry, BigNumberClass, toFraction)
      );
      if (promoted.length === 2) {
        promoted.push(new compatFractionClass(1));
      }
      if (loopDeps) {
        return buildCompatRangeArray(promoted, includeEnd, loopDeps);
      }
      return includeEnd ? native(...promoted, includeEnd) : native(...promoted);
    }
    return native(...coerced);
  };
}

/** `concat` accepts a BigNumber axis index like mathjs 15.3.0 (#1785). */
export function createCompatConcat(
  native: (...args: unknown[]) => unknown
): (...args: unknown[]) => unknown {
  return (...args: unknown[]): unknown => {
    if (args.length === 0) return native(...args);
    const last = args[args.length - 1];
    if (
      isBigNumber(last) ||
      (typeof last === 'object' &&
        last !== null &&
        ((last as { isBigNumber?: boolean; type?: string }).isBigNumber === true ||
          (last as { type?: string }).type === 'BigNumber'))
    ) {
      const dim = Number((last as { toString(): string }).toString());
      return native(...args.slice(0, -1), dim);
    }
    return native(...args);
  };
}

/** When `defaultValue` is omitted, do not forward `undefined` to `subset` (#1785). */
export function forwardSubsetArgs(
  subset: (...args: unknown[]) => unknown,
  ...callArgs: unknown[]
): unknown {
  switch (callArgs.length) {
    case 1:
      return subset(callArgs[0]);
    case 2:
      return subset(callArgs[0], callArgs[1]);
    case 3:
      return subset(callArgs[0], callArgs[1], callArgs[2]);
    case 4:
      return subset(callArgs[0], callArgs[1], callArgs[2], callArgs[3]);
    default:
      return subset(...callArgs);
  }
}

/** Runtime methods and optional scalar dimensions on a subset index. */
export type RuntimeIndex = Index & {
  isScalar(): boolean;
  size(): number[];
  _dimensions?: number[];
};

/** Check both subset methods before using a branded index. */
export function isRuntimeIndex(value: unknown): value is RuntimeIndex {
  return (
    isIndex(value) &&
    'isScalar' in value &&
    typeof value.isScalar === 'function' &&
    'size' in value &&
    typeof value.size === 'function'
  );
}

/** Adjusts subset GET results for legacy vs modern matrix scalar promotion (#1785). */
export function applyCompatLegacySubsetGet(
  result: unknown,
  index: unknown,
  legacySubset: boolean,
  matrixFromScalar: (value: unknown) => unknown
): unknown {
  if (!legacySubset && isRuntimeIndex(index)) {
    if (!index.isScalar()) {
      const scalar = result === null || typeof result !== 'object';
      const matrixScalar =
        scalar &&
        (typeof result === 'number' ||
          typeof result === 'bigint' ||
          isBigNumber(result) ||
          (typeof result === 'object' && result !== null && 'isBigNumber' in (result as object)));
      if (matrixScalar) {
        return matrixFromScalar(result);
      }
    }
  }
  if (legacySubset && isRuntimeIndex(index)) {
    if (index.size().every((n) => n === 1)) {
      if (
        typeof result === 'object' &&
        result !== null &&
        (result as { isMatrix?: boolean }).isMatrix === true
      ) {
        const data = (result as { toArray(): unknown }).toArray();
        if (Array.isArray(data)) {
          if (data.length === 1 && Array.isArray(data[0]) && data[0].length === 1) {
            return data[0][0];
          }
          if (data.length === 1 && !Array.isArray(data[0])) {
            return data[0];
          }
        }
      }
    }
  }
  return result;
}

function isScalarIndexDimension(dim: unknown): boolean {
  return typeof dim === 'number' || typeof dim === 'bigint';
}

function toFlatVectorData(data: unknown): unknown[] | null {
  if (!Array.isArray(data) || data.length === 0) return null;
  if (!Array.isArray(data[0])) return data;
  if (data.length === 1 && Array.isArray(data[0])) return data[0] as unknown[];
  if (data.every((row) => Array.isArray(row) && row.length === 1)) {
    return data.map((row) => (row as unknown[])[0]);
  }
  return null;
}

/** Match mathjs 15.3.0 `subset` GET matrix shapes for legacy vs modern (#1785). */
export function applySubsetGetMatrixShape(
  result: unknown,
  index: unknown,
  legacy: boolean,
  matrix: (data: unknown) => unknown
): unknown {
  if (!isRuntimeIndex(index)) return result;
  const sizes = index.size();
  if (
    typeof result === 'object' &&
    result !== null &&
    (result as MatrixLike).isMatrix === true &&
    typeof (result as MatrixLike).size === 'function'
  ) {
    const resultSize = ((result as MatrixLike).size as () => number[]).call(result);
    if (
      resultSize.length === sizes.length &&
      resultSize.every((dim: number, i: number) => dim === sizes[i])
    ) {
      return result;
    }
  }
  const dims = (index as { _dimensions?: unknown[] })._dimensions;
  const raw =
    typeof result === 'object' && result !== null && (result as MatrixLike).isMatrix
      ? (result as MatrixLike).toArray()
      : result;
  const flat = toFlatVectorData(raw);
  if (!flat || sizes.length !== 2 || !Array.isArray(dims)) {
    return result;
  }
  if (legacy) {
    if (sizes[0] === 1 && sizes[1] > 1 && isScalarIndexDimension(dims[0])) {
      return matrix([flat]);
    }
    if (sizes[0] > 1 && sizes[1] === 1 && isScalarIndexDimension(dims[1])) {
      return matrix(flat.map((value) => [value]));
    }
    return result;
  }
  if (sizes[0] === 1 && sizes[1] > 1 && isScalarIndexDimension(dims[0])) {
    return matrix(flat);
  }
  if (sizes[0] > 1 && sizes[1] === 1 && isScalarIndexDimension(dims[1])) {
    return matrix(flat);
  }
  return result;
}

type RangeLoopDeps = {
  add: (a: unknown, b: unknown) => unknown;
  smaller: (a: unknown, b: unknown) => boolean;
  smallerEq: (a: unknown, b: unknown) => boolean;
  larger: (a: unknown, b: unknown) => boolean;
  largerEq: (a: unknown, b: unknown) => boolean;
  isPositive: (x: unknown) => boolean;
  isZero: (x: unknown) => boolean;
  matrixOut: (values: unknown[]) => unknown;
};

function buildCompatRangeArray(
  params: unknown[],
  includeEnd: boolean,
  deps: RangeLoopDeps
): unknown {
  const head = params.slice();
  while (head.length < 3) {
    head.push(1);
  }
  const [start, end, step] = head;
  const stepZero =
    isCompatFractionValue(step) || isFraction(step)
      ? Number((step as { valueOf(): number }).valueOf()) === 0
      : deps.isZero(step);
  if (stepZero) {
    throw new Error('Step must be non-zero');
  }
  const stepPositive =
    isCompatFractionValue(step) || isFraction(step)
      ? Number((step as { valueOf(): number }).valueOf()) > 0
      : deps.isPositive(step);
  const ongoing = stepPositive
    ? includeEnd
      ? (x: unknown, y: unknown) => deps.smallerEq(x, y)
      : (x: unknown, y: unknown) => deps.smaller(x, y)
    : includeEnd
      ? (x: unknown, y: unknown) => deps.largerEq(x, y)
      : (x: unknown, y: unknown) => deps.larger(x, y);
  const array: unknown[] = [];
  let value = start;
  while (ongoing(value, end)) {
    array.push(value);
    value = deps.add(value, step);
  }
  return deps.matrixOut(array);
}

/** Throw mathjs's range error when a BigNumber step is zero (#1785). */
export function guardCompatRangeZeroStep(
  native: (...args: unknown[]) => unknown
): (...args: unknown[]) => unknown {
  return (...args: unknown[]): unknown => {
    if (args.length >= 3 && isBigNumber(args[2])) {
      const step = args[2] as { isZero(): boolean };
      if (step.isZero()) {
        throw new Error('Step must be non-zero');
      }
    }
    return native(...args);
  };
}
