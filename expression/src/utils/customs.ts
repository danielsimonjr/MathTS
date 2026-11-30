import { hasOwnProperty } from './object.js';
import { isExactStorageArray } from './plain-numeric-buffer.js';
import { isBigNumber, isComplex, isFraction, isMatrix, isResultSet, isUnit } from './is.js';

/**
 * Values the expression sandbox may read or call methods on.
 * Host objects (`process`, `globalThis`, constructors, prototypes) are not receivers:
 * `isSafeProperty` already rejects them, but `isSafeMethod` used to allow any
 * function not inherited from `Object`/`Function`, so `process.cwd()` ran.
 */
function isSandboxReceiver(object: unknown): boolean {
  if (object === null || object === undefined) return false;
  if (isPlainObject(object) || Array.isArray(object)) return true;
  if (isExactStorageArray(object)) return true;
  if (
    isComplex(object) ||
    isFraction(object) ||
    isBigNumber(object) ||
    isMatrix(object) ||
    isUnit(object) ||
    isResultSet(object)
  ) {
    return true;
  }
  const branded = object as { isTensor?: boolean };
  return branded.isTensor === true;
}

/** Throw when member access would land on a host object. */
function assertSandboxReceiver(object: unknown): void {
  if (!isSandboxReceiver(object)) {
    throw new Error('No access to host object');
  }
}

/**
 * Get a property of a plain object
 * Throws an error in case the object is not a plain object or the
 * property is not defined on the object itself
 * @param {Object} object
 * @param {string} prop
 * @return {*} Returns the property value when safe
 */
function getSafeProperty(object: unknown, prop: unknown): unknown {
  // only allow getting safe properties of a plain object
  if (isSafeProperty(object, prop)) {
    return (object as Record<string, unknown>)[prop as string];
  }

  if (
    typeof (object as Record<string, unknown>)[prop as string] === 'function' &&
    isSafeMethod(object, prop)
  ) {
    throw new Error('Cannot access method "' + String(prop) + '" as a property');
  }

  throw new Error('No access to property "' + String(prop) + '"');
}

/**
 * Set a property on a plain object.
 * Throws an error in case the object is not a plain object or the
 * property would override an inherited property like .constructor or .toString
 * @param {Object} object
 * @param {string} prop
 * @param {*} value
 * @return {*} Returns the value
 */
// TODO: merge this function into access.js?
function setSafeProperty(object: unknown, prop: unknown, value: unknown): unknown {
  // mathjs blocks assigning to `length` on arrays (sandbox parity).
  if (Array.isArray(object) && prop === 'length') {
    throw new Error('No access to property "length"');
  }
  // only allow setting safe properties of a plain object
  if (isSafeProperty(object, prop)) {
    (object as Record<string, unknown>)[prop as string] = value;
    return value;
  }

  throw new Error('No access to property "' + String(prop) + '"');
}

/**
 * Test whether a property is safe to use on an object or Array.
 * For example .toString and .constructor are not safe
 * @param {Object | Array} object
 * @param {string} prop
 * @return {boolean} Returns true when safe
 */
function isSafeProperty(object: unknown, prop: unknown): boolean {
  if (!isPlainObject(object) && !Array.isArray(object)) {
    return false;
  }
  // The root prototypes pass both tests (`Object.prototype.constructor` is Object and
  // `Array.prototype` is an Array); a name written there would reach every object.
  if (isRootPrototype(object)) return false;
  // SAFE: whitelisted
  // e.g length
  if (hasOwnProperty(safeNativeProperties, prop as string)) {
    return true;
  }
  // UNSAFE: inherited from Object prototype
  // e.g constructor
  if ((prop as string) in Object.prototype) {
    // 'in' is used instead of hasOwnProperty for nodejs v0.10
    // which is inconsistent on root prototypes. It is safe
    // here because Object.prototype is a root object
    return false;
  }
  // UNSAFE: inherited from Function prototype
  // e.g call, apply
  if ((prop as string) in Function.prototype) {
    // 'in' is used instead of hasOwnProperty for nodejs v0.10
    // which is inconsistent on root prototypes. It is safe
    // here because Function.prototype is a root object
    return false;
  }
  return true;
}

/**
 * Read a binding from the expression math namespace. The transform name `apply`
 * is an own property on mathWithTransform; it must resolve in parsed ASTs while
 * user objects still cannot read inherited Function#apply as a property.
 */
function getMathNamespaceBinding(object: unknown, prop: unknown): unknown {
  const key = prop as string;
  if (
    key === 'apply' &&
    isPlainObject(object) &&
    Object.prototype.hasOwnProperty.call(object, key)
  ) {
    return (object as Record<string, unknown>)[key];
  }
  return getSafeProperty(object, prop);
}

/**
 * Validate whether a method is safe.
 * Throws an error when that's not the case.
 * @param {Object} object
 * @param {string} method
 * @return {function} Returns the method when valid
 */
function getSafeMethod(object: unknown, method: unknown): unknown {
  if (!isSafeMethod(object, method)) {
    throw new Error('No access to method "' + String(method) + '"');
  }

  return (object as Record<string, unknown>)[method as string];
}

/** True when `object` is an expression-defined function (has an own `syntax` string). */
function isExpressionDefinedFunction(object: unknown): boolean {
  return (
    typeof object === 'function' &&
    typeof (object as { syntax?: unknown }).syntax === 'string' &&
    Object.prototype.hasOwnProperty.call(object, 'syntax')
  );
}

/**
 * Check whether a method is safe.
 * Throws an error when that's not the case (for example for `constructor`).
 * @param {Object} object
 * @param {string} method
 * @return {boolean} Returns true when safe, false otherwise
 */
function isSafeMethod(object: unknown, method: unknown): boolean {
  // User-defined expression functions expose toString/valueOf like mathjs (#1580).
  if (
    isExpressionDefinedFunction(object) &&
    method === 'toString' &&
    typeof (object as { toString?: unknown }).toString === 'function'
  ) {
    return true;
  }
  // AST nodes expose their evaluate/compile/render methods to expressions that
  // created them (mathjs parity, #1549); every other host object stays locked.
  if (
    object !== null &&
    object !== undefined &&
    (object as { isNode?: boolean }).isNode === true &&
    NODE_METHODS.has(method as string) &&
    typeof (object as Record<string, unknown>)[method as string] === 'function'
  ) {
    return true;
  }
  if (!isSandboxReceiver(object)) return false;
  if (
    object === null ||
    object === undefined ||
    typeof (object as Record<string, unknown>)[method as string] !== 'function'
  ) {
    return false;
  }
  // UNSAFE: ghosted
  // e.g overridden toString
  // Note that IE10 doesn't support __proto__ and we can't do this check there.
  if (
    hasOwnProperty(object, method as string) &&
    Object.getPrototypeOf &&
    (method as string) in Object.getPrototypeOf(object)
  ) {
    return false;
  }
  // SAFE: whitelisted
  // e.g toString
  if (hasOwnProperty(safeNativeMethods, method as string)) {
    return true;
  }
  // UNSAFE: inherited from Object prototype
  // e.g constructor
  if ((method as string) in Object.prototype) {
    // 'in' is used instead of hasOwnProperty for nodejs v0.10
    // which is inconsistent on root prototypes. It is safe
    // here because Object.prototype is a root object
    return false;
  }
  // UNSAFE: inherited from Function prototype
  // e.g call, apply
  if ((method as string) in Function.prototype) {
    // 'in' is used instead of hasOwnProperty for nodejs v0.10
    // which is inconsistent on root prototypes. It is safe
    // here because Function.prototype is a root object
    return false;
  }
  return true;
}

/** `Object.prototype` or `Array.prototype`: never a receiver of a property read or write. */
function isRootPrototype(object: unknown): boolean {
  return object === Object.prototype || object === Array.prototype;
}

function isPlainObject(object: unknown): boolean {
  return (
    typeof object === 'object' &&
    !!object &&
    (object as { constructor?: unknown }).constructor === Object
  );
}

const safeNativeProperties = {
  length: true,
  name: true,
};

/** Methods an expression may call on an AST node it created (#1549). */
const NODE_METHODS: ReadonlySet<string> = new Set([
  'evaluate',
  'compile',
  'toString',
  'toTex',
  'toHTML',
  'toMathML',
]);

const safeNativeMethods = {
  toString: true,
  valueOf: true,
  toLocaleString: true,
};

/**
 * The member-access helpers one node class uses. Every property read, property
 * write and method lookup of an expression goes through one of these.
 */
export interface Customs {
  getSafeProperty(object: unknown, prop: unknown): unknown;
  setSafeProperty(object: unknown, prop: unknown, value: unknown): unknown;
  getSafeMethod(object: unknown, method: unknown): unknown;
  isSafeMethod(object: unknown, method: unknown): boolean;
  isSafeProperty(object: unknown, prop: unknown): boolean;
  getMathNamespaceBinding(object: unknown, prop: unknown): unknown;
  /**
   * Whether `object?.prop()` finds no member (`undefined`). It never calls the member;
   * the caller's `getSafeMethod` still decides whether a present member may be called.
   */
  isMissingMember(object: unknown, prop: string): boolean;
}

/**
 * Sandbox-safe "is this member undefined?" test for `obj?.method()`. It never reads an
 * unsafe member: an unsafe name (`__proto__`, `constructor`, ...) that exists is reported
 * as present so the caller's getSafeMethod rejects it.
 */
function isMissingMember(object: unknown, prop: string): boolean {
  if (!(prop in Object(object))) return true; // absent: `in` reads no value
  if (isSafeMethod(object, prop)) return false;
  if (isSafeProperty(object, prop)) return getSafeProperty(object, prop) === undefined;
  return false;
}

/** The default helpers: the hardened rules of this package. */
export const strictCustoms: Customs = {
  getSafeProperty,
  setSafeProperty,
  getSafeMethod,
  isSafeMethod,
  isSafeProperty,
  getMathNamespaceBinding,
  isMissingMember,
};

const COMPAT_SAFE_NATIVE_METHODS: ReadonlySet<string> = new Set([
  'toString',
  'valueOf',
  'toLocaleString',
]);

function compatIsSafeObjectProperty(object: unknown, prop: unknown): boolean {
  // `Object.prototype` passes the mathjs plain-object test (its `constructor` is Object), so
  // mathjs would write a new name onto it. Refuse it: stricter than mathjs, never weaker.
  if (!isPlainObject(object) || isRootPrototype(object)) return false;
  return !((prop as string) in Object.prototype);
}

function compatIsSafeArrayProperty(array: unknown, prop: unknown): boolean {
  // `Array.prototype` is an Array; an index written there reaches every Array.
  if (!Array.isArray(array) || isRootPrototype(array)) return false;
  return (
    typeof prop === 'number' ||
    (typeof prop === 'string' && /^\d+$/.test(prop)) ||
    prop === 'length'
  );
}

function compatIsSafeProperty(object: unknown, prop: unknown): boolean {
  return compatIsSafeObjectProperty(object, prop) || compatIsSafeArrayProperty(object, prop);
}

function compatIsSafeMethod(object: unknown, method: unknown): boolean {
  if (
    object === null ||
    object === undefined ||
    typeof (object as Record<string, unknown>)[method as string] !== 'function'
  ) {
    return false;
  }
  // UNSAFE: ghosted, e.g. an own `toString` over the inherited one
  if (
    hasOwnProperty(object, method as string) &&
    (method as string) in Object.getPrototypeOf(object)
  ) {
    return false;
  }
  // SAFE: whitelisted
  if (COMPAT_SAFE_NATIVE_METHODS.has(method as string)) return true;
  // UNSAFE: inherited from the Object prototype, e.g. constructor
  if ((method as string) in Object.prototype) return false;
  // UNSAFE: inherited from the Function prototype, e.g. call, apply
  if ((method as string) in Function.prototype) return false;
  return true;
}

function compatGetSafeProperty(object: unknown, prop: unknown): unknown {
  if (compatIsSafeProperty(object, prop)) {
    return (object as Record<string, unknown>)[prop as string];
  }
  if (compatIsSafeMethod(object, prop)) {
    throw new Error('Cannot access method "' + String(prop) + '" as a property');
  }
  if (object === null || object === undefined) {
    throw new TypeError('Cannot access property "' + String(prop) + '": object is ' + object);
  }
  throw new Error('No access to property "' + String(prop) + '"');
}

function compatSetSafeProperty(object: unknown, prop: unknown, value: unknown): unknown {
  if (compatIsSafeProperty(object, prop)) {
    (object as Record<string, unknown>)[prop as string] = value;
    return value;
  }
  throw new Error('No access to property "' + String(prop) + '"');
}

/**
 * The test of mathjs 15.3.0 for `object?.prop()`: `object[prop] === undefined`. It reads
 * the member (a getter runs, as in mathjs) and never calls it; `compatGetSafeMethod`
 * then refuses `constructor`, `__proto__` and the other unsafe names that are present.
 */
function compatIsMissingMember(object: unknown, prop: string): boolean {
  return (object as Record<string, unknown>)[prop] === undefined;
}

function compatGetSafeMethod(object: unknown, method: unknown): unknown {
  if (!compatIsSafeMethod(object, method)) {
    throw new Error('No access to method "' + String(method) + '"');
  }
  return (object as Record<string, unknown>)[method as string];
}

/**
 * The helpers of the `'compat'` policy: the rules of mathjs 15.3.0
 * (`utils/customs.js`), rule for rule. They still refuse `constructor`,
 * `__proto__` and every other name of `Object.prototype` and
 * `Function.prototype`, and a ghosted method. They are wider than
 * {@link strictCustoms} in what mathjs allows: a method of any receiver that
 * its prototype defines (`"a".toUpperCase()`), and every own-named property of
 * a plain object. Only a node class built with `compatSyntax: true` gets them.
 */
export const compatCustoms: Customs = {
  getSafeProperty: compatGetSafeProperty,
  setSafeProperty: compatSetSafeProperty,
  getSafeMethod: compatGetSafeMethod,
  isSafeMethod: compatIsSafeMethod,
  isSafeProperty: compatIsSafeProperty,
  getMathNamespaceBinding: compatGetSafeProperty,
  isMissingMember: compatIsMissingMember,
};

/**
 * The helpers for one factory call: {@link compatCustoms} when the caller
 * supplied `compatSyntax: true` (the mathjs policy), else {@link strictCustoms}.
 */
export function customsFor(supplied?: Record<string, unknown>): Customs {
  return supplied?.compatSyntax === true ? compatCustoms : strictCustoms;
}

/** The static flag of a `Node` class built under the mathjs policy (`compatSyntax: true`). */
const MATHJS_POLICY_NODE: unique symbol = Symbol('mathts.expression.mathjsPolicyNode');

/**
 * Mark a `Node` base class as built under the mathjs policy. Its subclasses inherit the
 * static flag, so {@link isMathjsPolicyNode} answers for every node class built on it.
 */
export function markMathjsPolicyNode(nodeClass: object): void {
  Object.defineProperty(nodeClass, MATHJS_POLICY_NODE, { value: true });
}

/**
 * Whether a node class was built under the mathjs policy (on a `Node` marked by
 * {@link markMathjsPolicyNode}). The default `createParse` does not build trees of such
 * classes: they resolve names under the mathjs member-access rules.
 */
export function isMathjsPolicyNode(nodeClass: unknown): boolean {
  return (
    (typeof nodeClass === 'function' || (typeof nodeClass === 'object' && nodeClass !== null)) &&
    Reflect.get(nodeClass, MATHJS_POLICY_NODE) === true
  );
}

export { getSafeProperty, getMathNamespaceBinding };
export { setSafeProperty };
export { isSafeProperty };
export { getSafeMethod };
export { isSafeMethod };
export { isPlainObject };
export { isSandboxReceiver, assertSandboxReceiver };
