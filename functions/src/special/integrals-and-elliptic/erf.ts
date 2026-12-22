import { deepMap, factory } from '@danielsimonjr/mathts-core/internal';
import { type TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import { Complex, type BigNumber, type Fraction } from '@danielsimonjr/mathts-core';

import { erfCx, erfNumber } from '@danielsimonjr/mathts-core/special';

// Type definitions for erf
interface Matrix {
  valueOf(): unknown[][];
}

interface ErfDependencies {
  typed: TypedFunction;
}

const name = 'erf';
const dependencies = ['typed'];

/**
 * Build the erf factory. The native variant adds the Fraction, BigNumber, and
 * Complex signatures (#1709); the compat variant keeps the mathjs 15.3.0 surface
 * (`number` and `Array | Matrix` only), which the compat parity tests compare.
 */
function erfFactory(compatibility = false) {
  return factory(name, dependencies, ({ typed }: ErfDependencies) => {
    const collection = typed.referToSelf(
      (self: TypedFunction) =>
        (n: unknown[] | Matrix): unknown[] | Matrix =>
          deepMap(n as unknown[], self) as unknown[] | Matrix
    );
    if (compatibility) {
      return typed('name', {
        number: erfNumber,
        'Array | Matrix': collection,
      });
    }
    return typed('name', {
      number: erfNumber,
      Fraction: (x: Fraction): number => erfNumber(x.valueOf()),
      BigNumber: (x: BigNumber): number => erfNumber(x.toNumber()),
      Complex: (z: Complex): Complex => {
        const r = erfCx({ re: z.re, im: z.im });
        return new Complex(r.re, r.im);
      },

      'Array | Matrix': collection,
    });
  });
}

/** Create the native error function (real, Fraction, BigNumber, and Complex). */
export const createErf = /* #__PURE__ */ erfFactory();

/** Create the mathjs-compatible error function (`number` and collections only). */
export const createCompatErf = /* #__PURE__ */ erfFactory(true);
