/**
 * The scope a compiled expression reads and writes, and the shape of a compiled node.
 *
 * @packageDocumentation
 */

import { isMap } from '../guards/is.js';

/**
 * A Map-like scope with has/get/set methods.
 */
export interface Scope {
  has(key: string): boolean;
  get(key: string): unknown;
  set(key: string, value: unknown): void;
}

/**
 * Internal type for compiled node evaluation functions.
 * Matches the mathjs _compile signature: (scope, args, context) => value
 */
export type CompiledNode = (
  scope: Scope,
  args: Record<string, unknown>,
  context: unknown
) => unknown;

function isScopeMap(scope: Scope): scope is Map<string, unknown> {
  return isMap(scope);
}

/** Keep a full map intact and forward the three operations of a minimal compiler scope. */
export function scopeMap(scope: Scope): Map<string, unknown> {
  if (isScopeMap(scope)) return scope;
  return new (class extends Map<string, unknown> {
    override get(key: string) {
      return scope.get(key);
    }
    override has(key: string) {
      return scope.has(key);
    }
    override set(key: string, value: unknown) {
      scope.set(key, value);
      return this;
    }
  })();
}

/**
 * A scope of local names over a parent: a read that finds no local name goes to the parent, and
 * every write stays local. A program and a loop body of the worksheet syntax run in one.
 */
export class LocalScope extends Map<string, unknown> {
  readonly #parent: Scope;

  constructor(parent: Scope) {
    super();
    this.#parent = parent;
  }

  override has(key: string): boolean {
    return super.has(key) || this.#parent.has(key);
  }

  override get(key: string): unknown {
    return super.has(key) ? super.get(key) : this.#parent.get(key);
  }
}
