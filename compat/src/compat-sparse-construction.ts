import { nearlyEqual } from '@danielsimonjr/mathts-core/internal';
import type { MathJSConfig } from './config-types.js';
import {
  DenseMatrix as NativeDenseMatrix,
  SparseMatrix as NativeSparseMatrix,
} from '@danielsimonjr/mathts-matrix';
import type { factory_compatBridge } from '@danielsimonjr/mathts-functions';
import { NEW_OPERATOR_MESSAGE } from './constructors-without-new.js';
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
  matrixFormatArgument = false
): T {
  return new Proxy(factory, {
    apply(target, receiver, args: unknown[]) {
      if (matrixFormatArgument ? args.length <= 3 && args[1] === 'sparse' : args.length <= 2) {
        prepareSparseData(args, args[matrixFormatArgument ? 2 : 1], readTolerances);
      }
      return Reflect.apply(target, receiver, args);
    },
  });
}

/** Keep the supplied instance's tolerance on its public SparseMatrix constructor. */
export function withSparseConstructorTolerance<T extends new (...args: never[]) => unknown>(
  ctor: T,
  readTolerances: ReadTolerances
): T {
  return new Proxy(ctor, {
    construct(target, args: unknown[], newTarget) {
      if (args.length <= 2) prepareSparseData(args, args[1], readTolerances);
      return Reflect.construct(target, args, newTarget);
    },
  });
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
      : Reflect.construct(CompatSparse, [json]);
  const named: typeof NativeSparseMatrix = new Proxy(NativeSparseMatrix, {
    construct(target, args: unknown[], newTarget) {
      if (newTarget === named) {
        const [data, datatype] = args;
        if (data === undefined || data === null || data === false) {
          return Reflect.construct(CompatSparse, [undefined, datatype]);
        }
        if (data instanceof NativeDenseMatrix) {
          const values = data.shape.length === 1 ? data.toFlatArray() : data.toArray();
          const filtered =
            datatype === undefined || datatype === 'number'
              ? filterSparseNumberZeros(values, readTolerances)
              : values;
          return Reflect.construct(CompatSparse, [
            { data: filtered, size: [...data.shape] },
            datatype,
          ]);
        }
        if (
          Array.isArray(data) ||
          data instanceof CompatSparse ||
          data instanceof instanceSymbols.DenseMatrix ||
          isSparseColumnStorage(data)
        ) {
          return Reflect.construct(CompatSparse, args);
        }
      }
      return Reflect.construct(target, args, newTarget);
    },
    apply() {
      throw new SyntaxError(NEW_OPERATOR_MESSAGE);
    },
    getOwnPropertyDescriptor(target, key) {
      const descriptor = Reflect.getOwnPropertyDescriptor(target, key);
      return key === 'length' && descriptor?.configurable
        ? { ...descriptor, value: 2 }
        : descriptor;
    },
    get(target, key, receiver) {
      if (key === 'length' && Reflect.getOwnPropertyDescriptor(target, key)?.configurable) return 2;
      if (key === 'fromJSON') return fromJSON;
      if (key === 'fromDense') return fromDense;
      if (key === Symbol.hasInstance) {
        return function (this: unknown, value: unknown): boolean {
          return (
            Reflect.apply(Function.prototype[Symbol.hasInstance], this, [value]) ||
            (this === named && value instanceof CompatSparse)
          );
        };
      }
      return Reflect.get(target, key, receiver);
    },
  });
  return named as NamedSparseMatrix;
}
