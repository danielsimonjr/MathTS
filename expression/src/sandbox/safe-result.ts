import { isBigNumber, isComplex, isFraction, isMatrix, isResultSet, isUnit } from '../guards/is.js';
import { isPlainObject, isSafeProperty, setSafeProperty } from './customs.js';
import { isPlainNumericBuffer } from './plain-numeric-buffer.js';
import { NATIVE_MATRIX_BRAND } from '@danielsimonjr/mathts-core/internal';

const frozenTrustedCache = new WeakMap<object, Set<unknown>>();

/**
 * Functions copied onto the math namespace (`sin`, `min`, …). Safe evaluate may
 * return these by identity. Every other native function is a host capability
 * (`Function`, `eval`, `process.binding`).
 */
export function trustedMathFunctions(math: Record<string, unknown>): Set<unknown> {
  const trusted = new Set<unknown>();
  for (const key of Object.keys(math)) {
    const value = math[key];
    if (typeof value === 'function') trusted.add(value);
  }
  return trusted;
}

/**
 * Internal cached accessor for `trustedMathFunctions`: reuses the Set via a
 * WeakMap when `math` is frozen (immutable), and builds on demand otherwise.
 */
export function getTrustedMathFunctions(math: Record<string, unknown>): Set<unknown> {
  if (Object.isFrozen(math)) {
    let cached = frozenTrustedCache.get(math);
    if (cached === undefined) {
      cached = trustedMathFunctions(math);
      frozenTrustedCache.set(math, cached);
    }
    return cached;
  }
  return trustedMathFunctions(math);
}

/** Source of trusted functions: a prebuilt Set or a lazy thunk resolved only for function results. */
export type TrustedFunctionsSource = Set<unknown> | (() => Set<unknown>);

function isNativeFunction(value: unknown): boolean {
  if (typeof value !== 'function') return false;
  try {
    return Function.prototype.toString.call(value).includes('[native code]');
  } catch {
    return true;
  }
}

function isGlobalFunction(value: Function): boolean {
  if (value === Function.prototype) return true;
  const name = value.name;
  if (!name) return false;
  try {
    return (globalThis as Record<string, unknown>)[name] === value;
  } catch {
    return false;
  }
}

/**
 * Node/host values: `process`, `globalThis`, constructors, and prototypes.
 * Plain objects, arrays, and math brands are not host values.
 */
function isHostIdentity(value: object): boolean {
  if (value === globalThis) return true;
  if (typeof process !== 'undefined' && value === process) return true;
  if (value === Object.prototype || value === Array.prototype) return true;
  if (typeof value === 'function') return isGlobalFunction(value);
  const proto = Object.getPrototypeOf(value) as { constructor?: unknown } | null;
  const ctor = proto?.constructor;
  if (typeof ctor !== 'function' || ctor === Object || ctor === Array) return false;
  const name = ctor.name;
  if (!name) return false;
  try {
    return (globalThis as Record<string, unknown>)[name] === ctor;
  } catch {
    return true;
  }
}

// `NATIVE_MATRIX_BRAND` (core) is the brand that `Matrix.prototype` of the matrix package carries;
// `DenseMatrix` and `SparseMatrix` inherit it. Safe evaluate cannot make or read a symbol, so only
// host code can put the brand on a value.

function isNativeMatrix(value: object): boolean {
  return (value as Record<symbol, unknown>)[NATIVE_MATRIX_BRAND] === true;
}

function isMathBrand(value: object): boolean {
  return (
    isComplex(value) ||
    isNativeMatrix(value) ||
    isFraction(value) ||
    isBigNumber(value) ||
    isMatrix(value) ||
    isUnit(value) ||
    isResultSet(value)
  );
}

function isDataObject(value: object): boolean {
  if (value === Object.prototype) return false;
  if (isPlainObject(value)) return true;
  return Object.getPrototypeOf(value) === null;
}

/**
 * Refuse to hand a host object back from safe evaluate.
 * Math-namespace functions stay (they are the public API). User functions that
 * are not native stay too: a scope whose prototype carries `parse` is the G22
 * case and must still return that function. Nested host references throw.
 */
export function sanitizeEvaluateResult(
  value: unknown,
  seen?: WeakSet<object>,
  trusted?: TrustedFunctionsSource
): unknown {
  if (value === null || value === undefined) return value;
  const t = typeof value;
  if (t === 'number' || t === 'boolean' || t === 'string' || t === 'bigint') return value;
  if (t === 'symbol') {
    throw new Error(
      'Security: evaluate cannot return a host object. Scope values are not exfiltrated by identity.'
    );
  }
  if (t === 'function') {
    const trustedSet = typeof trusted === 'function' ? trusted() : trusted;
    if (trustedSet !== undefined && trustedSet.has(value)) return value;
    if (isNativeFunction(value) || isGlobalFunction(value as Function)) {
      throw new Error(
        'Security: evaluate cannot return a host object. Scope values are not exfiltrated by identity.'
      );
    }
    return value;
  }
  if (t !== 'object') return value;

  const obj = value as object;
  if (isHostIdentity(obj) || (!isDataObject(obj) && !Array.isArray(obj) && !isMathBrand(obj))) {
    throw new Error(
      'Security: evaluate cannot return a host object. Scope values are not exfiltrated by identity.'
    );
  }

  const visited = seen ?? new WeakSet<object>();
  if (visited.has(obj)) return value;
  visited.add(obj);

  if (Array.isArray(obj)) {
    return obj.map((entry) => sanitizeEvaluateResult(entry, visited, trusted));
  }

  if (isDataObject(obj)) {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(obj)) {
      if (!isSafeProperty(out, key)) continue;
      setSafeProperty(
        out,
        key,
        sanitizeEvaluateResult((obj as Record<string, unknown>)[key], visited, trusted)
      );
    }
    return out;
  }

  // The storage of a matrix of the matrix package passes here only, and only as a plain numeric
  // buffer. A typed array on its own, in an object that has no matrix brand, of another kind, of
  // a subclass, or with an own property goes to the recursive call, which refuses it.
  const nativeMatrix = isNativeMatrix(obj);
  for (const key of Object.keys(obj)) {
    const child = (obj as Record<string, unknown>)[key];
    if (nativeMatrix && isPlainNumericBuffer(child)) continue;
    if (child !== null && (typeof child === 'object' || typeof child === 'function')) {
      sanitizeEvaluateResult(child, visited, trusted);
    }
  }
  return value;
}
