/**
 * Configurable index origin (Mathcad `ORIGIN`) for `A[i]` in a worksheet.
 *
 * The math namespace of a worksheet carries {@link WORKSHEET_INDEXING}; the index of an expression
 * then counts from the variable `ORIGIN` of the scope. Every other namespace counts from 1.
 *
 * @packageDocumentation
 */

import type { Scope } from './scope-types.js';

/** Marks a math namespace whose indexes count from `ORIGIN`. A symbol, so no expression names it. */
export const WORKSHEET_INDEXING: unique symbol = /* @__PURE__ */ Symbol.for(
  'mathts.expression.worksheetIndexing'
);

/** How to read the index origin from a scope, or `undefined` when the origin is always 1. */
export function worksheetIndexOrigin(
  math: Record<string, unknown>
): ((scope: Scope) => number) | undefined {
  if ((math as Record<symbol, unknown>)[WORKSHEET_INDEXING] !== true) return undefined;
  return (scope) => {
    const origin = scope.has('ORIGIN') ? scope.get('ORIGIN') : 1;
    if (typeof origin !== 'number' || !Number.isInteger(origin)) {
      throw new TypeError('ORIGIN must be an integer');
    }
    return origin;
  };
}

/** True for a list of truth values, which selects by position and has no origin. */
function isMask(index: unknown): boolean {
  if (typeof index === 'boolean') return true;
  const list: unknown = Array.isArray(index)
    ? index
    : (index as { valueOf(): unknown } | null | undefined)?.valueOf();
  return Array.isArray(list) && typeof list[0] === 'boolean';
}

/** Move one index (a number, or a list or matrix of numbers) by `offset`. */
export function shiftIndex(index: unknown, offset: number, math: Record<string, unknown>): unknown {
  if (typeof index === 'number') return index + offset;
  if (typeof index === 'string' || isMask(index)) return index;
  if (Array.isArray(index)) return index.map((entry) => shiftIndex(entry, offset, math));
  return (math.add as (a: unknown, b: number) => unknown)(index, offset);
}
