import { hasOwnProperty } from '../utils/object.js';
import { isExactStorageArray } from './plain-numeric-buffer.js';
import { isBigNumber, isComplex, isFraction, isMatrix, isResultSet, isUnit } from '../guards/is.js';
import { EXPRESSION_SCOPE_OMIT } from './scope-denylist.js';
import { NATIVE_MATRIX_BRAND } from '@danielsimonjr/mathts-core/internal';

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
  // A name with a leading underscore is an internal of its class (`_fit`, `_setSubset`,
  // `_normalize`): no receiver exposes it to an expression (#1874).
  if (typeof method !== 'string' || method.startsWith('_')) return false;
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
  // A value of a math class, a list or a tensor: only the methods its list names (default deny,
  // #1874). A new method of such a class is refused until it is listed here and in
  // `docs/expressions/security.md`.
  const allowed = expressionMethodsOf(object);
  if (allowed !== undefined) return allowed.has(method);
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

/**
 * The methods an expression may call on a value of each kind. A listed method returns a new
 * value or reads one: it does not change its receiver or an argument, does not hand out the
 * receiver's storage by reference, and does not build a matrix of another class. Every other
 * method of these kinds is refused, including mutators (`set`, `resize`, `reshape` and
 * `swapRows` of a matrix, every mutator of a typed array), storage views (`valueOf` and
 * `toNative` of a matrix, `subarray`, `getCSR`), iterators (`entries`, `values`),
 * constructors (`create`) and internal helpers. The one exception is a plain Array (the
 * caller's data, or a literal under `matrix: 'Array'`): its mutators
 * ({@link MUTATING_LIST_METHODS}) are listed, and the `evaluate` validator refuses a call of
 * one of them unless the caller opted out (`{ unsafe: true }`), as it refuses assignment. The table in
 * `docs/expressions/security.md` lists the same names; `expression/tests/sandbox/
 * method-allowlist.test.ts` enumerates the prototypes against them.
 */
export const EXPRESSION_METHODS: Readonly<Record<string, ReadonlySet<string>>> = {
  matrix: new Set([
    'add',
    'clone',
    'column',
    'columnList',
    'columns',
    'datatype',
    'density',
    'diagonal',
    'equals',
    'forEach',
    'format',
    'get',
    'getDataType',
    'map',
    'max',
    'mean',
    'min',
    'multiply',
    'multiplyElementwise',
    'negate',
    'norm',
    'row',
    'rowList',
    'scale',
    'size',
    'storage',
    'subtract',
    'sum',
    'toArray',
    'toJSON',
    'toString',
    'trace',
    'transpose',
  ]),
  unit: new Set([
    'abs',
    'add',
    'clone',
    'divide',
    'divideInto',
    'equalBase',
    'equals',
    'format',
    'formatUnits',
    'hasBase',
    'multiply',
    'pow',
    'simplify',
    'splitUnit',
    'to',
    'toBest',
    'toJSON',
    'toNumber',
    'toNumeric',
    'toSI',
    'toString',
    'valueOf',
    'valueType',
  ]),
  complex: new Set([
    'abs',
    'abs2',
    'acos',
    'acosh',
    'acot',
    'acoth',
    'acsc',
    'acsch',
    'add',
    'arg',
    'asec',
    'asech',
    'asin',
    'asinh',
    'atan',
    'atanh',
    'cbrt',
    'cbrtRoots',
    'ceil',
    'clone',
    'conjugate',
    'cos',
    'cosh',
    'cot',
    'coth',
    'csc',
    'csch',
    'div',
    'divide',
    'equals',
    'exp',
    'expm1',
    'floor',
    'format',
    'inverse',
    'isFinite',
    'isImaginary',
    'isInfinite',
    'isNaN',
    'isReal',
    'isZero',
    'log',
    'log10',
    'log2',
    'mul',
    'multiply',
    'neg',
    'negate',
    'nthRoot',
    'nthRoots',
    'pow',
    'round',
    'sec',
    'sech',
    'sign',
    'sin',
    'sinh',
    'sqrt',
    'sub',
    'subtract',
    'tan',
    'tanh',
    'toJSON',
    'toPolar',
    'toString',
    'toVector',
    'valueOf',
  ]),
  fraction: new Set([
    'abs',
    'add',
    'ceil',
    'clone',
    'compare',
    'compareTo',
    'div',
    'divide',
    'divisible',
    'equals',
    'floor',
    'gcd',
    'greaterThan',
    'greaterThanOrEqual',
    'inverse',
    'isInteger',
    'isNegative',
    'isPositive',
    'isUnit',
    'isZero',
    'lcm',
    'lessThan',
    'lessThanOrEqual',
    'log',
    'mediant',
    'mod',
    'mul',
    'multiply',
    'neg',
    'negate',
    'pow',
    'round',
    'roundTo',
    'sign',
    'simplify',
    'sub',
    'subtract',
    'toContinued',
    'toContinuedFraction',
    'toDecimal',
    'toFraction',
    'toJSON',
    'toLatex',
    'toMixed',
    'toNumber',
    'toString',
    'trunc',
    'valueOf',
  ]),
  bignumber: new Set([
    'abs',
    'acos',
    'acosh',
    'add',
    'asin',
    'asinh',
    'atan',
    'atan2',
    'atanh',
    'cbrt',
    'ceil',
    'clone',
    'cmp',
    'compare',
    'compareTo',
    'cos',
    'cosh',
    'div',
    'divide',
    'dividedBy',
    'eq',
    'equals',
    'exp',
    'expm1',
    'floor',
    'greaterThan',
    'greaterThanOrEqual',
    'gt',
    'gte',
    'hypot',
    'isFinite',
    'isInfinite',
    'isInt',
    'isInteger',
    'isNaN',
    'isNeg',
    'isNegative',
    'isPos',
    'isPositive',
    'isZero',
    'lessThan',
    'lessThanOrEqual',
    'ln',
    'log',
    'log10',
    'log1p',
    'log2',
    'lt',
    'lte',
    'minus',
    'mod',
    'mul',
    'multiply',
    'neg',
    'negate',
    'plus',
    'pow',
    'round',
    'sign',
    'sin',
    'sinh',
    'sqrt',
    'sub',
    'subtract',
    'tan',
    'tanh',
    'times',
    'toBigInt',
    'toBinary',
    'toDecimalPlaces',
    'toExponential',
    'toFixed',
    'toHexadecimal',
    'toJSON',
    'toNumber',
    'toOctal',
    'toPrecision',
    'toSignificantDigits',
    'toString',
    'trunc',
    'valueOf',
  ]),
  resultSet: new Set(['toJSON', 'toString', 'valueOf']),
  list: new Set([
    'at',
    'concat',
    'copyWithin',
    'every',
    'fill',
    'filter',
    'find',
    'findIndex',
    'findLast',
    'findLastIndex',
    'flat',
    'flatMap',
    'forEach',
    'includes',
    'indexOf',
    'join',
    'lastIndexOf',
    'map',
    'pop',
    'push',
    'reduce',
    'reduceRight',
    'reverse',
    'shift',
    'slice',
    'some',
    'sort',
    'splice',
    'toLocaleString',
    'toReversed',
    'toSorted',
    'toSpliced',
    'toString',
    'unshift',
    'valueOf',
    'with',
  ]),
  storage: new Set([
    'at',
    'concat',
    'every',
    'filter',
    'find',
    'findIndex',
    'findLast',
    'findLastIndex',
    'flat',
    'flatMap',
    'forEach',
    'includes',
    'indexOf',
    'join',
    'lastIndexOf',
    'map',
    'reduce',
    'reduceRight',
    'slice',
    'some',
    'toLocaleString',
    'toReversed',
    'toSorted',
    'toSpliced',
    'toString',
    'valueOf',
    'with',
  ]),
  tensor: new Set([
    'add',
    'clone',
    'contiguous',
    'contract',
    'cross',
    'div',
    'dot',
    'isContiguous',
    'map',
    'matMul',
    'matmul',
    'max',
    'mean',
    'min',
    'mul',
    'neg',
    'norm',
    'normInf',
    'prod',
    'reshape',
    'sameShape',
    'scale',
    'slice',
    'sub',
    'sum',
    'tensordot',
    'toDenseMatrix',
    'toNested',
    'transpose',
  ]),
};

/** The mutators of a plain Array: an expression may call them only where it may assign. */
export const MUTATING_LIST_METHODS: ReadonlySet<string> = new Set([
  'copyWithin',
  'fill',
  'pop',
  'push',
  'reverse',
  'shift',
  'sort',
  'splice',
  'unshift',
]);

/**
 * The method list of a receiver's kind (see {@link EXPRESSION_METHODS}), or `undefined` for a
 * plain object, whose own function properties are the caller's data.
 */
function expressionMethodsOf(object: unknown): ReadonlySet<string> | undefined {
  if (Array.isArray(object)) return EXPRESSION_METHODS.list;
  if (isExactStorageArray(object)) return EXPRESSION_METHODS.storage;
  if (isMatrix(object) || (object as Record<symbol, unknown>)[NATIVE_MATRIX_BRAND] === true) {
    return EXPRESSION_METHODS.matrix;
  }
  if (isUnit(object)) return EXPRESSION_METHODS.unit;
  if (isComplex(object)) return EXPRESSION_METHODS.complex;
  if (isFraction(object)) return EXPRESSION_METHODS.fraction;
  if (isBigNumber(object)) return EXPRESSION_METHODS.bignumber;
  if (isResultSet(object)) return EXPRESSION_METHODS.resultSet;
  if ((object as { isTensor?: unknown }).isTensor === true) return EXPRESSION_METHODS.tensor;
  return undefined;
}

/**
 * The functions of each math namespace, by identity. A namespace function may be a bound or
 * native-code function (`Function.prototype.toString` shows `[native code]`), and it stays
 * callable through a parameter like it is by name. The set is rebuilt when the namespace gains
 * or loses a name.
 */
/** Any function value, in an input position. */
export type CallableValue = (...args: never[]) => unknown;

const namespaceFunctions = new WeakMap<object, { size: number; fns: Set<unknown> }>();

function isNamespaceFunction(fn: unknown, math: Record<string, unknown>): boolean {
  const keys = Object.keys(math);
  let entry = namespaceFunctions.get(math);
  if (entry === undefined || entry.size !== keys.length) {
    const fns = new Set<unknown>();
    for (const key of keys) {
      const value = math[key];
      if (typeof value === 'function') fns.add(value);
    }
    entry = { size: keys.length, fns };
    namespaceFunctions.set(math, entry);
  }
  return entry.fns.has(fn);
}

/** Source text of a function, or `undefined` when the host refuses to print it. */
function functionSource(fn: CallableValue): string | undefined {
  try {
    return Function.prototype.toString.call(fn);
  } catch {
    return undefined;
  }
}

/**
 * Why a function value that a parameter of an expression function holds may not be called, or
 * `undefined` when it may. A parameter holds a value its caller chose: an expression passes a
 * scope value, a namespace function or an expression function, and host code that calls the
 * expression function may pass anything. So the call refuses what no expression can call by
 * name: a host function (native code, or a global such as `Function` or `eval`, bound methods
 * of host objects included), a class constructor, and a function named in the expression
 * denylist (`evaluate`, `parse`, `import`, ...). A function of the math namespace and an
 * expression-defined function are always callable, as they are by name.
 */
function refusedParameterCall(
  fn: CallableValue,
  math: Record<string, unknown>
): string | undefined {
  if (isExpressionDefinedFunction(fn)) return undefined;
  const source = functionSource(fn);
  let refused: string | undefined;
  if (source === undefined || source.includes('[native code]')) refused = 'a host function';
  else if (/^class[\s{]/.test(source)) refused = 'a class constructor';
  else if (EXPRESSION_SCOPE_OMIT.has(fn.name)) {
    refused = 'the expression function "' + fn.name + '"';
  }
  // The namespace lookup runs only for a function the rules above refuse.
  return refused !== undefined && isNamespaceFunction(fn, math) ? undefined : refused;
}

/**
 * Throw when the function that parameter `param` holds may not be called (see
 * {@link refusedParameterCall}).
 */
function assertParameterCallable(
  param: string,
  fn: CallableValue,
  math: Record<string, unknown>
): void {
  const refused = refusedParameterCall(fn, math);
  if (refused !== undefined) {
    throw new Error(
      'Security: parameter "' + param + '" holds ' + refused + ', which an expression cannot call'
    );
  }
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
  /**
   * Throw when the function a parameter of an expression function holds may not be called
   * (`twice(func, x) = func(func(x))`). The mathjs policy calls any function.
   */
  assertParameterCallable(param: string, fn: CallableValue, math: Record<string, unknown>): void;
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
  assertParameterCallable,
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
  assertParameterCallable: () => undefined,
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
export { isSandboxReceiver, assertSandboxReceiver, assertParameterCallable };
