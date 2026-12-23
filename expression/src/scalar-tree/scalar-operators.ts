/**
 * Unified registry of built-in scalar operators for symbolic regression and
 * scalar expression trees.
 *
 * This module is the single source of truth for every scalar operator's name,
 * arity, primal evaluation, exact analytical derivative, LaTeX formatting,
 * SI dimension rule, expression-AST bridge mapping, and default complexity
 * weight. The builder, enumerator, structural utilities, evaluator, tape
 * compiler, gradient compiler, dimensional analyzer, and expression-node bridge
 * all read from this registry instead of maintaining parallel tables.
 *
 * @packageDocumentation
 */

import { DUAL_UNARY_RULES } from '@danielsimonjr/mathts-core';
import { hasOwnProperty } from '@danielsimonjr/mathts-core/internal';
import {
  DIMENSIONLESS_RULE,
  PRESERVE,
  defineBinaryOperator,
  defineUnaryOperator,
  scaleRule,
  type ScalarBinaryOperatorSpec,
  type ScalarNaryOperatorSpec,
  type ScalarOperatorSpec,
  type ScalarUnaryOperatorSpec,
} from './scalar-operator-spec.js';
import {
  NONSMOOTH_BINARY_OPERATORS,
  NONSMOOTH_NARY_OPERATORS,
  NONSMOOTH_UNARY_OPERATORS,
} from './scalar-nonsmooth-operators.js';
import { tupleOperatorSpec } from './scalar-tuple-operator.js';

/** Built-in binary (and n-ary fold) scalar operators, keyed by `op` name. */
export const SCALAR_BINARY_OPERATORS = Object.freeze({
  '+': defineBinaryOperator({
    name: '+',
    exactArity: false,
    emptyIdentity: 0,
    evaluate: (left, right) => left + right,
    gradientLeft: () => 1,
    gradientRight: () => 1,
    tex: (left, right) => `${left}+${right}`,
    customTex: false,
    dimension: Object.freeze({ kind: 'same' as const }),
    bridge: Object.freeze({ nodeType: 'OperatorNode' as const, fn: 'add' }),
  }),
  '-': defineBinaryOperator({
    name: '-',
    exactArity: false,
    emptyIdentity: 0,
    evaluate: (left, right) => left - right,
    gradientLeft: () => 1,
    gradientRight: () => -1,
    tex: (left, right) => `${left}-${right}`,
    customTex: false,
    dimension: Object.freeze({ kind: 'same' as const }),
    bridge: Object.freeze({ nodeType: 'OperatorNode' as const, fn: 'subtract' }),
  }),
  '*': defineBinaryOperator({
    name: '*',
    exactArity: false,
    emptyIdentity: 1,
    evaluate: (left, right) => left * right,
    gradientLeft: (_left, right) => right,
    gradientRight: (left) => left,
    tex: (left, right) => `${left}\\cdot${right}`,
    customTex: false,
    dimension: Object.freeze({ kind: 'add' as const }),
    bridge: Object.freeze({ nodeType: 'OperatorNode' as const, fn: 'multiply' }),
  }),
  '/': defineBinaryOperator({
    name: '/',
    exactArity: false,
    emptyIdentity: 1,
    evaluate: (left, right) => left / right,
    gradientLeft: (_left, right) => 1 / right,
    gradientRight: (left, right, value) => (left === 0 ? 0 : -value / right),
    tex: (left, right) => `\\frac{${left}}{${right}}`,
    customTex: false,
    dimension: Object.freeze({ kind: 'subtract' as const }),
    bridge: Object.freeze({ nodeType: 'OperatorNode' as const, fn: 'divide' }),
  }),
  '^': defineBinaryOperator({
    name: '^',
    exactArity: true,
    evaluate: (left, right) => Math.pow(left, right),
    gradientLeft: (left, right) => right * Math.pow(left, right - 1),
    gradientRight: (left, _right, value) => value * Math.log(left),
    tex: (left, right) => `{${left}}^{${right}}`,
    customTex: false,
    dimension: Object.freeze({ kind: 'power' as const }),
    bridge: Object.freeze({ nodeType: 'OperatorNode' as const, fn: 'pow' }),
  }),
  pow_abs: defineBinaryOperator({
    name: 'pow_abs',
    exactArity: true,
    evaluate: (left, right) => Math.pow(Math.abs(left), right),
    gradientLeft: (left, right) => right * Math.pow(Math.abs(left), right - 1) * Math.sign(left),
    gradientRight: (left, _right, value) => value * Math.log(Math.abs(left)),
    tex: (left, right) => `{\\left|${left}\\right|}^{${right}}`,
    customTex: true,
    dimension: Object.freeze({ kind: 'power' as const }),
    bridge: Object.freeze({ nodeType: 'FunctionNode' as const, fn: 'pow_abs' }),
  }),
  // --- Extrema, remainder, comparisons, logicals and `cond` (#1646) ---
  ...NONSMOOTH_BINARY_OPERATORS,
});

/** Built-in unary scalar operators, keyed by lowered MathTS call name. */
export const SCALAR_UNARY_OPERATORS = Object.freeze({
  // --- Original 13 lowered unary operators (preserve exact order) ---
  exp: defineUnaryOperator({
    name: 'exp',
    evaluate: DUAL_UNARY_RULES.exp.primal,
    gradient: DUAL_UNARY_RULES.exp.deriv,
    tex: (a) => `\\exp\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS_RULE,
  }),
  log: defineUnaryOperator({
    name: 'log',
    evaluate: DUAL_UNARY_RULES.log.primal,
    gradient: DUAL_UNARY_RULES.log.deriv,
    tex: (a) => `\\ln\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS_RULE,
  }),
  log2: defineUnaryOperator({
    name: 'log2',
    evaluate: DUAL_UNARY_RULES.log2.primal,
    gradient: DUAL_UNARY_RULES.log2.deriv,
    tex: (a) => `\\log_{2}\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS_RULE,
  }),
  log10: defineUnaryOperator({
    name: 'log10',
    evaluate: DUAL_UNARY_RULES.log10.primal,
    gradient: DUAL_UNARY_RULES.log10.deriv,
    tex: (a) => `\\log_{10}\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS_RULE,
  }),
  sin: defineUnaryOperator({
    name: 'sin',
    evaluate: DUAL_UNARY_RULES.sin.primal,
    gradient: DUAL_UNARY_RULES.sin.deriv,
    tex: (a) => `\\sin\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS_RULE,
  }),
  cos: defineUnaryOperator({
    name: 'cos',
    evaluate: DUAL_UNARY_RULES.cos.primal,
    gradient: DUAL_UNARY_RULES.cos.deriv,
    tex: (a) => `\\cos\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS_RULE,
  }),
  tan: defineUnaryOperator({
    name: 'tan',
    evaluate: DUAL_UNARY_RULES.tan.primal,
    gradient: DUAL_UNARY_RULES.tan.deriv,
    tex: (a) => `\\tan\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS_RULE,
  }),
  sinh: defineUnaryOperator({
    name: 'sinh',
    evaluate: DUAL_UNARY_RULES.sinh.primal,
    gradient: DUAL_UNARY_RULES.sinh.deriv,
    tex: (a) => `\\sinh\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS_RULE,
  }),
  cosh: defineUnaryOperator({
    name: 'cosh',
    evaluate: DUAL_UNARY_RULES.cosh.primal,
    gradient: DUAL_UNARY_RULES.cosh.deriv,
    tex: (a) => `\\cosh\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS_RULE,
  }),
  tanh: defineUnaryOperator({
    name: 'tanh',
    evaluate: DUAL_UNARY_RULES.tanh.primal,
    gradient: DUAL_UNARY_RULES.tanh.deriv,
    tex: (a) => `\\tanh\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS_RULE,
  }),
  abs: defineUnaryOperator({
    name: 'abs',
    evaluate: DUAL_UNARY_RULES.abs.primal,
    gradient: DUAL_UNARY_RULES.abs.deriv,
    tex: (a) => `\\left|${a}\\right|`,
    customTex: false,
    dimension: PRESERVE,
  }),
  sqrt: defineUnaryOperator({
    name: 'sqrt',
    evaluate: DUAL_UNARY_RULES.sqrt.primal,
    gradient: DUAL_UNARY_RULES.sqrt.deriv,
    tex: (a) => `\\sqrt{${a}}`,
    customTex: false,
    dimension: scaleRule(1n, 2n),
  }),
  atan: defineUnaryOperator({
    name: 'atan',
    evaluate: DUAL_UNARY_RULES.atan.primal,
    gradient: DUAL_UNARY_RULES.atan.deriv,
    tex: (a) => `\\tan^{-1}\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS_RULE,
  }),
  // --- Smooth & algebraic unary operators (#1645) ---
  inv: defineUnaryOperator({
    name: 'inv',
    evaluate: DUAL_UNARY_RULES.reciprocal.primal,
    gradient: DUAL_UNARY_RULES.reciprocal.deriv,
    tex: (a) => `\\left(${a}\\right)^{-1}`,
    customTex: false,
    dimension: scaleRule(-1n),
  }),
  square: defineUnaryOperator({
    name: 'square',
    evaluate: DUAL_UNARY_RULES.square.primal,
    gradient: DUAL_UNARY_RULES.square.deriv,
    tex: (a) => `\\left(${a}\\right)^2`,
    customTex: false,
    dimension: scaleRule(2n),
  }),
  cube: defineUnaryOperator({
    name: 'cube',
    evaluate: DUAL_UNARY_RULES.cube.primal,
    gradient: DUAL_UNARY_RULES.cube.deriv,
    tex: (a) => `\\left(${a}\\right)^3`,
    customTex: false,
    dimension: scaleRule(3n),
  }),
  cbrt: defineUnaryOperator({
    name: 'cbrt',
    evaluate: DUAL_UNARY_RULES.cbrt.primal,
    gradient: DUAL_UNARY_RULES.cbrt.deriv,
    tex: (a) => `\\sqrt[3]{${a}}`,
    customTex: false,
    dimension: scaleRule(1n, 3n),
  }),
  neg: defineUnaryOperator({
    name: 'neg',
    evaluate: (x) => -x,
    gradient: () => -1,
    tex: (a) => `-\\left(${a}\\right)`,
    customTex: true,
    dimension: PRESERVE,
  }),
  asin: defineUnaryOperator({
    name: 'asin',
    evaluate: DUAL_UNARY_RULES.asin.primal,
    gradient: DUAL_UNARY_RULES.asin.deriv,
    tex: (a) => `\\sin^{-1}\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS_RULE,
  }),
  acos: defineUnaryOperator({
    name: 'acos',
    evaluate: DUAL_UNARY_RULES.acos.primal,
    gradient: DUAL_UNARY_RULES.acos.deriv,
    tex: (a) => `\\cos^{-1}\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS_RULE,
  }),
  asinh: defineUnaryOperator({
    name: 'asinh',
    evaluate: DUAL_UNARY_RULES.asinh.primal,
    gradient: DUAL_UNARY_RULES.asinh.deriv,
    tex: (a) => `\\sinh^{-1}\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS_RULE,
  }),
  acosh: defineUnaryOperator({
    name: 'acosh',
    evaluate: DUAL_UNARY_RULES.acosh.primal,
    gradient: DUAL_UNARY_RULES.acosh.deriv,
    tex: (a) => `\\cosh^{-1}\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS_RULE,
  }),
  atanh: defineUnaryOperator({
    name: 'atanh',
    evaluate: DUAL_UNARY_RULES.atanh.primal,
    gradient: DUAL_UNARY_RULES.atanh.deriv,
    tex: (a) => `\\tanh^{-1}\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS_RULE,
  }),
  erf: defineUnaryOperator({
    name: 'erf',
    evaluate: DUAL_UNARY_RULES.erf.primal,
    gradient: DUAL_UNARY_RULES.erf.deriv,
    tex: (a) => `erf\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS_RULE,
  }),
  erfc: defineUnaryOperator({
    name: 'erfc',
    evaluate: DUAL_UNARY_RULES.erfc.primal,
    gradient: DUAL_UNARY_RULES.erfc.deriv,
    tex: (a) => `\\mathrm{erfc}\\left(${a}\\right)`,
    customTex: true,
    dimension: DIMENSIONLESS_RULE,
  }),
  gamma: defineUnaryOperator({
    name: 'gamma',
    evaluate: DUAL_UNARY_RULES.gamma.primal,
    gradient: DUAL_UNARY_RULES.gamma.deriv,
    tex: (a) => `\\Gamma\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS_RULE,
  }),
  log1p: defineUnaryOperator({
    name: 'log1p',
    evaluate: DUAL_UNARY_RULES.log1p.primal,
    gradient: DUAL_UNARY_RULES.log1p.deriv,
    tex: (a) => `\\ln\\left(${a}+1\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS_RULE,
  }),
  // --- Safe *_abs variants (PySR 2.7.3 / SymbolicRegression.jl) ---
  sqrt_abs: defineUnaryOperator({
    name: 'sqrt_abs',
    evaluate: (x) => Math.sqrt(Math.abs(x)),
    gradient: (x, y) => Math.sign(x) / (2 * y),
    tex: (a) => `\\sqrt{\\left|${a}\\right|}`,
    customTex: true,
    dimension: scaleRule(1n, 2n),
  }),
  log_abs: defineUnaryOperator({
    name: 'log_abs',
    evaluate: (x) => Math.log(Math.abs(x)),
    gradient: (x) => 1 / x,
    tex: (a) => `\\ln\\left(\\left|${a}\\right|\\right)`,
    customTex: true,
    dimension: DIMENSIONLESS_RULE,
  }),
  log2_abs: defineUnaryOperator({
    name: 'log2_abs',
    evaluate: (x) => Math.log2(Math.abs(x)),
    gradient: (x) => 1 / (x * Math.LN2),
    tex: (a) => `\\log_{2}\\left(\\left|${a}\\right|\\right)`,
    customTex: true,
    dimension: DIMENSIONLESS_RULE,
  }),
  log10_abs: defineUnaryOperator({
    name: 'log10_abs',
    evaluate: (x) => Math.log10(Math.abs(x)),
    gradient: (x) => 1 / (x * Math.LN10),
    tex: (a) => `\\log_{10}\\left(\\left|${a}\\right|\\right)`,
    customTex: true,
    dimension: DIMENSIONLESS_RULE,
  }),
  log1p_abs: defineUnaryOperator({
    name: 'log1p_abs',
    evaluate: (x) => Math.log1p(Math.abs(x)),
    gradient: (x) => Math.sign(x) / (Math.abs(x) + 1),
    tex: (a) => `\\ln\\left(\\left|${a}\\right|+1\\right)`,
    customTex: true,
    dimension: DIMENSIONLESS_RULE,
  }),
  acosh_abs: defineUnaryOperator({
    name: 'acosh_abs',
    evaluate: (x) => Math.acosh(Math.abs(x) + 1),
    gradient: (x) => {
      const a = Math.abs(x);
      return Math.sign(x) / Math.sqrt(a * (a + 2));
    },
    tex: (a) => `\\cosh^{-1}\\left(\\left|${a}\\right|+1\\right)`,
    customTex: true,
    dimension: DIMENSIONLESS_RULE,
  }),
  // --- Steps, `relu` and `atanh_clip` (#1646) ---
  ...NONSMOOTH_UNARY_OPERATORS,
});

/** Built-in scalar operators with exactly three arguments, keyed by `op` name. */
export const SCALAR_NARY_OPERATORS = NONSMOOTH_NARY_OPERATORS;

/** All built-in scalar binary operator names (`+ - * / ^ pow_abs max min mod ...`). */
export type ScalarBinaryOperatorName = keyof typeof SCALAR_BINARY_OPERATORS;

/** All built-in lowered unary scalar function names. */
export type ScalarUnaryOperatorName = keyof typeof SCALAR_UNARY_OPERATORS;

/** All built-in names of operators with three arguments (`clamp fma muladd`). */
export type ScalarNaryOperatorName = keyof typeof SCALAR_NARY_OPERATORS;

declare const CUSTOM_OPERATOR_NAME: unique symbol;

/**
 * Name of an operator registered with `defineScalarOperator`. The brand is a
 * type only: at run time the name is a plain string. Take it from
 * `descriptor.name`.
 */
export type CustomScalarOperatorName = string & { readonly [CUSTOM_OPERATOR_NAME]: true };

/** Combined map of all built-in scalar operators, keyed by canonical name. */
export const SCALAR_OPERATORS: Readonly<Record<string, ScalarOperatorSpec>> = Object.freeze({
  ...SCALAR_BINARY_OPERATORS,
  ...SCALAR_NARY_OPERATORS,
  ...SCALAR_UNARY_OPERATORS,
});

/** Ordered list of all built-in binary operator names. */
export const SCALAR_BINARY_OPERATOR_NAMES: readonly ScalarBinaryOperatorName[] = Object.freeze(
  Object.keys(SCALAR_BINARY_OPERATORS) as ScalarBinaryOperatorName[]
);

/** Ordered list of all built-in lowered unary operator names. */
export const SCALAR_UNARY_OPERATOR_NAMES: readonly ScalarUnaryOperatorName[] = Object.freeze(
  Object.keys(SCALAR_UNARY_OPERATORS) as ScalarUnaryOperatorName[]
);

/** Ordered list of all built-in names of operators with three arguments. */
export const SCALAR_NARY_OPERATOR_NAMES: readonly ScalarNaryOperatorName[] = Object.freeze(
  Object.keys(SCALAR_NARY_OPERATORS) as ScalarNaryOperatorName[]
);

const BRIDGE_FN_INDEX: ReadonlyMap<string, ScalarOperatorSpec> = (() => {
  const map = new Map<string, ScalarOperatorSpec>();
  for (const spec of Object.values(SCALAR_OPERATORS)) {
    map.set(spec.bridge.fn, spec);
  }
  // Expression `parse('ln(x)')` yields FunctionNode('ln', [x]), which maps to natural `log`.
  map.set('ln', SCALAR_UNARY_OPERATORS.log);
  // `x > y` in the expression language is the operator node `larger`.
  map.set('larger', SCALAR_BINARY_OPERATORS.greater);
  map.set('largerEq', SCALAR_BINARY_OPERATORS.greater_equal);
  map.set('smaller', SCALAR_BINARY_OPERATORS.less);
  map.set('smallerEq', SCALAR_BINARY_OPERATORS.less_equal);
  return map;
})();

/** Operators registered at run time by `defineScalarOperator`, keyed by name. */
const customOperators = new Map<string, ScalarOperatorSpec>();

/**
 * Adds a run-time entry. The caller (`defineScalarOperator`) has validated it.
 * @internal
 */
export function addCustomOperatorSpec(spec: ScalarOperatorSpec): void {
  customOperators.set(spec.name, spec);
}

/**
 * Removes a run-time entry; `false` when the name is not a custom operator.
 * @internal
 */
export function deleteCustomOperatorSpec(name: string): boolean {
  return customOperators.delete(name);
}

/**
 * The run-time entry called `name`. A built-in is never returned.
 * @internal
 */
export function customOperatorSpec(name: string): ScalarOperatorSpec | undefined {
  return customOperators.get(name);
}

/**
 * Names of the operators registered at run time, in registration order.
 * @internal
 */
export function customOperatorNames(): readonly string[] {
  return [...customOperators.keys()];
}

/**
 * Whether `name` is taken by a built-in, by an expression-AST bridge name of a
 * built-in (`add`, `ln`), or by a custom operator.
 * @internal
 */
export function scalarOperatorNameTaken(name: string): boolean {
  return hasOwnProperty(SCALAR_OPERATORS, name) || BRIDGE_FN_INDEX.has(name);
}

function isBinarySpec(spec: ScalarOperatorSpec): spec is ScalarBinaryOperatorSpec {
  return spec.arity === 2;
}

function isUnarySpec(spec: ScalarOperatorSpec): spec is ScalarUnaryOperatorSpec {
  return spec.arity === 1;
}

function isNarySpec(spec: ScalarOperatorSpec): spec is ScalarNaryOperatorSpec {
  return spec.arity >= 3;
}

/**
 * Type guard checking whether `name` is a registered scalar binary operator
 * (built-in, or custom with arity 2).
 *
 * @example
 * ```ts
 * import { hasScalarBinaryOperator } from '@danielsimonjr/mathts-expression';
 * hasScalarBinaryOperator('pow_abs'); // true
 * hasScalarBinaryOperator('unknown'); // false
 * ```
 */
export function hasScalarBinaryOperator(
  name: string
): name is ScalarBinaryOperatorName | CustomScalarOperatorName {
  return getScalarBinaryOperator(name) !== undefined;
}

/**
 * Type guard checking whether `name` is a registered lowered scalar unary operator
 * (built-in, or custom with arity 1).
 *
 * @example
 * ```ts
 * import { hasScalarUnaryOperator } from '@danielsimonjr/mathts-expression';
 * hasScalarUnaryOperator('erf'); // true
 * hasScalarUnaryOperator('ln'); // false (lowered name is 'log')
 * ```
 */
export function hasScalarUnaryOperator(
  name: string
): name is ScalarUnaryOperatorName | CustomScalarOperatorName {
  return getScalarUnaryOperator(name) !== undefined;
}

/**
 * Type guard checking whether `name` is a registered operator with three or more
 * arguments (built-in, or custom).
 *
 * @example
 * ```ts
 * import { hasScalarNaryOperator } from '@danielsimonjr/mathts-expression';
 * hasScalarNaryOperator('clamp'); // true
 * hasScalarNaryOperator('max'); // false (binary)
 * ```
 */
export function hasScalarNaryOperator(
  name: string
): name is ScalarNaryOperatorName | CustomScalarOperatorName {
  return getScalarNaryOperator(name) !== undefined;
}

/**
 * Look up a registered binary scalar operator specification by canonical name.
 *
 * @example
 * ```ts
 * import { getScalarBinaryOperator } from '@danielsimonjr/mathts-expression';
 * getScalarBinaryOperator('pow_abs')?.evaluate(-2, 3); // 8
 * ```
 */
export function getScalarBinaryOperator(name: string): ScalarBinaryOperatorSpec | undefined {
  if (typeof name !== 'string') return undefined;
  if (hasOwnProperty(SCALAR_BINARY_OPERATORS, name)) {
    return SCALAR_BINARY_OPERATORS[name as ScalarBinaryOperatorName];
  }
  const custom = customOperators.get(name);
  return custom !== undefined && isBinarySpec(custom) ? custom : undefined;
}

/**
 * Look up a registered unary scalar operator specification by lowered canonical name.
 *
 * @example
 * ```ts
 * import { getScalarUnaryOperator } from '@danielsimonjr/mathts-expression';
 * getScalarUnaryOperator('square')?.evaluate(3); // 9
 * ```
 */
export function getScalarUnaryOperator(name: string): ScalarUnaryOperatorSpec | undefined {
  if (typeof name !== 'string') return undefined;
  if (hasOwnProperty(SCALAR_UNARY_OPERATORS, name)) {
    return SCALAR_UNARY_OPERATORS[name as ScalarUnaryOperatorName];
  }
  const custom = customOperators.get(name);
  return custom !== undefined && isUnarySpec(custom) ? custom : undefined;
}

/**
 * Look up a registered operator with three or more arguments by canonical name.
 *
 * @example
 * ```ts
 * import { getScalarNaryOperator } from '@danielsimonjr/mathts-expression';
 * getScalarNaryOperator('clamp')?.evaluate(5, 0, 3); // 3
 * ```
 */
export function getScalarNaryOperator(name: string): ScalarNaryOperatorSpec | undefined {
  if (typeof name !== 'string') return undefined;
  if (hasOwnProperty(SCALAR_NARY_OPERATORS, name)) {
    return SCALAR_NARY_OPERATORS[name as ScalarNaryOperatorName];
  }
  const custom = customOperators.get(name);
  if (custom !== undefined) return isNarySpec(custom) ? custom : undefined;
  return tupleOperatorSpec(name);
}

/**
 * Look up any registered scalar operator (built-in or custom) by canonical name.
 *
 * @example
 * ```ts
 * import { getScalarOperator } from '@danielsimonjr/mathts-expression';
 * getScalarOperator('inv')?.arity; // 1
 * getScalarOperator('pow_abs')?.arity; // 2
 * getScalarOperator('fma')?.arity; // 3
 * ```
 */
export function getScalarOperator(name: string): ScalarOperatorSpec | undefined {
  if (typeof name !== 'string') return undefined;
  return hasOwnProperty(SCALAR_OPERATORS, name)
    ? SCALAR_OPERATORS[name]
    : (customOperators.get(name) ?? tupleOperatorSpec(name));
}

/**
 * Look up a registered scalar operator by its expression-AST bridge function name
 * (e.g. `'add'` -> `'+'`, `'pow'` -> `'^'`, `'ln'` -> `'log'`, `'pow_abs'` -> `'pow_abs'`).
 *
 * @example
 * ```ts
 * import { getScalarOperatorByBridgeFn } from '@danielsimonjr/mathts-expression';
 * getScalarOperatorByBridgeFn('multiply')?.name; // '*'
 * getScalarOperatorByBridgeFn('ln')?.name; // 'log'
 * ```
 */
export function getScalarOperatorByBridgeFn(fnName: string): ScalarOperatorSpec | undefined {
  return typeof fnName === 'string'
    ? (BRIDGE_FN_INDEX.get(fnName) ?? customOperators.get(fnName))
    : undefined;
}
