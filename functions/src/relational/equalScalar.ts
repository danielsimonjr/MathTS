import { factory, type ConfigOptions } from '@danielsimonjr/mathts-core/internal';
import type { TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import { scalarEquality } from '@danielsimonjr/mathts-matrix/internal';

const name = 'equalScalar';
const dependencies = ['typed', 'config'];

export const createEqualScalar = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed, config }: { typed: TypedFunction; config: ConfigOptions }) => {
    /**
     * Test whether two scalar values are nearly equal.
     *
     * @param  {number | BigNumber | bigint | Fraction | boolean | Complex | Unit} x   First value to compare
     * @param  {number | BigNumber | bigint | Fraction | boolean | Complex} y          Second value to compare
     * @return {boolean}                                                  Returns true when the compared values are equal, else returns false
     * @private
     */
    return scalarEquality(typed, config);
  }
);
