import { DenseMatrix as NativeDenseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  arityDescriptor,
  getMatrixProperty,
  namedMatrixTarget,
  NEW_OPERATOR_MESSAGE,
} from './constructors-without-new.js';
import { setFunctionMetadata } from './function-metadata.js';
import { instanceSymbols } from './instance-symbols.js';
import {
  MATRIX_RESULT_PROTOTYPE,
  namedDenseFactoryParents,
  ownCompatMatrixResult,
} from './compat-matrix-ownership.js';

type CompatDenseResult = InstanceType<typeof instanceSymbols.DenseMatrix>;

type DenseStorage = { data: unknown[]; size: number[]; datatype?: string };
type NativeDenseArgs = ConstructorParameters<typeof NativeDenseMatrix>;

/** The MathJS constructor input and MathTS dimension overload. */
export type NamedDenseMatrix = Pick<typeof NativeDenseMatrix, keyof typeof NativeDenseMatrix> & {
  _swapRows(i: number, j: number, data: unknown[][]): void;
  fromJSON(json: DenseStorage & { mathjs?: 'DenseMatrix' }): CompatDenseResult;
  new (
    data?: unknown[] | CompatDenseResult | NativeDenseMatrix | DenseStorage | null,
    datatype?: string
  ): CompatDenseResult;
  new (
    rows: number,
    cols: number,
    data?: NativeDenseArgs[2],
    view?: NativeDenseArgs[3]
  ): NativeDenseMatrix;
};

/** Use the instance matrix model for the MathJS constructor signature. */
export function createNamedDenseMatrix(): NamedDenseMatrix {
  const CompatDense = instanceSymbols.DenseMatrix;
  const fromJSON = (json: DenseStorage | Parameters<typeof NativeDenseMatrix.fromJSON>[0]) =>
    'mathts' in json && json.mathts === 'DenseMatrix'
      ? NativeDenseMatrix.fromJSON(json)
      : ownCompatMatrixResult(Reflect.construct(CompatDense, [json]), named);
  const named: typeof NativeDenseMatrix = new Proxy<typeof NativeDenseMatrix>(
    namedMatrixTarget(NativeDenseMatrix),
    {
      construct(target, args: unknown[], newTarget) {
        const nativeSubclass = newTarget.prototype !== target.prototype;
        if (nativeSubclass || typeof args[1] === 'number') {
          return Reflect.construct(
            NativeDenseMatrix,
            args,
            nativeSubclass ? newTarget : NativeDenseMatrix
          );
        }
        const [data, datatype] = args;
        return ownCompatMatrixResult(
          Reflect.construct(CompatDense, [data || undefined, datatype]),
          named
        ) as object;
      },
      apply() {
        throw new SyntaxError(NEW_OPERATOR_MESSAGE);
      },
      getOwnPropertyDescriptor: arityDescriptor,
      get(target, key, receiver) {
        if (key === 'fromJSON') return fromJSON;
        return getMatrixProperty(target, key, receiver, named);
      },
    }
  );
  Object.defineProperty(named, '_swapRows', {
    value: setFunctionMetadata(CompatDense._swapRows.bind(CompatDense), 'name', ''),
    configurable: true,
    enumerable: true,
    writable: true,
  });
  let factoryParent: typeof CompatDense | undefined;
  namedDenseFactoryParents.set(named, () => {
    if (factoryParent) return factoryParent;
    const prototype = Object.getPrototypeOf(Reflect.construct(named, []));
    const shell = Object.defineProperties(CompatDense.bind(undefined), {
      prototype: { value: prototype },
      [MATRIX_RESULT_PROTOTYPE]: { value: prototype },
    }) as typeof CompatDense;
    factoryParent = new Proxy(shell, {
      construct(_target, args, newTarget) {
        // Derived immutable instances need boxed storage and their own prototype.
        return newTarget === factoryParent
          ? Reflect.construct(named, args)
          : Reflect.construct(CompatDense, args, newTarget);
      },
    });
    return factoryParent;
  });
  return named as NamedDenseMatrix;
}
