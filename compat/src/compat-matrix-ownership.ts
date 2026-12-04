/** Marker on the compatibility result prototypes, separate from the native class prototypes. */
export const COMPAT_MATRIX_WRAPPER = Symbol.for('compat.matrix.wrapper');

type MatrixKind = 'dense' | 'sparse' | 'immutable';

/** The bridge prototype installed by a compatibility matrix constructor. */
export const MATRIX_RESULT_PROTOTYPE = Symbol('matrixResultPrototype');

const owners = new WeakMap<object, object>();
const basePrototypes = new WeakMap<object, object>();

/** Read storage from the marker on a compatibility matrix result prototype. */
export function compatMatrixKind(value: unknown): MatrixKind | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  return Object.getPrototypeOf(value)?.[COMPAT_MATRIX_WRAPPER] as MatrixKind | undefined;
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
    owned = Object.create(base) as object;
    setMatrixConstructor(owned, constructor);
    owners.set(constructor, owned);
    basePrototypes.set(owned, base);
  }
  return Object.setPrototypeOf(value, owned);
}

/** Bind constructor and static JSON results to the owning compatibility constructor. */
export function withMatrixOwnership<T extends abstract new (...args: never[]) => unknown>(
  constructor: T,
  construct: (target: T, args: unknown[], newTarget: Function) => object = Reflect.construct,
  useBase = false
): T {
  const base = Reflect.get(constructor, MATRIX_RESULT_PROTOTYPE) as object;
  const prototype = useBase ? base : (Object.create(base) as object);
  const descriptors = Object.getOwnPropertyDescriptors(constructor);
  descriptors.prototype.value = prototype;
  const diagonal = descriptors.diagonal;
  if (typeof diagonal?.value === 'function') {
    const method = diagonal.value;
    diagonal.value = function (this: unknown, ...args: unknown[]) {
      return ownCompatMatrixResult(Reflect.apply(method, this, args), owned);
    };
  }
  const shell = Object.defineProperties(constructor.bind(undefined), descriptors) as T;
  Object.setPrototypeOf(shell, Object.getPrototypeOf(constructor));
  function fromJSON(json: unknown): unknown {
    const reviver = constructor as unknown as { fromJSON(value: unknown): unknown };
    return ownCompatMatrixResult(reviver.fromJSON(json), owned);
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
