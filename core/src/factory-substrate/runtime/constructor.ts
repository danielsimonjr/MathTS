/**
 * Preserve the callable function constructor used by mathjs. The function body
 * handles calls without new. Derive constructor arguments and the instance from
 * that same body. Only ordinary functions with their own prototype qualify.
 */
export function assertConstructor<T extends object, A extends unknown[]>(
  fn: (this: T, ...args: A) => void
): asserts fn is ((this: T, ...args: A) => void) & (new (...args: A) => T) {
  const prototype: unknown = Object.getOwnPropertyDescriptor(fn, 'prototype')?.value;
  if (!prototype || typeof prototype !== 'object' || prototype.constructor !== fn) {
    throw new TypeError('Expected a function constructor');
  }
}
