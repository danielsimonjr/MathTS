/**
 * The shape of one scalar-operator registry entry, and the helpers that build a
 * frozen entry. The built-in tables live in `scalar-operators.ts` (smooth and
 * algebraic) and `scalar-nonsmooth-operators.ts`; run-time entries come from
 * `scalar-custom-operators.ts`.
 *
 * @packageDocumentation
 */

/**
 * Dimension rules that any arity can use. `x_i` are the argument dimensions.
 *
 * - `equal`: every argument has the same dimension; `result` is that dimension
 *   (`'first'`) or dimensionless (`'dimensionless'`, the comparisons).
 * - `select`: the result is the dimension of argument `index`; the other
 *   arguments may have any dimension (`cond`).
 * - `any-to-dimensionless`: every argument may have any dimension.
 * - `dimensionless`: every argument, and the result, is dimensionless.
 * - `product-sum`: the first two dimensions multiply to the third, which is the
 *   result (`x*y + z`).
 */
export type ScalarArgumentDimensionRule =
  | { readonly kind: 'equal'; readonly result: 'first' | 'dimensionless' }
  | { readonly kind: 'select'; readonly index: number }
  | { readonly kind: 'any-to-dimensionless' }
  | { readonly kind: 'dimensionless' }
  | { readonly kind: 'product-sum' };

/** Traits that matter to the parameter fit and to the canonical form. */
export interface ScalarOperatorTraits {
  /**
   * `false` when the operator has no gradient (a custom operator without
   * `gradient`). Omitted means differentiable almost everywhere.
   */
  readonly differentiable?: false;
  /**
   * Argument positions in which the operator is a step function: its partial
   * derivative there is `0` almost everywhere although the value depends on the
   * argument. A gradient fit cannot move a parameter that reaches the result
   * only through such a position.
   */
  readonly stepArguments?: readonly number[];
  /**
   * Number of leading arguments that may be reordered without changing the
   * value (`2` for `max` and `fma`). Those arguments are sorted in the canonical
   * form. Omitted: no reordering.
   */
  readonly commutativeArguments?: number;
}

/** Dimension propagation rule for a unary scalar operator. */
export type ScalarUnaryDimensionRule =
  | { readonly kind: 'dimensionless' }
  | { readonly kind: 'preserve' }
  | { readonly kind: 'scale'; readonly numerator: bigint; readonly denominator: bigint }
  | { readonly kind: 'any-to-dimensionless' };

/** Dimension propagation rule for a binary scalar operator. */
export type ScalarBinaryDimensionRule =
  | { readonly kind: 'same' }
  | { readonly kind: 'add' }
  | { readonly kind: 'subtract' }
  | { readonly kind: 'power' }
  | ScalarArgumentDimensionRule;

/** Mapping from a scalar operator to its expression AST node representation. */
export type ScalarBridgeTarget =
  | { readonly nodeType: 'OperatorNode'; readonly fn: string }
  | { readonly nodeType: 'FunctionNode'; readonly fn: string };

/** Specification of one unary operator in the scalar operator registry. */
export interface ScalarUnaryOperatorSpec<
  Name extends string = string,
> extends ScalarOperatorTraits {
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
export interface ScalarBinaryOperatorSpec<
  Name extends string = string,
> extends ScalarOperatorTraits {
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

/** Specification of one operator with three or more arguments (`clamp`, `fma`, `muladd`, custom). */
export interface ScalarNaryOperatorSpec<Name extends string = string> extends ScalarOperatorTraits {
  /** Operator name stored on `{ kind: 'op', op }`. */
  readonly name: Name;
  /** Exact number of arguments (`>= 3`). */
  readonly arity: number;
  /** Always `true`: an n-ary operator is not a left fold. */
  readonly exactArity: true;
  /** Primal evaluation; returns `NaN` or `±Infinity` outside the real domain without throwing. */
  readonly evaluate: (...args: readonly number[]) => number;
  /** Partial derivatives, one per argument, given the arguments and `value = evaluate(...args)`. */
  readonly gradient: (args: readonly number[], value: number) => readonly number[];
  /** LaTeX formatter taking the rendered argument strings. */
  readonly tex: (...argTex: readonly string[]) => string;
  /** True when `scalarToTex` supplies a custom handler rather than delegating to `latexFunctions`. */
  readonly customTex: boolean;
  /** SI dimension propagation rule. */
  readonly dimension: ScalarArgumentDimensionRule;
  /** Expression AST node target for `scalarToNode` / `nodeToScalar`. */
  readonly bridge: ScalarBridgeTarget;
  /** Default node complexity weight (1 for all built-in operators). */
  readonly complexity: number;
}

/** Entry in the unified scalar operator registry (unary, binary or n-ary). */
export type ScalarOperatorSpec =
  ScalarUnaryOperatorSpec | ScalarBinaryOperatorSpec | ScalarNaryOperatorSpec;

/** Every argument and the result are dimensionless. */
export const DIMENSIONLESS_RULE: ScalarUnaryDimensionRule = Object.freeze({
  kind: 'dimensionless',
});
/** The result has the dimension of the argument. */
export const PRESERVE: ScalarUnaryDimensionRule = Object.freeze({ kind: 'preserve' });

/** The result dimension is the argument dimension times `numerator / denominator`. */
export function scaleRule(numerator: bigint, denominator: bigint = 1n): ScalarUnaryDimensionRule {
  return Object.freeze({ kind: 'scale', numerator, denominator });
}

function traitsOf(spec: ScalarOperatorTraits): ScalarOperatorTraits {
  return {
    ...(spec.differentiable === false ? { differentiable: false as const } : {}),
    ...(spec.stepArguments !== undefined ? { stepArguments: spec.stepArguments } : {}),
    ...(spec.commutativeArguments !== undefined
      ? { commutativeArguments: spec.commutativeArguments }
      : {}),
  };
}

/** Freezes one unary entry with its defaults (`FunctionNode` bridge, complexity 1). */
export function defineUnaryOperator<const Name extends string>(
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
    ...traitsOf(spec),
  });
}

/** Freezes one binary entry with its default complexity 1. */
export function defineBinaryOperator<const Name extends string>(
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
    ...traitsOf(spec),
  });
}

/** Freezes one n-ary entry with its defaults (`FunctionNode` bridge, complexity 1). */
export function defineNaryOperator<const Name extends string>(
  spec: Omit<ScalarNaryOperatorSpec<Name>, 'exactArity' | 'bridge' | 'complexity'> & {
    readonly complexity?: number;
  }
): ScalarNaryOperatorSpec<Name> {
  return Object.freeze({
    name: spec.name,
    arity: spec.arity,
    exactArity: true as const,
    evaluate: spec.evaluate,
    gradient: spec.gradient,
    tex: spec.tex,
    customTex: spec.customTex,
    dimension: spec.dimension,
    bridge: Object.freeze({ nodeType: 'FunctionNode' as const, fn: spec.name }),
    complexity: spec.complexity ?? 1,
    ...traitsOf(spec),
  });
}
