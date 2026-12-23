/**
 * The parameters and the body of each function that an expression defined, by identity. They stay
 * out of the function object, so an expression cannot reach a node through a function value.
 *
 * @packageDocumentation
 */

import type { MathNode } from '../node/Node.js';

/** What `f(x) = x^2` was compiled from. */
export interface FunctionDefinition {
  readonly params: readonly string[];
  readonly body: MathNode;
}

const definitions = /* @__PURE__ */ new WeakMap<object, FunctionDefinition>();

/** Record the definition of an expression function. */
export function rememberDefinition(fn: object, definition: FunctionDefinition): void {
  definitions.set(fn, definition);
}

/** The definition of an expression function, or `undefined` for any other value. */
export function definitionOf(fn: unknown): FunctionDefinition | undefined {
  return typeof fn === 'function' ? definitions.get(fn) : undefined;
}
