/**
 * Argument checks and shared options of the transform functions (#1622).
 *
 * @packageDocumentation
 */

import { NoClosedFormError } from '../symbolic-core/no-closed-form.js';
import { type Kx, withSymbols } from '../symbolic-kernel/nodes.js';
import { decimalNode, parseKx, toText } from '../symbolic-kernel/text.js';

/** The names that an expression already gives a meaning. */
const RESERVED = /* @__PURE__ */ new Set(['i', 'pi', 'e', 'E', 'Infinity', 'eulerGamma', 'NaN']);

/** Check a variable name. */
export function requireTransformVariable(value: unknown, caller: string, role: string): string {
  if (typeof value !== 'string') {
    throw new TypeError(`${caller}: ${role} must be a variable name, got ${typeof value}`);
  }
  if (RESERVED.has(value)) {
    throw new RangeError(`${caller}: ${role} must not be the constant '${value}'`);
  }
  if (!/^[A-Za-z_]\w*$/.test(value)) {
    throw new RangeError(`${caller}: ${role} must be a variable name, got '${value}'`);
  }
  return value;
}

/** Check that names differ. */
export function requireDistinct(names: readonly string[], caller: string): void {
  if (new Set(names).size !== names.length) {
    throw new RangeError(`${caller}: the variables must be different, got ${names.join(', ')}`);
  }
}

/** Check an options argument, and reject an unknown key. */
export function requireOptions(value: unknown, keys: readonly string[], caller: string): void {
  if (value === undefined) return;
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(`${caller}: options must be an object`);
  }
  for (const key of Object.keys(value)) {
    if (!keys.includes(key)) throw new RangeError(`${caller}: unknown option '${key}'`);
  }
}

/** The names of a transform: they win over constants with the same name, such as `phi`. */
export interface TransformNames {
  /** Real variables of either sign. */
  readonly variables: readonly string[];
  /** Variables that are positive by the definition of the transform. */
  readonly positive?: readonly string[];
  /** Integer indices. */
  readonly integers?: readonly string[];
}

/**
 * Run a transform on the text of an expression. A rule that fails in the engine becomes a
 * {@link NoClosedFormError} that names the function and the expression.
 */
export function transformText(
  caller: string,
  expr: unknown,
  names: TransformNames,
  body: (x: Kx) => Kx
): string {
  if (typeof expr !== 'string' && typeof expr !== 'number') {
    throw new TypeError(`${caller}: the expression must be a string, got ${describe(expr)}`);
  }
  if (typeof expr === 'number' && !Number.isFinite(expr)) {
    throw new RangeError(`${caller}: the expression must be finite, got ${expr}`);
  }
  return withSymbols({ variables: names.variables, integers: names.integers ?? [] }, () => {
    const locals = [...names.variables, ...(names.positive ?? []), ...(names.integers ?? [])];
    const x = parseKx(String(expr), caller, locals);
    return toText(guardTransform(caller, String(expr), () => body(x)));
  });
}

/** Call an engine, and name the caller in its errors. */
export function guardTransform<T>(caller: string, expr: string, body: () => T): T {
  try {
    return body();
  } catch (error) {
    if (error instanceof NoClosedFormError || error instanceof RangeError) {
      throw new NoClosedFormError(`${caller}: no closed form for '${expr}' (${error.message})`);
    }
    throw error;
  }
}

function describe(value: unknown): string {
  if (value === null) return 'null';
  return Array.isArray(value) ? 'array' : typeof value;
}

/** A finite number option as an exact node. */
export function numberNode(value: unknown, caller: string, role: string): Kx {
  if (typeof value !== 'number') {
    throw new TypeError(`${caller}: ${role} must be a number, got ${describe(value)}`);
  }
  if (!Number.isFinite(value)) throw new RangeError(`${caller}: ${role} must be finite`);
  return decimalNode(value);
}
