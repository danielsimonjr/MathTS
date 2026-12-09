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
  COMPAT_MATRIX_WRAPPER,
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
  const boxedSubProtos = new WeakMap<object, object>();
  const getOwnedDenseProto = (): object =>
    Object.getPrototypeOf(ownCompatMatrixResult(Reflect.construct(CompatDense, []), named));
  const boxedSubclassPrototype = (subProto: object): object => {
    let cached = boxedSubProtos.get(subProto);
    if (cached) return cached;
    const denseProto = getOwnedDenseProto();
    const base: object = Object.create(subProto);
    cached = new Proxy(base, {
      get(target, key, receiver) {
        for (
          let proto: object | null = subProto;
          proto && proto !== named.prototype;
          proto = Object.getPrototypeOf(proto)
        ) {
          if (Object.hasOwn(proto, key)) {
            return Reflect.get(target, key, receiver);
          }
        }
        return Reflect.get(denseProto, key, receiver);
      },
    });
    boxedSubProtos.set(subProto, cached);
    return cached;
  };
  const fromJSON = (json: DenseStorage | Parameters<typeof NativeDenseMatrix.fromJSON>[0]) =>
    'mathts' in json && json.mathts === 'DenseMatrix'
      ? NativeDenseMatrix.fromJSON(json)
      : ownCompatMatrixResult(Reflect.construct(CompatDense, [json]), named);
  const denseTarget = namedMatrixTarget(NativeDenseMatrix, true);
  const named: typeof NativeDenseMatrix = new Proxy<typeof NativeDenseMatrix>(denseTarget, {
    construct(target, args: unknown[], newTarget) {
      const nativeSubclass = newTarget.prototype !== target.prototype;
      if (typeof args[1] === 'number') {
        if (nativeSubclass && !Object.hasOwn(newTarget.prototype, 'isMatrix')) {
          // `isMatrix` reads `constructor.prototype.isMatrix`. The boxed result
          // prototype inherits `true`; a numeric subclass is native storage.
          Object.defineProperty(newTarget.prototype, 'isMatrix', {
            value: false,
            configurable: true,
            enumerable: true,
            writable: true,
          });
        }
        return Reflect.construct(
          NativeDenseMatrix,
          args,
          nativeSubclass ? newTarget : NativeDenseMatrix
        );
      }
      const [data, datatype] = args;
      const boxed: object = Reflect.construct(CompatDense, [data || undefined, datatype]);
      if (nativeSubclass) {
        return Object.setPrototypeOf(boxed, boxedSubclassPrototype(newTarget.prototype));
      }
      ownCompatMatrixResult(boxed, named);
      return boxed;
    },
    apply() {
      throw new SyntaxError(NEW_OPERATOR_MESSAGE);
    },
    getOwnPropertyDescriptor: arityDescriptor,
    get(target, key, receiver) {
      if (key === 'fromJSON') return fromJSON;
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
  // Numeric `class Sub extends DenseMatrix` instances are real native matrices
  // whose prototype is the subclass, then the boxed result prototype. That keeps
  // `Object.getPrototypeOf(new DenseMatrix(...)) === DenseMatrix.prototype`.
  // The native brand stays off the boxed chain, so `instanceof` is extended here.
  const nativeHasInstance = Symbol.hasInstance;
  if (!Object.hasOwn(NativeDenseMatrix, nativeHasInstance)) {
    Object.defineProperty(NativeDenseMatrix, nativeHasInstance, {
      configurable: true,
      writable: true,
      value(value: unknown): boolean {
        if (
          Reflect.apply(Function.prototype[Symbol.hasInstance], NativeDenseMatrix, [value])
        ) {
          return true;
        }
        if (typeof value !== 'object' || value === null) return false;
        if (!(Reflect.get(value, 'data') instanceof Float64Array)) return false;
        // Src and dist each build their own result prototype. The wrapper
        // symbol is shared, so a numeric subclass of either copy still matches.
        let proto = Object.getPrototypeOf(value) as object | null;
        while (proto && proto !== Object.prototype) {
          if (Reflect.get(proto, COMPAT_MATRIX_WRAPPER) === 'dense') return true;
          proto = Object.getPrototypeOf(proto) as object | null;
        }
        return false;
      },
    });
  }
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
