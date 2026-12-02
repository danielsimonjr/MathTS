import { nthRoots } from '@danielsimonjr/mathts-functions';
import { toCompatComplex } from './mathjs-complex-prototype.js';
import { keepSurface } from './mathjs-parity-g02.js';

/** Keep native dispatch and typed-function metadata while returning compatibility-owned Complex values. */
export function withCompatComplexResults<F extends (...args: never[]) => unknown>(fn: F): F {
  return keepSurface(fn, function (this: unknown, ...args: unknown[]) {
    return toCompatComplex(Reflect.apply(fn, this, args));
  }) as unknown as F;
}

export const namedCompatNthRoots: typeof nthRoots =
  /* #__PURE__ */ withCompatComplexResults(nthRoots);
