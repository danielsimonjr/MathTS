import { nthRoots } from '@danielsimonjr/mathts-functions';
import { BigNumber } from '../bignumber/bignumber.js';
import { DenseMatrix } from '@danielsimonjr/mathts-matrix';
import { createTyped } from '../linear-algebra/typed.js';
import { mathjsFractionClass } from '../fraction/fraction-class.js';
import { CompatComplexBase, toCompatComplex } from './complex-prototype.js';
import type { Complex as CoreComplex } from '@danielsimonjr/mathts-core';
import { keepSurface } from '../parity/parity-g02.js';

/** Keep native dispatch and typed-function metadata while returning compatibility-owned Complex values. */
export function withCompatComplexResults<F extends (...args: never[]) => unknown>(fn: F): F;
export function withCompatComplexResults(fn: (...args: never[]) => unknown) {
  return keepSurface(fn, function (this: unknown, ...args: unknown[]) {
    return toCompatComplex(Reflect.apply(fn, this, args));
  });
}

/**
 * mathjs 15.3.0 `nthRoots(a, n?)`: every root of a number, BigNumber, Fraction,
 * numeric string or Complex, as Complex values (both runtimes return a Complex
 * array; a collection argument throws in both).
 */
export type CompatNthRoots = ((
  value: number | string | BigNumber | mathjsFractionClass | CoreComplex,
  root?: number
) => CoreComplex[]) &
  // typed-function metadata only: `Omit` drops the native call signatures, which
  // accept arguments (arrays, bigint, a BigNumber root) that both runtimes reject.
  Omit<typeof nthRoots, never>;

function createCompatNthRoots(): CompatNthRoots {
  // The registry uses its Complex dependency for implicit string conversion.
  function Complex(re: number | string, im?: number): CompatComplexBase {
    return typeof re === 'string' ? CompatComplexBase.parse(re) : new CompatComplexBase(re, im);
  }
  const typed = createTyped({
    BigNumber,
    Complex,
    DenseMatrix,
    Fraction: mathjsFractionClass,
  }) as (name: string, signatures: Record<string, (...args: never[]) => unknown>) => CompatNthRoots;
  const native = withCompatComplexResults(nthRoots);
  function roots(value: CompatComplexBase, degree?: number) {
    const result = (
      degree === undefined ? native(value) : native(value, degree)
    ) as CompatComplexBase[];
    return result.map((root) =>
      Math.abs(root.re) === Infinity && Math.abs(root.im) === Infinity
        ? new CompatComplexBase(Infinity, Infinity)
        : root
    );
  }
  return typed('nthRoots', { Complex: roots, 'Complex,number': roots });
}

export const namedCompatNthRoots: CompatNthRoots = /* #__PURE__ */ createCompatNthRoots();
