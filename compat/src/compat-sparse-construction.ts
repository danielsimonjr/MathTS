import {
  compatMatrixKind,
  ownCompatMatrixResult,
  withMatrixOwnership,
} from './compat-matrix-ownership.js';
import { withSparseBignumber } from './compat-sparse-matrix.js';
import { nearlyEqual } from '@danielsimonjr/mathts-core/internal';
import type { MathJSConfig } from './config-types.js';
import {
  DenseMatrix as NativeDenseMatrix,
  SparseMatrix as NativeSparseMatrix,
} from '@danielsimonjr/mathts-matrix';
import type { factory_compatBridge } from '@danielsimonjr/mathts-functions';
import {
  arityDescriptor,
  getMatrixProperty,
  namedMatrixTarget,
  NEW_OPERATOR_MESSAGE,
} from './constructors-without-new.js';
import { sparseSwapRows } from './mathjs-linalg/sparse-swap-rows.js';
import { setFunctionMetadata } from './function-metadata.js';
import { instanceSymbols } from './instance-symbols.js';

type ReadTolerances = () => Pick<MathJSConfig, 'relTol' | 'absTol'>;

function filterSparseNumberZeros(data: unknown[], readTolerances: ReadTolerances): unknown[] {
  const { relTol, absTol } = readTolerances();
  const filterCell = (cell: unknown): unknown =>
    typeof cell === 'number' && nearlyEqual(cell, 0, relTol, absTol) ? 0 : cell;
  return data.map((row) => (Array.isArray(row) ? row.map(filterCell) : filterCell(row)));
}

function prepareSparseData(
  args: unknown[],
  datatype: unknown,
  readTolerances: ReadTolerances
): void {
  if (Array.isArray(args[0]) && (datatype === undefined || datatype === 'number')) {
    args[0] = filterSparseNumberZeros(args[0], readTolerances);
  }
}

/** Apply tolerance only when callers explicitly construct a sparse matrix from numeric data. */
export function withSparseFactoryTolerance<T extends (...args: never[]) => unknown>(
  factory: T,
  readTolerances: ReadTolerances,
  matrixFormatArgument: boolean,
  owners: { DenseMatrix: object; SparseMatrix: object }
): T {
  return new Proxy(factory, {
    apply(target, receiver, args: unknown[]) {
      if (matrixFormatArgument ? args.length <= 3 && args[1] === 'sparse' : args.length <= 2) {
        prepareSparseData(args, args[matrixFormatArgument ? 2 : 1], readTolerances);
      }
      const result = Reflect.apply(target, receiver, args);
      if (result === args[0]) return result;
      const kind = compatMatrixKind(result);
      return kind === 'dense' || kind === 'sparse'
        ? ownCompatMatrixResult(result, kind === 'dense' ? owners.DenseMatrix : owners.SparseMatrix)
        : result;
    },
  });
}

/** Keep the supplied instance's tolerance on its public SparseMatrix constructor. */
export function withSparseConstructorTolerance<T extends new (...args: never[]) => unknown>(
  ctor: T,
  readTolerances: ReadTolerances,
  convert?: (value: unknown) => unknown,
  useBase = false,
  matrix?: new () => object
): T {
  return withMatrixOwnership(
    ctor,
    (target, args, newTarget) => {
      if (args.length <= 2) prepareSparseData(args, args[1], readTolerances);
      return withSparseBignumber(convert, () => Reflect.construct(target, args, newTarget));
    },
    useBase,
    matrix
  );
}

type BridgeSparseConstructor = typeof factory_compatBridge.constructors.SparseMatrix;
type BridgeDenseMatrix = InstanceType<typeof factory_compatBridge.constructors.DenseMatrix>;
type DenseInput = NativeDenseMatrix | BridgeDenseMatrix;

type SparseColumnStorage = {
  values?: unknown[] | null;
  index: number[];
  ptr: number[];
  size: number[];
  datatype?: string;
};

function isSparseColumnStorage(data: unknown): data is SparseColumnStorage {
  if (data === null || typeof data !== 'object') return false;
  const { index, ptr, size } = data as Partial<SparseColumnStorage>;
  return Array.isArray(index) && Array.isArray(ptr) && Array.isArray(size);
}

/** Constructor overloads of the package-level SparseMatrix export. */
export type NamedSparseMatrix = typeof NativeSparseMatrix &
  (new (
    data?:
      | unknown[]
      | BridgeDenseMatrix
      | NativeDenseMatrix
      | InstanceType<BridgeSparseConstructor>
      | SparseColumnStorage
      | null
      | false,
    datatype?: string
  ) => InstanceType<BridgeSparseConstructor>) & {
    _swapRows: typeof sparseSwapRows;
    _forEachRow(
      j: number,
      values: unknown[] | null | undefined,
      index: number[],
      ptr: number[],
      callback: (row: number, value: unknown) => void
    ): void;
    fromJSON(
      json: SparseColumnStorage & { mathjs?: 'SparseMatrix' }
    ): InstanceType<BridgeSparseConstructor>;
    fromDense(dense: DenseInput, dropTolerance?: number): NativeSparseMatrix;
  };

/** Build the named SparseMatrix with MathJS inputs and the native CSR overload and statics. */
export function createNamedSparseMatrix(readTolerances: ReadTolerances): NamedSparseMatrix {
  const CompatSparse = withSparseConstructorTolerance(instanceSymbols.SparseMatrix, readTolerances);
  function fromDense(dense: DenseInput, dropTolerance?: number): NativeSparseMatrix {
    if (dense instanceof NativeDenseMatrix)
      return NativeSparseMatrix.fromDense(dense, dropTolerance);
    const shape = dense.size();
    const native = shape.includes(0)
      ? new NativeDenseMatrix(shape.length === 1 ? 1 : shape[0], shape.at(-1) ?? 0)
      : new NativeDenseMatrix(dense.toArray() as number[] | number[][]);
    return NativeSparseMatrix.fromDense(native, dropTolerance);
  }

  const fromJSON = (
    json: SparseColumnStorage | Parameters<typeof NativeSparseMatrix.fromJSON>[0]
  ) =>
    'mathts' in json && json.mathts === 'SparseMatrix'
      ? NativeSparseMatrix.fromJSON(json)
      : ownCompatMatrixResult(
          (
            instanceSymbols.SparseMatrix as unknown as {
              fromJSON(value: unknown): unknown;
            }
          ).fromJSON(json),
          named
        );
  const constructOwned = (args: unknown[]) =>
    ownCompatMatrixResult(Reflect.construct(CompatSparse, args), named) as object;
  const sparseTarget = namedMatrixTarget(NativeSparseMatrix, true);
  const mathjsSparseArgs = (args: unknown[]): unknown[] | undefined => {
    const [data, datatype] = args;
    if (data === undefined || data === null || data === false) return [undefined, datatype];
    if (data instanceof NativeDenseMatrix) {
      const values = data.shape.length === 1 ? data.toFlatArray() : data.toArray();
      const filtered =
        datatype === undefined || datatype === 'number'
          ? filterSparseNumberZeros(values, readTolerances)
          : values;
      return [{ data: filtered, size: [...data.shape] }, datatype];
    }
    if (
      (args.length === 1 && typeof data === 'number') ||
      Array.isArray(data) ||
      compatMatrixKind(data) === 'sparse' ||
      data instanceof instanceSymbols.DenseMatrix ||
      isSparseColumnStorage(data) ||
      (typeof data === 'object' && data !== null && 'data' in data && 'size' in data)
    ) {
      return args;
    }
    return undefined;
  };
  const named: typeof NativeSparseMatrix = new Proxy<typeof NativeSparseMatrix>(sparseTarget, {
    construct(target, args: unknown[], newTarget) {
      const prepared = mathjsSparseArgs(args);
      if (prepared) {
        // A subclass keeps its own prototype. The named export's instances use
        // the owned result prototype pinned onto this constructor below.
        return newTarget.prototype === target.prototype
          ? constructOwned(prepared)
          : (Reflect.construct(CompatSparse, prepared, newTarget) as object);
      }
      const subclass = newTarget.prototype !== target.prototype;
      return Reflect.construct(NativeSparseMatrix, args, subclass ? newTarget : NativeSparseMatrix);
    },
    apply() {
      throw new SyntaxError(NEW_OPERATOR_MESSAGE);
    },
    getOwnPropertyDescriptor: arityDescriptor,
    get(target, key, receiver) {
      if (key === 'fromJSON') return fromJSON;
      if (key === 'fromDense') return fromDense;
      return getMatrixProperty(target, key, receiver, named);
    },
  });
  // `ownCompatMatrixResult` installs this object. The shell from
  // `namedMatrixTarget` is a different object, so without this pin
  // `Object.getPrototypeOf(new SparseMatrix(...))` is not `SparseMatrix.prototype`.
  Object.defineProperty(sparseTarget, 'prototype', {
    value: Object.getPrototypeOf(constructOwned([[1]])),
    writable: true,
    enumerable: false,
    configurable: false,
  });
  function forEachRow(
    j: number,
    values: unknown[] | null | undefined,
    index: number[],
    ptr: number[],
    callback: (row: number, value: unknown) => void
  ): void {
    // Structural columns have no value to pass to a callback at an occupied position.
    if (values == null && ptr[j] < ptr[j + 1]) {
      const k = ptr[j];
      callback(index[k], values![k]);
      return;
    }
    instanceSymbols.SparseMatrix._forEachRow(j, values ?? [], index, ptr, callback);
  }
  Object.defineProperties(named, {
    _swapRows: {
      value: setFunctionMetadata(sparseSwapRows.bind(undefined), 'name', ''),
      configurable: true,
      enumerable: true,
      writable: true,
    },
    _forEachRow: {
      value: setFunctionMetadata(forEachRow, 'name', ''),
      configurable: true,
      enumerable: true,
      writable: true,
    },
  });
  return named as NamedSparseMatrix;
}
