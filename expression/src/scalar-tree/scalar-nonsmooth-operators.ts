/**
 * Non-smooth and logical scalar operators with the definitions of PySR 2.7.3 /
 * SymbolicRegression.jl 2.7.2 (`src/Operators.jl`) and Julia `Base`.
 *
 * Conventions:
 *
 * - A comparison or logical operator returns `1` or `0`. A `NaN` operand
 *   compares false, so the result is `0`, not `NaN`. An argument of a logical
 *   operator is true when it is greater than zero.
 * - `cond(x, y)` is `y` when `x > 0` and `0` otherwise, also when `y` is not
 *   finite. It is not the matrix condition number `cond`.
 * - `round` rounds a tie to the even integer (`round(2.5)` is 2), as Julia does.
 *   MathTS `round` rounds a tie away from zero; `rint` is the equal function.
 * - `mod` is floored: a non-zero result has the sign of the divisor.
 * - `fma` and `muladd` both compute `x*y + z` with two roundings. JavaScript has
 *   no single-rounding `fma`.
 * - Gradients are the almost-everywhere derivatives. At a kink they take the
 *   ForwardDiff.jl choice: the first argument of `max` and the second of `min` on
 *   a tie, and `hi` for `clamp` when `x` equals `hi`. `relu` has derivative `0` at
 *   `0`, as in JAX and PyTorch. A step function has derivative `0` everywhere.
 *
 * @packageDocumentation
 */

import {
  DIMENSIONLESS_RULE,
  PRESERVE,
  defineBinaryOperator,
  defineNaryOperator,
  defineUnaryOperator,
  type ScalarArgumentDimensionRule,
  type ScalarBridgeTarget,
} from './scalar-operator-spec.js';

const EQUAL_FIRST: ScalarArgumentDimensionRule = Object.freeze({ kind: 'equal', result: 'first' });
const EQUAL_TO_DIMENSIONLESS: ScalarArgumentDimensionRule = Object.freeze({
  kind: 'equal',
  result: 'dimensionless',
});
const ANY_TO_DIMENSIONLESS = Object.freeze({ kind: 'any-to-dimensionless' as const });
const PRODUCT_SUM: ScalarArgumentDimensionRule = Object.freeze({ kind: 'product-sum' });

const STEP_FIRST: readonly number[] = Object.freeze([0]);
const STEP_BOTH: readonly number[] = Object.freeze([0, 1]);

const zeroGradient = (): number => 0;

function functionNode(fn: string): ScalarBridgeTarget {
  return Object.freeze({ nodeType: 'FunctionNode' as const, fn });
}

/** Rounds to the nearest integer, a tie to the even one. */
function roundHalfToEven(x: number): number {
  return Math.abs(x % 1) === 0.5 ? 2 * Math.round(x / 2) : Math.round(x);
}

/**
 * Julia `Base.mod`: exact remainder moved to the sign of `y`; `NaN` for `y = 0`,
 * and `x` for an infinite `y`.
 */
function modFloored(x: number, y: number): number {
  const r = x % y;
  if (y === Infinity || y === -Infinity) return r;
  if (r === 0) return y < 0 ? -0 : 0;
  return r > 0 !== y > 0 ? r + y : r;
}

function comparison<const Name extends string>(
  name: Name,
  symbol: string,
  holds: (left: number, right: number) => boolean
) {
  return defineBinaryOperator({
    name,
    exactArity: true,
    evaluate: (left, right) => (holds(left, right) ? 1 : 0),
    gradientLeft: zeroGradient,
    gradientRight: zeroGradient,
    tex: (left, right) => `\\left[${left}${symbol}${right}\\right]`,
    customTex: true,
    dimension: EQUAL_TO_DIMENSIONLESS,
    bridge: functionNode(name),
    stepArguments: STEP_BOTH,
  });
}

/** Extrema, floored remainder, comparisons, logicals and `cond`. */
export const NONSMOOTH_BINARY_OPERATORS = Object.freeze({
  max: defineBinaryOperator({
    name: 'max',
    exactArity: true,
    evaluate: (left, right) => Math.max(left, right),
    gradientLeft: (left, right) => (left >= right ? 1 : 0),
    gradientRight: (left, right) => (left >= right ? 0 : 1),
    tex: (left, right) => `\\max\\left(${left},${right}\\right)`,
    customTex: true,
    dimension: EQUAL_FIRST,
    bridge: functionNode('max'),
    commutativeArguments: 2,
  }),
  min: defineBinaryOperator({
    name: 'min',
    exactArity: true,
    evaluate: (left, right) => Math.min(left, right),
    gradientLeft: (left, right) => (left < right ? 1 : 0),
    gradientRight: (left, right) => (left < right ? 0 : 1),
    tex: (left, right) => `\\min\\left(${left},${right}\\right)`,
    customTex: true,
    dimension: EQUAL_FIRST,
    bridge: functionNode('min'),
    commutativeArguments: 2,
  }),
  mod: defineBinaryOperator({
    name: 'mod',
    exactArity: true,
    evaluate: modFloored,
    gradientLeft: () => 1,
    gradientRight: (left, right) => -Math.floor(left / right),
    tex: (left, right) => `\\left(${left}\\right)\\bmod\\left(${right}\\right)`,
    customTex: true,
    dimension: EQUAL_FIRST,
    bridge: functionNode('mod'),
  }),
  greater: comparison('greater', '>', (left, right) => left > right),
  greater_equal: comparison('greater_equal', '\\ge', (left, right) => left >= right),
  less: comparison('less', '<', (left, right) => left < right),
  less_equal: comparison('less_equal', '\\le', (left, right) => left <= right),
  logical_and: defineBinaryOperator({
    name: 'logical_and',
    exactArity: true,
    evaluate: (left, right) => (left > 0 && right > 0 ? 1 : 0),
    gradientLeft: zeroGradient,
    gradientRight: zeroGradient,
    tex: (left, right) => `\\left[${left}>0\\wedge${right}>0\\right]`,
    customTex: true,
    dimension: ANY_TO_DIMENSIONLESS,
    bridge: functionNode('logical_and'),
    stepArguments: STEP_BOTH,
    commutativeArguments: 2,
  }),
  logical_or: defineBinaryOperator({
    name: 'logical_or',
    exactArity: true,
    evaluate: (left, right) => (left > 0 || right > 0 ? 1 : 0),
    gradientLeft: zeroGradient,
    gradientRight: zeroGradient,
    tex: (left, right) => `\\left[${left}>0\\vee${right}>0\\right]`,
    customTex: true,
    dimension: ANY_TO_DIMENSIONLESS,
    bridge: functionNode('logical_or'),
    stepArguments: STEP_BOTH,
    commutativeArguments: 2,
  }),
  cond: defineBinaryOperator({
    name: 'cond',
    exactArity: true,
    evaluate: (left, right) => (left > 0 ? right : 0),
    gradientLeft: zeroGradient,
    gradientRight: (left) => (left > 0 ? 1 : 0),
    tex: (left, right) => `\\left[${left}>0\\right]\\cdot\\left(${right}\\right)`,
    customTex: true,
    dimension: Object.freeze({ kind: 'select' as const, index: 1 }),
    // The expression language has `cond` as the matrix condition number, so the
    // bridge uses a name that the evaluator does not know.
    bridge: functionNode('scalar_cond'),
    stepArguments: STEP_FIRST,
  }),
});

/** Integer steps, `sign`, `relu` and the periodic `atanh_clip`. */
export const NONSMOOTH_UNARY_OPERATORS = Object.freeze({
  ceil: defineUnaryOperator({
    name: 'ceil',
    evaluate: Math.ceil,
    gradient: zeroGradient,
    tex: (a) => `\\left\\lceil${a}\\right\\rceil`,
    customTex: true,
    // The value depends on the unit of the argument, so a dimensional argument is an error.
    dimension: DIMENSIONLESS_RULE,
    stepArguments: STEP_FIRST,
  }),
  floor: defineUnaryOperator({
    name: 'floor',
    evaluate: Math.floor,
    gradient: zeroGradient,
    tex: (a) => `\\left\\lfloor${a}\\right\\rfloor`,
    customTex: true,
    dimension: DIMENSIONLESS_RULE,
    stepArguments: STEP_FIRST,
  }),
  round: defineUnaryOperator({
    name: 'round',
    evaluate: roundHalfToEven,
    gradient: zeroGradient,
    tex: (a) => `\\left\\lfloor${a}\\right\\rceil`,
    customTex: true,
    dimension: DIMENSIONLESS_RULE,
    // `rint` rounds ties to even; `round` in the expression language does not.
    bridge: functionNode('rint'),
    stepArguments: STEP_FIRST,
  }),
  sign: defineUnaryOperator({
    name: 'sign',
    evaluate: Math.sign,
    gradient: zeroGradient,
    tex: (a) => `\\mathrm{sign}\\left(${a}\\right)`,
    customTex: true,
    dimension: ANY_TO_DIMENSIONLESS,
    stepArguments: STEP_FIRST,
  }),
  relu: defineUnaryOperator({
    name: 'relu',
    evaluate: (x) => (x > 0 ? x : 0),
    gradient: (x) => (x > 0 ? 1 : 0),
    tex: (a) => `\\max\\left(0,${a}\\right)`,
    customTex: true,
    dimension: PRESERVE,
  }),
  atanh_clip: defineUnaryOperator({
    name: 'atanh_clip',
    evaluate: (x) => Math.atanh(modFloored(x + 1, 2) - 1),
    gradient: (x) => {
      const u = modFloored(x + 1, 2) - 1;
      return 1 / ((1 - u) * (1 + u));
    },
    tex: (a) => `\\tanh^{-1}\\left(\\left(${a}+1\\right)\\bmod 2-1\\right)`,
    customTex: true,
    dimension: DIMENSIONLESS_RULE,
  }),
});

const multiplyAdd = {
  arity: 3,
  evaluate: (x: number, y: number, z: number): number => x * y + z,
  gradient: ([x, y]: readonly number[]): readonly number[] => [y!, x!, 1],
  tex: (x: string, y: string, z: string): string =>
    `\\left(${x}\\right)\\cdot\\left(${y}\\right)+${z}`,
  customTex: true,
  dimension: PRODUCT_SUM,
  commutativeArguments: 2,
};

/** Operators with three arguments: `clamp(x, lo, hi)` and the two multiply-adds. */
export const NONSMOOTH_NARY_OPERATORS = Object.freeze({
  clamp: defineNaryOperator({
    name: 'clamp',
    arity: 3,
    // Julia order: the upper bound is tested first, so it wins when `lo > hi`.
    evaluate: (x, lo, hi) => (x > hi ? hi : x < lo ? lo : x),
    gradient: ([x, lo, hi]) => (x! >= hi! ? [0, 0, 1] : x! < lo! ? [0, 1, 0] : [1, 0, 0]),
    tex: (x, lo, hi) => `\\mathrm{clamp}\\left(${x},${lo},${hi}\\right)`,
    customTex: true,
    dimension: EQUAL_FIRST,
  }),
  fma: defineNaryOperator({ name: 'fma', ...multiplyAdd }),
  muladd: defineNaryOperator({ name: 'muladd', ...multiplyAdd }),
});
