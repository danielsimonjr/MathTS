// PERF: keep these type guards DEFINED LOCALLY — do NOT consolidate them into a
// re-export shim from `@danielsimonjr/mathts-core`. They are called in hot numerical
// loops (e.g. the studentized-range / Tukey Simpson integration), where V8 inlines
// local guards but will NOT inline them across a module boundary. A cross-module
// re-export measured ~40% slower on that path (tipped gap-tukey past its timeout).
// Cold utilities (number/object) live in core/internal; hot-path guards stay here.
// Enforced by `tests/shared/is-guards-local.test.ts`.
//
import type { Complex, Matrix } from '@danielsimonjr/mathts-core/internal';
/** Return true if `x` is a primitive number. */
export function isNumber(x: unknown): x is number {
  return typeof x === 'number';
}
/** Return true if `x` is an object whose prototype has `isComplex` set to true. */
export function isComplex(x: unknown): x is Complex {
  return !!(x && typeof x === 'object' && Object.getPrototypeOf(x).isComplex === true);
}
/** Return true if `x` is an object whose constructor prototype has `isMatrix` set to true. */
export function isMatrix(x: unknown): x is Matrix {
  if (!x || typeof x !== 'object') return false;
  const obj = x as { constructor?: { prototype?: { isMatrix?: boolean } } };
  return obj.constructor?.prototype?.isMatrix === true;
}
