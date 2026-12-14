import { isBigNumber, isObject } from '../type-guards/is.js';
import { hasOwnProperty, isPollutingKey, isPrototypeKey } from '../type-guards/shared.js';

/**
 * Clone an object
 *
 *     clone(x)
 *
 * Can clone any primitive type, array, and object.
 * If x has a function clone, this function will be invoked to clone the object.
 * An own `__proto__` key (as `JSON.parse` produces) is skipped so the result keeps the
 * ordinary object prototype; every other key, including `name`, `length` and `constructor`,
 * is copied as data.
 *
 * @param x
 * @return clone
 * @example
 * clone({ a: 1, name: 'x' }) // => { a: 1, name: 'x' }
 * clone(JSON.parse('{"a":1,"__proto__":{"polluted":true}}')) // => { a: 1 }
 */
export function clone<T>(x: T): T {
  const type = typeof x;

  // immutable primitive types
  if (
    type === 'number' ||
    type === 'bigint' ||
    type === 'string' ||
    type === 'boolean' ||
    x === null ||
    x === undefined
  ) {
    return x;
  }

  // use clone function of the object when available
  const cloneable = x as { clone?: () => T };
  if (typeof cloneable.clone === 'function') {
    return cloneable.clone();
  }

  // array
  if (Array.isArray(x)) {
    return x.map((value) => clone(value)) as T;
  }

  if (x instanceof Date) return new Date(x.valueOf()) as T;
  if (isBigNumber(x)) return x as T; // bignumbers are immutable

  // object
  if (isObject(x)) {
    return mapObject(x as Record<string, unknown>, clone) as T;
  }

  if (type === 'function') {
    // we assume that the function is immutable
    return x;
  }

  throw new TypeError(`Cannot clone: unknown type of value (value: ${x})`);
}

/**
 * Apply map to all properties of an object.
 * Skips an own `__proto__` key (see {@link isPrototypeKey}); every other key is mapped.
 *
 * @param object
 * @param callback
 * @return Returns a copy of the object with mapped properties
 * @example
 * mapObject({ a: 1, name: 2 }, (v) => v * 2) // => { a: 2, name: 4 }
 */
export function mapObject<T, U>(
  object: Record<string, T>,
  callback: (value: T) => U
): Record<string, U> {
  const clone: Record<string, U> = {};

  for (const key in object) {
    if (hasOwnProperty(object, key) && !isPrototypeKey(key)) {
      clone[key] = callback(object[key]);
    }
  }

  return clone;
}

/**
 * Extend object a with the properties of object b.
 * Skips an own `__proto__` key on `b` (see {@link isPrototypeKey}); every other key is copied.
 *
 * @param a
 * @param b
 * @return a
 * @example
 * extend({ a: 1 }, { b: 2, name: 3 }) // => { a: 1, b: 2, name: 3 }
 */
export function extend<T extends Record<string, unknown>, U extends Record<string, unknown>>(
  a: T,
  b: U
): T & U {
  const target = a as Record<string, unknown>;
  for (const prop in b) {
    if (hasOwnProperty(b, prop) && !isPrototypeKey(prop)) {
      target[prop] = b[prop];
    }
  }
  return a as T & U;
}

/**
 * Deep extend an object a with the properties of object b
 * @param a
 * @param b
 * @returns
 */
export function deepExtend<T>(a: T, b: unknown): T {
  if (Array.isArray(b)) {
    if (!Array.isArray(a)) {
      throw new TypeError('Cannot extend an object with an array');
    }
    for (let i = 0; i < b.length; i++) {
      const bValue = b[i];
      if (bValue && (bValue as object).constructor === Object) {
        if ((a as unknown[])[i] === undefined) {
          (a as unknown[])[i] = {};
        }
        if ((a as unknown[])[i] && ((a as unknown[])[i] as object).constructor === Object) {
          deepExtend((a as unknown[])[i], bValue);
        } else {
          (a as unknown[])[i] = bValue;
        }
      } else if (Array.isArray(bValue)) {
        if ((a as unknown[])[i] === undefined) {
          (a as unknown[])[i] = [];
        }
        if (Array.isArray((a as unknown[])[i])) {
          deepExtend((a as unknown[])[i], bValue);
        } else {
          (a as unknown[])[i] = clone(bValue);
        }
      } else {
        (a as unknown[])[i] = bValue;
      }
    }
    return a;
  }

  for (const prop in b as Record<string, unknown>) {
    if (hasOwnProperty(b, prop) && !isPollutingKey(prop)) {
      const bValue = (b as Record<string, unknown>)[prop];
      const aValue = (a as Record<string, unknown>)[prop];
      if (bValue && (bValue as object).constructor === Object) {
        if (aValue === undefined) {
          (a as Record<string, unknown>)[prop] = {};
        }
        if (aValue && (aValue as object).constructor === Object) {
          deepExtend(aValue, bValue);
        } else {
          (a as Record<string, unknown>)[prop] = bValue;
        }
      } else if (Array.isArray(bValue)) {
        if (aValue === undefined) {
          (a as Record<string, unknown>)[prop] = [];
        }
        if (Array.isArray(aValue)) {
          deepExtend(aValue, bValue);
        } else {
          (a as Record<string, unknown>)[prop] = clone(bValue);
        }
      } else {
        (a as Record<string, unknown>)[prop] = bValue;
      }
    }
  }
  return a;
}

/**
 * Deep test equality of all fields in two pairs of arrays or objects.
 * Compares values and functions strictly (ie. 2 is not the same as '2').
 * @param a
 * @param b
 * @returns
 */
export function deepStrictEqual(a: unknown, b: unknown): boolean {
  let prop: string;
  let i: number;
  let len: number;

  if (Array.isArray(a)) {
    if (!Array.isArray(b)) {
      return false;
    }

    if (a.length !== b.length) {
      return false;
    }

    for (i = 0, len = a.length; i < len; i++) {
      if (!deepStrictEqual(a[i], b[i])) {
        return false;
      }
    }
    return true;
  } else if (typeof a === 'function') {
    return a === b;
  } else if (a instanceof Object) {
    if (Array.isArray(b) || !(b instanceof Object)) {
      return false;
    }

    const aObj = a as Record<string, unknown>;
    const bObj = b as Record<string, unknown>;
    for (prop in aObj) {
      // noinspection JSUnfilteredForInLoop
      if (!(prop in bObj) || !deepStrictEqual(aObj[prop], bObj[prop])) {
        return false;
      }
    }
    for (prop in bObj) {
      // noinspection JSUnfilteredForInLoop
      if (!(prop in aObj)) {
        return false;
      }
    }
    return true;
  } else {
    return a === b;
  }
}

/**
 * Recursively flatten a nested object.
 * Skips an own `__proto__` key, so a `__proto__` object is not walked (see {@link isPrototypeKey}).
 *
 * @param nestedObject
 * @return Returns the flattened object
 * @example
 * deepFlatten({ a: { b: 1 }, c: 2 }) // => { b: 1, c: 2 }
 */
export function deepFlatten(nestedObject: Record<string, unknown>): Record<string, unknown> {
  const flattenedObject: Record<string, unknown> = {};

  _deepFlatten(nestedObject, flattenedObject);

  return flattenedObject;
}

// helper function used by deepFlatten
function _deepFlatten(
  nestedObject: Record<string, unknown>,
  flattenedObject: Record<string, unknown>
): void {
  for (const prop in nestedObject) {
    if (hasOwnProperty(nestedObject, prop) && !isPrototypeKey(prop)) {
      const value = nestedObject[prop];
      if (typeof value === 'object' && value !== null) {
        _deepFlatten(value as Record<string, unknown>, flattenedObject);
      } else {
        flattenedObject[prop] = value;
      }
    }
  }
}

/**
 * Test whether the current JavaScript engine supports Object.defineProperty
 * @returns returns true if supported
 */
export function canDefineProperty(): boolean {
  // test needed for broken IE8 implementation
  try {
    if (Object.defineProperty) {
      Object.defineProperty({}, 'x', {
        get: function () {
          return null;
        },
      });
      return true;
    }
  } catch {
    // defineProperty unsupported (broken legacy engines) — fall through.
  }

  return false;
}

/**
 * Attach a lazy loading property to a constant.
 * The given function `fn` is called once when the property is first requested.
 *
 * @param object - Object where to add the property
 * @param prop - Property name
 * @param valueResolver - Function returning the property value. Called
 *                                without arguments.
 */
export function lazy<T>(
  object: Record<string, unknown>,
  prop: string,
  valueResolver: () => T
): void {
  let _uninitialized = true;
  let _value: T;

  Object.defineProperty(object, prop, {
    get: function () {
      if (_uninitialized) {
        _value = valueResolver();
        _uninitialized = false;
      }
      return _value;
    },

    set: function (value: T) {
      _value = value;
      _uninitialized = false;
    },

    configurable: true,
    enumerable: true,
  });
}

/**
 * Traverse a path into an object.
 * When a namespace is missing, it will be created
 * @param object
 * @param path - A dot separated string like 'name.space'
 * @return Returns the object at the end of the path
 */
export function traverse(
  object: Record<string, unknown>,
  path: string | string[]
): Record<string, unknown> {
  if (path && typeof path === 'string') {
    return traverse(object, path.split('.'));
  }

  let obj = object;

  if (path) {
    for (let i = 0; i < path.length; i++) {
      const key = path[i];
      if (!(key in obj)) {
        obj[key] = {};
      }
      obj = obj[key] as Record<string, unknown>;
    }
  }

  return obj;
}

// Re-export hasOwnProperty for backward compatibility
export { hasOwnProperty };

/**
 * Test whether an object is a factory. a factory has fields:
 *
 * - factory: function (type: Object, config: Object, load: function, typed: function [, math: Object])   (required)
 * - name: string (optional)
 * - path: string    A dot separated path (optional)
 * - math: boolean   If true (false by default), the math namespace is passed
 *                   as fifth argument of the factory function
 *
 * @param object
 * @returns
 */
export function isLegacyFactory(object: unknown): boolean {
  return !!object && typeof (object as { factory?: unknown }).factory === 'function';
}

/**
 * Get a nested property from an object
 * @param object
 * @param path
 * @returns
 */
export function get(object: Record<string, unknown>, path: string | string[]): unknown {
  if (typeof path === 'string') {
    if (isPath(path)) {
      return get(object, path.split('.'));
    } else {
      return object[path];
    }
  }

  let child: unknown = object;

  for (let i = 0; i < path.length; i++) {
    const key = path[i];
    child = child ? (child as Record<string, unknown>)[key] : undefined;
  }

  return child;
}

/**
 * Set a nested property in an object
 * Mutates the object itself
 * If the path doesn't exist, it will be created
 * @param object
 * @param path
 * @param value
 * @returns
 */
export function set<T extends Record<string, unknown>>(
  object: T,
  path: string | string[],
  value: unknown
): T {
  if (typeof path === 'string') {
    if (isPath(path)) {
      return set(object, path.split('.'), value);
    } else {
      (object as Record<string, unknown>)[path] = value;
      return object;
    }
  }

  let child: Record<string, unknown> = object;
  for (let i = 0; i < path.length - 1; i++) {
    const key = path[i];
    if (child[key] === undefined) {
      child[key] = {};
    }
    child = child[key] as Record<string, unknown>;
  }

  if (path.length > 0) {
    const lastKey = path[path.length - 1];
    child[lastKey] = value;
  }

  return object;
}

/**
 * Create an object composed of the picked object properties
 * @param object
 * @param properties
 * @param transform - Optional value to transform a value when picking it
 * @return
 */
export function pick(
  object: Record<string, unknown>,
  properties: string[],
  transform?: (value: unknown, key: string) => unknown
): Record<string, unknown> {
  const copy: Record<string, unknown> = {};

  for (let i = 0; i < properties.length; i++) {
    const key = properties[i];
    const value = get(object, key);
    if (value !== undefined) {
      set(copy, key, transform ? transform(value, key) : value);
    }
  }

  return copy;
}

/**
 * Shallow version of pick, creating an object composed of the picked object properties
 * but not for nested properties
 * @param object
 * @param properties
 * @return
 */
export function pickShallow(
  object: Record<string, unknown>,
  properties: string[]
): Record<string, unknown> {
  const copy: Record<string, unknown> = {};

  for (let i = 0; i < properties.length; i++) {
    const key = properties[i];
    const value = object[key];
    if (value !== undefined) {
      copy[key] = value;
    }
  }

  return copy;
}

// helper function to test whether a string contains a path like 'user.name'
function isPath(str: string): boolean {
  return str.includes('.');
}
