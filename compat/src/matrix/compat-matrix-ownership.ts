/** Marker on the compatibility result prototypes, separate from the native class prototypes. */
export const COMPAT_MATRIX_WRAPPER = Symbol.for('compat.matrix.wrapper');

type MatrixKind = 'dense' | 'sparse' | 'immutable';

/** The bridge prototype installed by a compatibility matrix constructor. */
export const MATRIX_RESULT_PROTOTYPE = Symbol('matrixResultPrototype');

/** Boxed Dense parents used only when a factory receives an overloaded named constructor. */
export const namedDenseFactoryParents = new WeakMap<object, () => object>();

const owners = new WeakMap<object, object>();
const basePrototypes = new WeakMap<object, object>();

/** The public `Matrix` interface used as `DenseMatrix.prototype`'s parent, matching mathjs. */
let matrixInterface: (new () => object) | undefined;

/** Record the compat `Matrix` constructor once `createCompatMatrixClass` has built it. */
export function bindCompatMatrixInterface(Matrix: new () => object): void {
  matrixInterface = Matrix;
}

/** Read storage from the marker on a compatibility matrix result prototype. */
export function compatMatrixKind(value: unknown): MatrixKind | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  return Object.getPrototypeOf(value)?.[COMPAT_MATRIX_WRAPPER] as MatrixKind | undefined;
}

/** A prototype created for one compat factory. A native bridge prototype is not one of these. */
export function isFactoryOwnedPrototype(prototype: object): boolean {
  return basePrototypes.has(prototype);
}

/** Whether a boxed result inherits from this public constructor's result prototype. */
export function isOwnedMatrixResult(constructor: object, value: unknown): boolean {
  const prototype = owners.get(constructor);
  return !!prototype && Object.prototype.isPrototypeOf.call(prototype, value as object);
}

/** Give a compatibility-owned prototype its enumerable MathJS constructor reference. */
function setMatrixConstructor(prototype: object, constructor: object): void {
  Object.defineProperty(prototype, 'constructor', {
    value: constructor,
    enumerable: true,
    writable: true,
    configurable: true,
  });
}

/** Attach the public constructor to a fresh compat result, preserving user and native prototypes. */
export function ownCompatMatrixResult(value: unknown, constructor: object): unknown {
  if (typeof value !== 'object' || value === null) return value;
  const prototype = Object.getPrototypeOf(value) as object | null;
  if (!prototype) return value;
  const base = basePrototypes.get(prototype) ?? prototype;
  if (!Object.hasOwn(base, COMPAT_MATRIX_WRAPPER)) return value;
  const kind = Reflect.get(base, COMPAT_MATRIX_WRAPPER);
  if (kind !== 'dense' && kind !== 'sparse') return value;
  let owned = owners.get(constructor);
  if (!owned) {
    owned = matrixInterface
      ? factoryMatrixPrototype(base, matrixInterface)
      : (Object.create(base) as object);
    setMatrixConstructor(owned, constructor);
    owners.set(constructor, owned);
    basePrototypes.set(owned, base);
  }
  return Object.setPrototypeOf(value, owned);
}

/** Methods implemented by the MathJS Matrix interface and both concrete storage formats. */
export const matrixInterfaceMethods = [
  ...'storage datatype create subset get set resize reshape clone size map forEach toArray valueOf format toString'.split(
    ' '
  ),
  Symbol.iterator,
];

function factoryMatrixPrototype(base: object, Matrix: new () => object): object {
  // mathjs: `DenseMatrix.prototype = new Matrix()` (and the same for sparse), then
  // each method is assigned in source order. `[[Prototype]]` is `Matrix.prototype`.
  const target = new Matrix();
  const dense = Reflect.get(base, COMPAT_MATRIX_WRAPPER) === 'dense';
  const name = dense ? 'DenseMatrix' : 'SparseMatrix';
  const keys: (string | symbol)[] = dense
    ? [
        'create' + name,
        'constructor',
        'type',
        'is' + name,
        'getDataType',
        'storage',
        'datatype',
        'create',
        'subset',
        'get',
        'set',
        'resize',
        'reshape',
        'clone',
        'size',
        'map',
        'forEach',
        Symbol.iterator,
        'rows',
        'columns',
        'toArray',
        'valueOf',
        'format',
        'toString',
        'toJSON',
        'diagonal',
        'swapRows',
      ]
    : [
        'create' + name,
        'constructor',
        'type',
        'is' + name,
        'getDataType',
        'storage',
        'datatype',
        'create',
        'density',
        'subset',
        'get',
        'set',
        'resize',
        'reshape',
        'clone',
        'size',
        'map',
        'forEach',
        Symbol.iterator,
        'toArray',
        'valueOf',
        'format',
        'toString',
        'toJSON',
        'diagonal',
        'swapRows',
      ];
  for (const key of keys) {
    const source = key === 'rows' ? 'rowList' : key === 'columns' ? 'columnList' : key;
    const value = Reflect.get(base, source);
    if (value === undefined) continue;
    Object.defineProperty(target, key, {
      value,
      configurable: true,
      writable: true,
      enumerable: true,
    });
  }
  // Existing bridge methods call private storage helpers on the receiver.
  return new Proxy(target, {
    has(object, key) {
      return Reflect.has(object, key) || key === 'isMatrix' || Reflect.has(base, key);
    },
    get(object, key, receiver) {
      // The mathjs method `rows` is an own function. The bridge also exposes a numeric
      // `rows` getter, which is what `matrix.rows` reads.
      if (key === 'rows' || key === 'columns' || key === 'cols') {
        const numeric = Reflect.get(base, key, receiver);
        if (typeof numeric === 'number') return numeric;
      }
      return Reflect.has(object, key) || key === 'isMatrix'
        ? Reflect.get(object, key, receiver)
        : Reflect.get(base, key, receiver);
    },
  });
}

/** Bind constructor and static JSON results to the owning compatibility constructor. */
export function withMatrixOwnership<T extends abstract new (...args: never[]) => unknown>(
  constructor: T,
  construct: (target: T, args: unknown[], newTarget: Function) => object = Reflect.construct,
  useBase = false,
  factoryParent?: new () => object
): T {
  const base = Reflect.get(constructor, MATRIX_RESULT_PROTOTYPE) as object;
  const prototype = factoryParent
    ? factoryMatrixPrototype(base, factoryParent)
    : matrixInterface
      ? factoryMatrixPrototype(base, matrixInterface)
      : useBase
        ? base
        : (Object.create(base) as object);
  const descriptors = Object.getOwnPropertyDescriptors(constructor);
  // A class `prototype` is non-writable. mathjs 15.3.0 constructors are functions,
  // so this property stays writable, non-enumerable, and non-configurable.
  delete descriptors.prototype;
  const diagonal = descriptors.diagonal;
  if (typeof diagonal?.value === 'function') {
    const method = diagonal.value;
    diagonal.value = function (this: unknown, ...args: unknown[]) {
      return ownCompatMatrixResult(Reflect.apply(method, this, args), owned);
    };
  }
  const shell = constructor.bind(undefined) as T;
  // `prototype` is installed before the copied statics so own-key order matches
  // mathjs: length, name, prototype, then diagonal / fromJSON / the helpers.
  Object.defineProperty(shell, 'prototype', {
    value: prototype,
    writable: true,
    enumerable: false,
    configurable: false,
  });
  Object.defineProperties(shell, descriptors);
  // Native factory statics (`zeros`, `fromArray`, …) stay on the bridge class.
  // mathjs 15.3.0's [[Prototype]] is Function.prototype, so they are not visible here.
  Object.setPrototypeOf(shell, Function.prototype);
  // mathjs assigns these helpers on the constructor (enumerable). They live on
  // the bridge class, so a bound shell would otherwise only inherit them.
  for (const key of ['_forEachRow', '_swapRows']) {
    const method = Reflect.get(constructor, key);
    if (typeof method !== 'function' || Object.hasOwn(shell, key)) continue;
    Object.defineProperty(shell, key, {
      value: method,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }
  // The bridge class accepts compat matrices. This constructor must not: `instanceof`
  // here is the prototype chain, so another factory's matrices stay out.
  Object.defineProperty(shell, Symbol.hasInstance, {
    configurable: true,
    value: Function.prototype[Symbol.hasInstance],
  });
  function fromJSON(json: unknown): unknown {
    const revive = Reflect.get(constructor, 'fromJSON');
    if (typeof revive !== 'function') return json;
    return ownCompatMatrixResult(Reflect.apply(revive, constructor, [json]), owned);
  }
  const owned: T = new Proxy(shell, {
    construct(_target, args, newTarget) {
      const direct = newTarget === owned;
      const result = construct(constructor, args, direct ? constructor : newTarget);
      return direct ? (ownCompatMatrixResult(result, owned) as object) : result;
    },
    get(target, key, receiver) {
      return key === 'fromJSON' ? fromJSON : Reflect.get(target, key, receiver);
    },
  });
  setMatrixConstructor(prototype, owned);
  owners.set(owned, prototype);
  basePrototypes.set(prototype, base);
  return owned;
}

/** A matrix method creating the same storage uses the receiver's result prototype. */
export function matrixResultPrototype(receiver: unknown, fallback: object): object {
  if (typeof receiver !== 'object' || receiver === null) return fallback;
  const prototype = Object.getPrototypeOf(receiver) as object;
  return basePrototypes.get(prototype) === fallback ? prototype : fallback;
}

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

/** Reports whether `value` was built by a compat matrix wrapper prototype (#1785). */
export function isCompatWrappedMatrix(value: unknown): boolean {
  return compatMatrixKind(value) != null;
}
