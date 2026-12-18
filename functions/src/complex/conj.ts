import { factory } from '@danielsimonjr/mathts-core/internal';
import type { TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import { complexRows } from '@danielsimonjr/mathts-matrix/internal';
interface ConjDependencies {
  typed: TypedFunction;
}

const name = 'conj';
const dependencies = ['typed'];

export const createConj = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({ typed }: ConjDependencies) => {
    /**
     * Compute the complex conjugate of a complex value.
     * If `x = a+bi`, the complex conjugate of `x` is `a - bi`.
     *
     * For matrices, the function is evaluated element wise.
     *
     * Syntax:
     *
     *    math.conj(x)
     *
     * Examples:
     *
     *    math.conj(math.complex('2 + 3i'))  // returns Complex 2 - 3i
     *    math.conj(math.complex('2 - 3i'))  // returns Complex 2 + 3i
     *    math.conj(math.complex('-5.2i'))  // returns Complex 5.2i
     *
     * See also:
     *
     *    re, im, arg, abs
     *
     * @param {number | BigNumber | Complex | Array | Matrix | Unit} x
     *            A complex number or array with complex numbers
     * @return {number | BigNumber | Complex | Array | Matrix | Unit}
     *            The complex conjugate of x
     */
    return complexRows(typed, name);
  }
);
