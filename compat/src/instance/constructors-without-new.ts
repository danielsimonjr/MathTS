import { isOwnedMatrixResult } from '../matrix/compat-matrix-ownership.js';

/**
 * Constructor parity with mathjs 15.3.0 (#1774): the public constructor symbols
 * must behave like the mathjs 15.3.0 classes when `new` is missing.
 *
 * mathjs 15.3.0 has two conventions:
 * - Guard classes (`Parser`, `Index`, `Range`, `Spa`, `ArgumentsError`,
 *   `DimensionError`, ...) are constructor functions whose body starts with
 *   `if (!(this instanceof X)) throw new SyntaxError('Constructor must be
 *   called with the new operator')`, so a new-less call throws a SyntaxError.
 * - Callable classes (`Complex`, `BigNumber`) call themselves with `new`
 *   (`return new X(a, b)`), so a new-less call builds an instance.
 *
 * The compat wrappers below reproduce both conventions over the native
 * classes without touching the packages that own them.
 *
 * @packageDocumentation
 */

/** A callable constructor symbol: a plain factory function or a class. */
export type CompatClass =
  ((...args: never[]) => unknown) | (abstract new (...args: never[]) => object);

/** The message the mathjs 15.3.0 guard classes throw on a new-less call. */
export const NEW_OPERATOR_MESSAGE = 'Constructor must be called with the new operator';

/**
 * Make a class callable without `new`: `X(...)` builds and returns an
 * instance, exactly like the mathjs callable classes (`Complex`, `BigNumber`).
 * The construct path is unchanged, so `instanceof`, the prototype chain and
 * every static keep working through the proxy.
 */
export function callableWithoutNew<T extends CompatClass>(target: T): T {
  return new Proxy(target, {
    apply(t, _thisArg, args) {
      return Reflect.construct(t, args);
    },
  });
}

/**
 * Make a guard class match the mathjs 15.3.0 new-less behavior: `X(...)`
 * throws the mathjs SyntaxError, `new X(...)` constructs normally.
 */
export function newOperatorGuard<T extends CompatClass>(target: T): T {
  return new Proxy(target, {
    apply() {
      throw new SyntaxError(NEW_OPERATOR_MESSAGE);
    },
  });
}

/** Project arity two onto a proxy descriptor when the native descriptor allows it. */
export function arityDescriptor(target: object, key: PropertyKey): PropertyDescriptor | undefined {
  const descriptor = Reflect.getOwnPropertyDescriptor(target, key);
  return key === 'length' && descriptor?.configurable ? { ...descriptor, value: 2 } : descriptor;
}

function getArityProperty(target: object, key: PropertyKey, receiver: unknown): unknown {
  if (key === 'length' && Reflect.getOwnPropertyDescriptor(target, key)?.configurable) return 2;
  return Reflect.get(target, key, receiver);
}

/** Give an overloaded named matrix a public brand without modifying the native prototype. */
export function namedMatrixTarget<T extends abstract new (...args: never[]) => object>(
  native: T,
  configurablePrototype = false
): T {
  const prototype = Object.create(native.prototype);
  Object.defineProperty(prototype, 'isMatrix', {
    get(): boolean {
      return this === prototype;
    },
  });
  // Copying the class descriptors would publish factory statics mathjs does not
  // have (`zeros`, `fromArray`, `fromDense`, …) as own properties.
  const shell = native.bind(undefined);
  // A bound class keeps the superclass as [[Prototype]] (`Matrix`). mathjs uses
  // Function.prototype, which also hides the native factory statics.
  Object.setPrototypeOf(shell, Function.prototype);
  Object.defineProperty(shell, 'name', { value: native.name, configurable: true });
  Object.defineProperty(shell, 'prototype', {
    value: prototype,
    writable: true,
    enumerable: false,
    configurable: configurablePrototype,
  });
  return shell as unknown as T;
}

/** Expose MathJS arity without changing the native function or its dispatch. */
export function withMathjsArity<T extends CompatClass>(target: T): T {
  return new Proxy<T>(target, {
    get: getArityProperty,
    getOwnPropertyDescriptor: arityDescriptor,
  });
}

/** Match the public matrix arity and recognize compatible matrix instances. */
export function getMatrixProperty(
  target: CompatClass,
  key: PropertyKey,
  receiver: unknown,
  named: object
): unknown {
  if (key === Symbol.hasInstance) {
    return function (this: unknown, value: unknown): boolean {
      return (
        Reflect.apply(Function.prototype[Symbol.hasInstance], this, [value]) ||
        (this === named && (value instanceof target || isOwnedMatrixResult(named, value)))
      );
    };
  }
  return getArityProperty(target, key, receiver);
}
