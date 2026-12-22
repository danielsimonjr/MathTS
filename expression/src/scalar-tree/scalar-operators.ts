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

/** Dimension propagation rule for a unary scalar operator. */
export type ScalarUnaryDimensionRule =
  | { readonly kind: 'dimensionless' }
  | { readonly kind: 'preserve' }
  | { readonly kind: 'scale'; readonly numerator: bigint; readonly denominator: bigint };

/** Dimension propagation rule for a binary scalar operator. */
export type ScalarBinaryDimensionRule =
  | { readonly kind: 'same' }
  | { readonly kind: 'add' }
  | { readonly kind: 'subtract' }
  | { readonly kind: 'power' };

/** Mapping from a scalar operator to its expression AST node representation. */
export type ScalarBridgeTarget =
  | { readonly nodeType: 'OperatorNode'; readonly fn: string }
  | { readonly nodeType: 'FunctionNode'; readonly fn: string };

/** Specification of one unary operator in the scalar operator registry. */
export interface ScalarUnaryOperatorSpec<Name extends string = string> {
  /** Lowered canonical name stored on `{ kind: 'call', fn }`. */
  readonly name: Name;
  /** Fixed arity (1 for unary calls). */
  readonly arity: 1;
  /** Primal evaluation `f(x)`; returns `NaN` or `±Infinity` outside the real domain without throwing. */
  readonly evaluate: (x: number) => number;
  /** Exact first derivative `f'(x)` given `x` and `y = evaluate(x)`. */
  readonly gradient: (x: number, y: number) => number;
  /** LaTeX formatter taking the rendered argument string. */
  readonly tex: (argTex: string) => string;
  /** True when `scalarToTex` supplies a custom handler rather than delegating to `latexFunctions`. */
  readonly customTex: boolean;
  /** SI dimension propagation rule. */
  readonly dimension: ScalarUnaryDimensionRule;
  /** Expression AST node target for `scalarToNode` / `nodeToScalar`. */
  readonly bridge: ScalarBridgeTarget;
  /** Default node complexity weight (1 for all built-in operators). */
  readonly complexity: number;
}

/** Specification of one binary (or n-ary fold) operator in the scalar operator registry. */
export interface ScalarBinaryOperatorSpec<Name extends string = string> {
  /** Operator name stored on `{ kind: 'op', op }`. */
  readonly name: Name;
  /** Arity of the binary kernel (2). */
  readonly arity: 2;
  /** True when the operator requires strictly two arguments (`^`, `pow_abs`). */
  readonly exactArity: boolean;
  /** Identity returned for an empty n-ary fold (`0` for `+`/`-`, `1` for `*`/`/`). */
  readonly emptyIdentity?: number;
  /** Primal binary evaluation `f(left, right)` without throwing. */
  readonly evaluate: (left: number, right: number) => number;
  /** Exact partial derivative `∂f/∂left` given `(left, right, value = evaluate(left, right))`. */
  readonly gradientLeft: (left: number, right: number, value: number) => number;
  /** Exact partial derivative `∂f/∂right` given `(left, right, value = evaluate(left, right))`. */
  readonly gradientRight: (left: number, right: number, value: number) => number;
  /** LaTeX formatter taking the rendered left and right operand strings. */
  readonly tex: (leftTex: string, rightTex: string) => string;
  /** True when `scalarToTex` supplies a custom handler rather than delegating to `latexFunctions`. */
  readonly customTex: boolean;
  /** SI dimension propagation rule. */
  readonly dimension: ScalarBinaryDimensionRule;
  /** Expression AST node target for `scalarToNode` / `nodeToScalar`. */
  readonly bridge: ScalarBridgeTarget;
  /** Default node complexity weight (1 for all built-in operators). */
  readonly complexity: number;
}

/** Entry in the unified scalar operator registry (unary or binary). */
export type ScalarOperatorSpec = ScalarUnaryOperatorSpec | ScalarBinaryOperatorSpec;

const DIMENSIONLESS: ScalarUnaryDimensionRule = Object.freeze({ kind: 'dimensionless' });
const PRESERVE: ScalarUnaryDimensionRule = Object.freeze({ kind: 'preserve' });

function scaleRule(numerator: bigint, denominator: bigint = 1n): ScalarUnaryDimensionRule {
  return Object.freeze({ kind: 'scale', numerator, denominator });
}

function defineUnaryOperator<const Name extends string>(
  spec: Omit<ScalarUnaryOperatorSpec<Name>, 'arity' | 'bridge' | 'complexity'> & {
    readonly bridge?: ScalarBridgeTarget;
    readonly complexity?: number;
  }
): ScalarUnaryOperatorSpec<Name> {
  return Object.freeze({
    name: spec.name,
    arity: 1 as const,
    evaluate: spec.evaluate,
    gradient: spec.gradient,
    tex: spec.tex,
    customTex: spec.customTex,
    dimension: spec.dimension,
    bridge: spec.bridge ?? Object.freeze({ nodeType: 'FunctionNode' as const, fn: spec.name }),
    complexity: spec.complexity ?? 1,
  });
}

function defineBinaryOperator<const Name extends string>(
  spec: Omit<ScalarBinaryOperatorSpec<Name>, 'arity' | 'complexity'> & {
    readonly complexity?: number;
  }
): ScalarBinaryOperatorSpec<Name> {
  return Object.freeze({
    name: spec.name,
    arity: 2 as const,
    exactArity: spec.exactArity,
    ...(spec.emptyIdentity !== undefined ? { emptyIdentity: spec.emptyIdentity } : {}),
    evaluate: spec.evaluate,
    gradientLeft: spec.gradientLeft,
    gradientRight: spec.gradientRight,
    tex: spec.tex,
    customTex: spec.customTex,
    dimension: spec.dimension,
    bridge: spec.bridge,
    complexity: spec.complexity ?? 1,
  });
}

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
    dimension: DIMENSIONLESS,
  }),
  log: defineUnaryOperator({
    name: 'log',
    evaluate: DUAL_UNARY_RULES.log.primal,
    gradient: DUAL_UNARY_RULES.log.deriv,
    tex: (a) => `\\ln\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS,
  }),
  log2: defineUnaryOperator({
    name: 'log2',
    evaluate: DUAL_UNARY_RULES.log2.primal,
    gradient: DUAL_UNARY_RULES.log2.deriv,
    tex: (a) => `\\log_{2}\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS,
  }),
  log10: defineUnaryOperator({
    name: 'log10',
    evaluate: DUAL_UNARY_RULES.log10.primal,
    gradient: DUAL_UNARY_RULES.log10.deriv,
    tex: (a) => `\\log_{10}\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS,
  }),
  sin: defineUnaryOperator({
    name: 'sin',
    evaluate: DUAL_UNARY_RULES.sin.primal,
    gradient: DUAL_UNARY_RULES.sin.deriv,
    tex: (a) => `\\sin\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS,
  }),
  cos: defineUnaryOperator({
    name: 'cos',
    evaluate: DUAL_UNARY_RULES.cos.primal,
    gradient: DUAL_UNARY_RULES.cos.deriv,
    tex: (a) => `\\cos\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS,
  }),
  tan: defineUnaryOperator({
    name: 'tan',
    evaluate: DUAL_UNARY_RULES.tan.primal,
    gradient: DUAL_UNARY_RULES.tan.deriv,
    tex: (a) => `\\tan\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS,
  }),
  sinh: defineUnaryOperator({
    name: 'sinh',
    evaluate: DUAL_UNARY_RULES.sinh.primal,
    gradient: DUAL_UNARY_RULES.sinh.deriv,
    tex: (a) => `\\sinh\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS,
  }),
  cosh: defineUnaryOperator({
    name: 'cosh',
    evaluate: DUAL_UNARY_RULES.cosh.primal,
    gradient: DUAL_UNARY_RULES.cosh.deriv,
    tex: (a) => `\\cosh\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS,
  }),
  tanh: defineUnaryOperator({
    name: 'tanh',
    evaluate: DUAL_UNARY_RULES.tanh.primal,
    gradient: DUAL_UNARY_RULES.tanh.deriv,
    tex: (a) => `\\tanh\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS,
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
    dimension: DIMENSIONLESS,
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
    dimension: DIMENSIONLESS,
  }),
  acos: defineUnaryOperator({
    name: 'acos',
    evaluate: DUAL_UNARY_RULES.acos.primal,
    gradient: DUAL_UNARY_RULES.acos.deriv,
    tex: (a) => `\\cos^{-1}\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS,
  }),
  asinh: defineUnaryOperator({
    name: 'asinh',
    evaluate: DUAL_UNARY_RULES.asinh.primal,
    gradient: DUAL_UNARY_RULES.asinh.deriv,
    tex: (a) => `\\sinh^{-1}\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS,
  }),
  acosh: defineUnaryOperator({
    name: 'acosh',
    evaluate: DUAL_UNARY_RULES.acosh.primal,
    gradient: DUAL_UNARY_RULES.acosh.deriv,
    tex: (a) => `\\cosh^{-1}\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS,
  }),
  atanh: defineUnaryOperator({
    name: 'atanh',
    evaluate: DUAL_UNARY_RULES.atanh.primal,
    gradient: DUAL_UNARY_RULES.atanh.deriv,
    tex: (a) => `\\tanh^{-1}\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS,
  }),
  erf: defineUnaryOperator({
    name: 'erf',
    evaluate: DUAL_UNARY_RULES.erf.primal,
    gradient: DUAL_UNARY_RULES.erf.deriv,
    tex: (a) => `erf\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS,
  }),
  erfc: defineUnaryOperator({
    name: 'erfc',
    evaluate: DUAL_UNARY_RULES.erfc.primal,
    gradient: DUAL_UNARY_RULES.erfc.deriv,
    tex: (a) => `\\mathrm{erfc}\\left(${a}\\right)`,
    customTex: true,
    dimension: DIMENSIONLESS,
  }),
  gamma: defineUnaryOperator({
    name: 'gamma',
    evaluate: DUAL_UNARY_RULES.gamma.primal,
    gradient: DUAL_UNARY_RULES.gamma.deriv,
    tex: (a) => `\\Gamma\\left(${a}\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS,
  }),
  log1p: defineUnaryOperator({
    name: 'log1p',
    evaluate: DUAL_UNARY_RULES.log1p.primal,
    gradient: DUAL_UNARY_RULES.log1p.deriv,
    tex: (a) => `\\ln\\left(${a}+1\\right)`,
    customTex: false,
    dimension: DIMENSIONLESS,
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
    dimension: DIMENSIONLESS,
  }),
  log2_abs: defineUnaryOperator({
    name: 'log2_abs',
    evaluate: (x) => Math.log2(Math.abs(x)),
    gradient: (x) => 1 / (x * Math.LN2),
    tex: (a) => `\\log_{2}\\left(\\left|${a}\\right|\\right)`,
    customTex: true,
    dimension: DIMENSIONLESS,
  }),
  log10_abs: defineUnaryOperator({
    name: 'log10_abs',
    evaluate: (x) => Math.log10(Math.abs(x)),
    gradient: (x) => 1 / (x * Math.LN10),
    tex: (a) => `\\log_{10}\\left(\\left|${a}\\right|\\right)`,
    customTex: true,
    dimension: DIMENSIONLESS,
  }),
  log1p_abs: defineUnaryOperator({
    name: 'log1p_abs',
    evaluate: (x) => Math.log1p(Math.abs(x)),
    gradient: (x) => Math.sign(x) / (Math.abs(x) + 1),
    tex: (a) => `\\ln\\left(\\left|${a}\\right|+1\\right)`,
    customTex: true,
    dimension: DIMENSIONLESS,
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
    dimension: DIMENSIONLESS,
  }),
});

/** All built-in scalar binary operator names (`+ - * / ^ pow_abs`). */
export type ScalarBinaryOperatorName = keyof typeof SCALAR_BINARY_OPERATORS;

/** All built-in lowered unary scalar function names. */
export type ScalarUnaryOperatorName = keyof typeof SCALAR_UNARY_OPERATORS;

/** Combined map of all built-in scalar operators (binary + unary), keyed by canonical name. */
export const SCALAR_OPERATORS: Readonly<Record<string, ScalarOperatorSpec>> = Object.freeze({
  ...SCALAR_BINARY_OPERATORS,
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

const BRIDGE_FN_INDEX: ReadonlyMap<string, ScalarOperatorSpec> = (() => {
  const map = new Map<string, ScalarOperatorSpec>();
  for (const spec of Object.values(SCALAR_BINARY_OPERATORS)) {
    map.set(spec.bridge.fn, spec);
  }
  for (const spec of Object.values(SCALAR_UNARY_OPERATORS)) {
    map.set(spec.bridge.fn, spec);
  }
  // Expression `parse('ln(x)')` yields FunctionNode('ln', [x]), which maps to natural `log`.
  map.set('ln', SCALAR_UNARY_OPERATORS.log);
  return map;
})();

/**
 * Type guard checking whether `name` is a registered scalar binary operator.
 *
 * @example
 * ```ts
 * import { hasScalarBinaryOperator } from '@danielsimonjr/mathts-expression';
 * hasScalarBinaryOperator('pow_abs'); // true
 * hasScalarBinaryOperator('unknown'); // false
 * ```
 */
export function hasScalarBinaryOperator(name: string): name is ScalarBinaryOperatorName {
  return typeof name === 'string' && hasOwnProperty(SCALAR_BINARY_OPERATORS, name);
}

/**
 * Type guard checking whether `name` is a registered lowered scalar unary operator.
 *
 * @example
 * ```ts
 * import { hasScalarUnaryOperator } from '@danielsimonjr/mathts-expression';
 * hasScalarUnaryOperator('erf'); // true
 * hasScalarUnaryOperator('ln'); // false (lowered name is 'log')
 * ```
 */
export function hasScalarUnaryOperator(name: string): name is ScalarUnaryOperatorName {
  return typeof name === 'string' && hasOwnProperty(SCALAR_UNARY_OPERATORS, name);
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
  return hasScalarBinaryOperator(name) ? SCALAR_BINARY_OPERATORS[name] : undefined;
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
  return hasScalarUnaryOperator(name) ? SCALAR_UNARY_OPERATORS[name] : undefined;
}

/**
 * Look up any registered scalar operator (unary or binary) by canonical name.
 *
 * @example
 * ```ts
 * import { getScalarOperator } from '@danielsimonjr/mathts-expression';
 * getScalarOperator('inv')?.arity; // 1
 * getScalarOperator('pow_abs')?.arity; // 2
 * ```
 */
export function getScalarOperator(name: string): ScalarOperatorSpec | undefined {
  return typeof name === 'string' && hasOwnProperty(SCALAR_OPERATORS, name)
    ? SCALAR_OPERATORS[name]
    : undefined;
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
  return typeof fnName === 'string' ? BRIDGE_FN_INDEX.get(fnName) : undefined;
}
