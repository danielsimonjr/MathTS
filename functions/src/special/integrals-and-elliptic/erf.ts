import { deepMap, factory } from '@danielsimonjr/mathts-core/internal';
import { type TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';

import { erfNumber } from '@danielsimonjr/mathts-core/special';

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

      'Array | Matrix': typed.referToSelf(
        (self: TypedFunction) =>
          (n: unknown[] | Matrix): unknown[] | Matrix =>
            deepMap(n as unknown[], self) as unknown[] | Matrix
      ),

      // TODO: For complex numbers, use the approximation for the Faddeeva function
      //  from "More Efficient Computation of the Complex Error Function" (AMS)
    });
  }
);
