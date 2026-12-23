/**
 * Conversion between the public `number | Complex` arguments and the complex kernels of core.
 *
 * @packageDocumentation
 */
import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import type { Cx } from '@danielsimonjr/mathts-core/special';

/** The argument as a `Cx`; TypeError for anything else than a number or a Complex. */
export function cxArgument(name: string, label: string, value: unknown): Cx {
  if (typeof value === 'number') return { re: value, im: 0 };
  if (isComplex(value)) return { re: value.re, im: value.im };
  throw new TypeError(`${name}: ${label} must be a number or Complex, got ${typeof value}`);
}

/** A kernel value as the public type: the real part when `real` is set, else a `Complex`. */
export function fromCx(value: Cx, real: boolean): number | Complex {
  return real ? value.re : new Complex(value.re, value.im);
}

/** `true` when both parts are finite. */
export function isFiniteCx(z: Cx): boolean {
  return Number.isFinite(z.re) && Number.isFinite(z.im);
}
