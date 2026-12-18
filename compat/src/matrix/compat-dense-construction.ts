import { DenseMatrix as NativeDenseMatrix } from '@danielsimonjr/mathts-matrix';
import {
  arityDescriptor,
  getMatrixProperty,
  namedMatrixTarget,
  NEW_OPERATOR_MESSAGE,
} from '../instance/constructors-without-new.js';
import { setFunctionMetadata } from '../function-metadata.js';
import { instanceSymbols } from '../instance/instance-symbols.js';
import {
  MATRIX_RESULT_PROTOTYPE,
  namedDenseFactoryParents,
  ownCompatMatrixResult,
} from './compat-matrix-ownership.js';

type CompatDenseResult = InstanceType<typeof instanceSymbols.DenseMatrix>;

type DenseStorage = { data: unknown[]; size: number[]; datatype?: string };
type NativeDenseArgs = ConstructorParameters<typeof NativeDenseMatrix>;

/** MathJS data constructor and the native dimension overload (the named call throws). */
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
  const getOwnedDenseProto = (): object =>
    Object.getPrototypeOf(ownCompatMatrixResult(Reflect.construct(CompatDense, []), named));
  const fromJSON = (json: DenseStorage | Parameters<typeof NativeDenseMatrix.fromJSON>[0]) =>
    'mathts' in json && json.mathts === 'DenseMatrix'
      ? NativeDenseMatrix.fromJSON(json)
      : ownCompatMatrixResult(Reflect.construct(CompatDense, [json]), named);
  const denseTarget = namedMatrixTarget(NativeDenseMatrix, true);
  const named: typeof NativeDenseMatrix = new Proxy<typeof NativeDenseMatrix>(denseTarget, {
    construct(_target, args: unknown[], newTarget) {
      const datatype = args[1];
      // mathjs 15.3.0: the second argument is a datatype string. A number is
      // `Invalid datatype`, including `new DenseMatrix(2, 2)`. A subclass keeps
      // the numeric storage overload without writing onto its prototype.
      if (typeof datatype === 'number') {
        if (newTarget === named) throw new Error('Invalid datatype: ' + String(datatype));
        return Reflect.construct(NativeDenseMatrix, args, newTarget);
      }
      if (datatype !== undefined && typeof datatype !== 'string') {
        throw new Error('Invalid datatype: ' + String(datatype));
      }
      const data = args[0];
      // `newTarget` is the public constructor or the user's subclass, so
      // `Object.getPrototypeOf(instance)` is that constructor's `.prototype`.
      return Reflect.construct(CompatDense, [data || undefined, datatype], newTarget);
    },
    apply() {
      throw new SyntaxError(NEW_OPERATOR_MESSAGE);
    },
    getOwnPropertyDescriptor: arityDescriptor,
    get(target, key, receiver) {
      return getMatrixProperty(target, key, receiver, named);
    },
  });
  // Instances from `ownCompatMatrixResult` use this object. The shell created by
  // `namedMatrixTarget` is a different object, so `Object.getPrototypeOf(instance)`
  // was not `DenseMatrix.prototype` (mathjs and `create(all)` both are).
  Object.defineProperty(denseTarget, 'prototype', {
    value: getOwnedDenseProto(),
    writable: true,
    enumerable: false,
    configurable: false,
  });
  Object.setPrototypeOf(instanceSymbols.ImmutableDenseMatrix.prototype, getOwnedDenseProto());
  // mathjs assignment order after length, name, prototype: diagonal, fromJSON, _swapRows.
  Object.defineProperty(denseTarget, 'diagonal', {
    configurable: true,
    enumerable: true,
    writable: true,
    value(...args: unknown[]) {
      return ownCompatMatrixResult(
        Reflect.apply(NativeDenseMatrix.diagonal, NativeDenseMatrix, args),
        named
      );
    },
  });
  Object.defineProperty(denseTarget, 'fromJSON', {
    configurable: true,
    enumerable: true,
    writable: true,
    value: fromJSON,
  });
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
