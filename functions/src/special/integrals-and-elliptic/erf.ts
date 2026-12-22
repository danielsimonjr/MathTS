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

export const createErf = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed }: ErfDependencies) => {
    return typed('name', {
      number: erfNumber,
      Fraction: (x: Fraction): number => erfNumber(x.valueOf()),
      BigNumber: (x: BigNumber): number => erfNumber(x.toNumber()),
      Complex: (z: Complex): Complex => {
        const r = erfCx({ re: z.re, im: z.im });
        return new Complex(r.re, r.im);
      },

      'Array | Matrix': typed.referToSelf(
        (self: TypedFunction) =>
          (n: unknown[] | Matrix): unknown[] | Matrix =>
            deepMap(n as unknown[], self) as unknown[] | Matrix
      ),
    });
  }
);
