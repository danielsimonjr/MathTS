/** Marker on the compatibility result prototypes, separate from the native class prototypes. */
export const COMPAT_MATRIX_WRAPPER = Symbol.for('compat.matrix.wrapper');

type MatrixKind = 'dense' | 'sparse' | 'immutable';

const namedOwners = new WeakSet<object>();
/** Keep the default instance on the shared compatibility result prototype. */
export function useBaseMatrixPrototype(constructor: object): void {
  namedOwners.add(constructor);
}

const owners = new WeakMap<object, object>();
const basePrototypes = new WeakMap<object, object>();

/** Read storage from the marker on a compatibility matrix result prototype. */
export function compatMatrixKind(value: unknown): MatrixKind | undefined {
  if (typeof value !== 'object' || value === null) return undefined;
  return Object.getPrototypeOf(value)?.[COMPAT_MATRIX_WRAPPER] as MatrixKind | undefined;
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
    owned = namedOwners.has(constructor) ? base : (Object.create(base) as object);
    Object.defineProperty(owned, 'constructor', {
      value: constructor,
      enumerable: true,
      writable: true,
      configurable: true,
    });
    owners.set(constructor, owned);
    basePrototypes.set(owned, base);
  }
  return Object.setPrototypeOf(value, owned);
}

/** Bind constructor and static JSON results to the owning compatibility constructor. */
export function withMatrixOwnership<T extends abstract new (...args: never[]) => unknown>(
  constructor: T,
  construct: (target: T, args: unknown[], newTarget: Function) => object = Reflect.construct
): T {
  function fromJSON(json: unknown): unknown {
    const reviver = constructor as unknown as { fromJSON(value: unknown): unknown };
    return ownCompatMatrixResult(reviver.fromJSON(json), owned);
  }
  const owned: T = new Proxy(constructor, {
    construct(target, args, newTarget) {
      const direct = newTarget === owned;
      const result = construct(target, args, direct ? target : newTarget);
      return direct ? (ownCompatMatrixResult(result, owned) as object) : result;
    },
    get(target, key, receiver) {
      return key === 'fromJSON' ? fromJSON : Reflect.get(target, key, receiver);
    },
  });
  return owned;
}

/** A matrix method creating the same storage uses the receiver's result prototype. */
export function matrixResultPrototype(receiver: unknown, fallback: object): object {
  if (typeof receiver !== 'object' || receiver === null) return fallback;
  const prototype = Object.getPrototypeOf(receiver) as object;
  return basePrototypes.get(prototype) === fallback ? prototype : fallback;
}
