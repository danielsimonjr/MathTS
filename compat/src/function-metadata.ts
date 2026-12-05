import type { TypedFunction } from '@danielsimonjr/mathts-core';

/** Set the visible name or arity of a compatibility-owned function. */
export function setFunctionMetadata<T extends object>(
  target: T,
  key: 'name' | 'length',
  value: string | number
): T {
  return Object.defineProperty(target, key, { value, configurable: true });
}

/** Set both metadata descriptors on a compatibility-owned wrapper. */
export function setFunctionShape<T extends object>(target: T, name: string, length: number): T {
  setFunctionMetadata(target, 'name', name);
  return setFunctionMetadata(target, 'length', length);
}

/** Copy own typed-function descriptors onto a compatibility wrapper. */
export function withTypedSurface<
  T extends object,
  S extends { signatures: Record<string, (...args: never[]) => unknown> },
>(shim: T, typedFn: S): T & Pick<TypedFunction, 'signatures'>;
export function withTypedSurface<T extends object>(shim: T, typedFn: object): T;
export function withTypedSurface<T extends object>(shim: T, typedFn: object): T {
  for (const key of Reflect.ownKeys(typedFn)) {
    if (key === 'prototype') continue;
    const desc = Object.getOwnPropertyDescriptor(typedFn, key);
    if (desc) Object.defineProperty(shim, key, desc);
  }
  return shim;
}

/** Copy configurable dispatch properties while preserving wrapper arity. */
export function copyDispatchProperties(target: object, source: object): void {
  for (const key of Reflect.ownKeys(source)) {
    if (key === 'prototype' || key === 'length') continue;
    const descriptor = Object.getOwnPropertyDescriptor(source, key);
    if (descriptor) Object.defineProperty(target, key, { ...descriptor, configurable: true });
  }
}

/** Materialize a lazy public signature table when the caller replaces it. */
export function setLazySignatures(this: object, value: unknown): void {
  Object.defineProperty(this, 'signatures', { value, writable: true });
}

/** Expose typed metadata without loading the dispatch table until it is accessed. */
export function defineLazyTypedSurface(target: object, resolve: () => object): void {
  for (const key of ['signatures', '_typedFunctionData']) {
    Object.defineProperty(target, key, {
      configurable: true,
      enumerable: key === 'signatures',
      get: () => (resolve() as Record<string, unknown>)[key],
      set: key === 'signatures' ? setLazySignatures : undefined,
    });
  }
}

/** Wrap a lazy-typed function so `signatures` reflects as a writable data property. */
export function withLazyTypedSurface<T extends object>(target: T, resolve: () => object): T {
  defineLazyTypedSurface(target, resolve);
  return new Proxy(target, {
    getOwnPropertyDescriptor(fn, key) {
      const descriptor = Reflect.getOwnPropertyDescriptor(fn, key);
      if (key === 'signatures' && descriptor?.set === setLazySignatures) {
        return {
          configurable: true,
          enumerable: descriptor.enumerable,
          writable: true,
          value: Reflect.get(fn, key),
        };
      }
      return descriptor;
    },
  });
}

/**
 * Copies the name, length, prototype and own properties of `from` onto the wrapper `to`.
 * Keys that refuse redefinition stay as they are. Inverse hyperbolic wrappers
 * copy only string keys, omit the prototype descriptor, and suppress exotic descriptor errors.
 */
export function copyFunctionSurface(
  from: (...args: unknown[]) => unknown,
  to: (...args: unknown[]) => unknown,
  name = from.name,
  length = from.length,
  copyPrototype = true
): void {
  setFunctionShape(to, name, length);
  try {
    Object.setPrototypeOf(to, Object.getPrototypeOf(from));
  } catch {
    // exotic functions may refuse a prototype swap
  }
  const proto = copyPrototype && Object.getOwnPropertyDescriptor(from, 'prototype');
  if (proto) {
    try {
      Object.defineProperty(to, 'prototype', proto);
    } catch {
      try {
        (to as { prototype: unknown }).prototype = (from as { prototype: unknown }).prototype;
      } catch {
        // class `.prototype` can be non-writable; instanceof still works if
        // Reflect.construct uses `from` as newTarget when the wrapper is used.
      }
    }
  }
  for (const key of copyPrototype ? Reflect.ownKeys(from) : Object.getOwnPropertyNames(from)) {
    if (key === 'length' || key === 'name' || key === 'prototype') continue;
    if (copyPrototype && Object.hasOwn(to, key)) continue;
    let descriptorRead = false;
    try {
      const descriptor = Object.getOwnPropertyDescriptor(from, key);
      descriptorRead = true;
      if (descriptor) Object.defineProperty(to, key, descriptor);
    } catch (error) {
      if (copyPrototype && !descriptorRead) throw error;
    }
  }
}
