import { factory, type ConfigOptions } from '@danielsimonjr/mathts-core/internal';
import { type TypedFunction } from '@danielsimonjr/mathts-core/factory-substrate';
import { assertAllocSize } from '@danielsimonjr/mathts-matrix/internal';

// Type definitions for nthRoots
interface ComplexType {
  re: number;
  im: number;
  abs(): number;
  arg(): number;
}

interface ComplexConstructor {
  new (re: number, im?: number): ComplexType;
  fromPolar(r: number, phi: number): ComplexType;
}

interface NthRootsDependencies {
  typed: TypedFunction;
  config: ConfigOptions;
  divideScalar: TypedFunction;
  Complex: ComplexConstructor;
}

const name = 'nthRoots';
const dependencies = ['config', 'typed', 'divideScalar', 'Complex'];

export const createNthRoots = /* #__PURE__ */ factory(
  name,
  dependencies,
  ({
    typed,
    config: _config,
    divideScalar: _divideScalar,
    Complex,
  }: NthRootsDependencies): TypedFunction => {
    /**
     * Each function here returns a real multiple of i as a Complex value.
     * @param  {number} val
     * @return {Complex} val, i*val, -val or -i*val for index 0, 1, 2, 3
     */
    // This is used to fix float artifacts for zero-valued components.
    const _calculateExactResult = [
      function realPos(val: number): ComplexType {
        return new Complex(val, 0);
      },
      function imagPos(val: number): ComplexType {
        return new Complex(0, val);
      },
      function realNeg(val: number): ComplexType {
        return new Complex(-val, 0);
      },
      function imagNeg(val: number): ComplexType {
        return new Complex(0, -val);
      },
    ];

    /**
     * Calculate the nth root of a Complex Number a using De Movire's Theorem.
     * @param  {Complex} a
     * @param  {number} root
     * @return {Array} array of n Complex Roots
     */
    function _nthComplexRoots(a: number | ComplexType, root: number): ComplexType[] {
      if (root < 0) throw new Error('Root must be greater than zero');
      if (root === 0) throw new Error('Root must be non-zero');
      if (root % 1 !== 0) throw new Error('Root must be an integer');
      if (a === 0 || (a as ComplexType).abs() === 0) return [new Complex(0, 0)];
      // one Complex per root, about eight times the size of a number
      assertAllocSize('nthRoots', [root, 8]);
      const aIsNumeric = typeof a === 'number';
      // NaN sentinel for off-axis complex values (no exact half-pi offset);
      // (NaN + 4k)/root is NaN, so the exact-result branch below is skipped —
      // matching the prior behaviour when `offset` was left undefined.
      let offset = NaN;
      // determine the offset (argument of a)/(pi/2)
      if (aIsNumeric || (a as ComplexType).re === 0 || (a as ComplexType).im === 0) {
        if (aIsNumeric) {
          offset = 2 * +((a as number) < 0); // numeric value on the real axis
        } else if ((a as ComplexType).im === 0) {
          offset = 2 * +((a as ComplexType).re < 0); // complex value on the real axis
        } else {
          offset = 2 * +((a as ComplexType).im < 0) + 1; // complex value on the imaginary axis
        }
      }
      const arg = (a as ComplexType).arg();
      const abs = (a as ComplexType).abs();
      const roots: ComplexType[] = [];
      const r = Math.pow(abs, 1 / root);
      for (let k = 0; k < root; k++) {
        const halfPiFactor = (offset + 4 * k) / root;
        /**
         * If (offset + 4*k)/root is an integral multiple of pi/2
         * then we can produce a more exact result.
         */
        if (halfPiFactor === Math.round(halfPiFactor)) {
          roots.push(_calculateExactResult[halfPiFactor % 4](r));
          continue;
        }
        roots.push(Complex.fromPolar(r, (arg + 2 * Math.PI * k) / root));
      }
      return roots;
    }

    /**
     * Calculate the nth roots of a value.
     * An nth root of a positive real number A,
     * is a positive real solution of the equation "x^root = A".
     * This function returns an array of Complex values.
     * Note that currently the precision of Complex numbers are limited
     * to the precision of a 64-bit IEEE floating point, so even if the input
     * is a BigNumber with greater precision, rounding to 64 bits will occur
     * in computing the nth roots.
     *
     * Syntax:
     *
     *    math.nthRoots(x)
     *    math.nthRoots(x, root)
     *
     * Examples:
     *
     *    math.nthRoots(1)
     *    // returns [
     *    //   {re: 1, im: 0},
     *    //   {re: -1, im: 0}
     *    // ]
     *    math.nthRoots(1, 3)
     *    // returns [
     *    //   { re: 1, im: 0 },
     *    //   { re: -0.4999999999999998, im: 0.8660254037844387 },
     *    //   { re: -0.5000000000000004, im: -0.8660254037844385 }
     *    // ]
     *
     * See also:
     *
     *    nthRoot, pow, sqrt
     *
     * @param {number | BigNumber | Fraction | Complex} x Number to be rounded
     * @param {number} [root=2] Optional root, default value is 2
     * @return {number | BigNumber | Fraction | Complex} Returns the nth roots
     */
    return typed(name, {
      Complex: function (x: ComplexType): ComplexType[] {
        return _nthComplexRoots(x, 2);
      },
      'Complex, number': _nthComplexRoots,
    }) as TypedFunction;
  }
);
