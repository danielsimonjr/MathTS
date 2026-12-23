/**
 * User-defined scalar operators (PySR `binary_operators=["inv(x) = 1/x"]`,
 * `operators={3: [...]}`).
 *
 * {@link defineScalarOperator} adds an entry to the same registry the built-in
 * operators use, so the grammar, the evaluators, the mutations, the dimension
 * check, the bridge and the exports treat it like a built-in.
 *
 * @packageDocumentation
 */

import {
  PRESERVE,
  defineBinaryOperator,
  defineNaryOperator,
  defineUnaryOperator,
  type ScalarArgumentDimensionRule,
  type ScalarOperatorSpec,
  type ScalarUnaryDimensionRule,
} from './scalar-operator-spec.js';
import {
  addCustomOperatorSpec,
  customOperatorNames,
  customOperatorSpec,
  deleteCustomOperatorSpec,
  scalarOperatorNameTaken,
  type CustomScalarOperatorName,
} from './scalar-operators.js';

/** Definition of a user operator; see {@link defineScalarOperator}. */
export interface ScalarOperatorDefinition {
  /** Identifier used in nodes, grammars and keys. It must not be the name of another operator. */
  readonly name: string;
  /** Number of arguments, an integer `>= 1`. */
  readonly arity: number;
  /**
   * The value for real arguments. Return `NaN` outside the domain: the row then
   * counts as invalid. It must be pure, or a search with a seed is not repeatable.
   */
  readonly evaluate: (...args: readonly number[]) => number;
  /**
   * The partial derivatives, one per argument (a plain number is accepted for
   * arity 1). Omitted: the parameter fit of a tree with this operator uses the
   * derivative-free `'nelder-mead'`, and `compileScalarGradient` throws.
   */
  readonly gradient?: (...args: readonly number[]) => number | readonly number[];
  /** LaTeX for the rendered arguments. Default `\mathrm{name}\left(a,b\right)`. */
  readonly tex?: (...argTex: readonly string[]) => string;
  /**
   * SI dimension rule. Default `{ kind: 'dimensionless' }`: every argument and
   * the result are dimensionless.
   */
  readonly dimension?: ScalarArgumentDimensionRule | ScalarUnaryDimensionRule;
  /** Default complexity weight, a finite number `>= 0`. Default 1. */
  readonly complexity?: number;
  /** `true` when the value does not depend on the argument order. Default `false`. */
  readonly commutative?: boolean;
}

/** A registered user operator. Put `name` in a grammar or in a node. */
export interface ScalarOperatorHandle {
  readonly name: CustomScalarOperatorName;
  readonly arity: number;
  /** `false` when the definition has no `gradient`. */
  readonly differentiable: boolean;
  readonly complexity: number;
}

const IDENTIFIER = /^[A-Za-z_][A-Za-z0-9_]*$/;
const UNARY_ONLY_RULES: ReadonlySet<string> = new Set(['preserve', 'scale']);
const ANY_ARITY_RULES: ReadonlySet<string> = new Set([
  'equal',
  'select',
  'any-to-dimensionless',
  'dimensionless',
  'product-sum',
]);

function fail(message: string): string {
  return `defineScalarOperator: ${message}`;
}

function checkOptionalFunction(
  definition: ScalarOperatorDefinition,
  key: 'gradient' | 'tex'
): void {
  const value = definition[key];
  if (value !== undefined && typeof value !== 'function') {
    throw new TypeError(fail(`${key} must be a function, got ${typeof value}`));
  }
}

function checkDimension(rule: unknown, arity: number): void {
  const kind = (rule as { kind?: unknown } | null)?.kind;
  if (typeof kind !== 'string' || !(ANY_ARITY_RULES.has(kind) || UNARY_ONLY_RULES.has(kind))) {
    throw new RangeError(fail(`unknown dimension rule '${String(kind)}'`));
  }
  if (arity !== 1 && UNARY_ONLY_RULES.has(kind)) {
    throw new RangeError(fail(`dimension rule '${kind}' needs arity 1, got arity ${arity}`));
  }
  if (kind === 'product-sum' && arity !== 3) {
    throw new RangeError(fail(`dimension rule 'product-sum' needs arity 3, got arity ${arity}`));
  }
  if (kind === 'equal') {
    const { result } = rule as { result?: unknown };
    if (result !== 'first' && result !== 'dimensionless') {
      throw new RangeError(
        fail(
          `dimension rule 'equal' needs result 'first' or 'dimensionless', got ${String(result)}`
        )
      );
    }
  }
  if (kind === 'select') {
    const { index } = rule as { index?: unknown };
    if (!Number.isInteger(index) || (index as number) < 0 || (index as number) >= arity) {
      throw new RangeError(
        fail(`dimension rule 'select' needs an index in [0, ${arity}), got ${String(index)}`)
      );
    }
  }
  if (kind === 'scale') {
    const { numerator, denominator } = rule as { numerator?: unknown; denominator?: unknown };
    if (typeof numerator !== 'bigint' || typeof denominator !== 'bigint' || denominator === 0n) {
      throw new TypeError(
        fail("dimension rule 'scale' needs a bigint numerator and a non-zero bigint denominator")
      );
    }
  }
}

/** Calls `gradient` and checks its shape, so a wrong callback fails with its name. */
function partialsOf(
  definition: ScalarOperatorDefinition
): (args: readonly number[]) => readonly number[] {
  const { name, arity, gradient } = definition;
  if (gradient === undefined) {
    const none = Object.freeze(Array.from({ length: arity }, () => Number.NaN));
    return () => none;
  }
  return (args) => {
    const raw: unknown = gradient(...args);
    const partials = arity === 1 && typeof raw === 'number' ? [raw] : raw;
    if (
      !Array.isArray(partials) ||
      partials.length !== arity ||
      partials.some((p) => typeof p !== 'number')
    ) {
      throw new TypeError(
        `scalar operator '${name}': gradient must return ${arity} number${arity === 1 ? '' : 's'}`
      );
    }
    return partials as readonly number[];
  };
}

/** With one argument, `equal` and `select` say what a unary rule already says. */
function unaryDimension(
  rule: ScalarArgumentDimensionRule | ScalarUnaryDimensionRule
): ScalarUnaryDimensionRule {
  switch (rule.kind) {
    case 'select':
      return PRESERVE;
    case 'equal':
      return rule.result === 'first' ? PRESERVE : { kind: 'any-to-dimensionless' };
    case 'product-sum':
      return { kind: 'dimensionless' };
    default:
      return rule;
  }
}

function buildSpec(definition: ScalarOperatorDefinition): ScalarOperatorSpec {
  const { name, arity, evaluate } = definition;
  const dimension = definition.dimension ?? { kind: 'dimensionless' as const };
  const partials = partialsOf(definition);
  const tex =
    definition.tex ??
    ((...argTex: readonly string[]) =>
      `\\mathrm{${name.replaceAll('_', '\\_')}}\\left(${argTex.join(',')}\\right)`);
  const common = {
    name,
    customTex: true,
    complexity: definition.complexity ?? 1,
    ...(definition.gradient === undefined ? { differentiable: false as const } : {}),
    ...(definition.commutative === true ? { commutativeArguments: arity } : {}),
  };
  if (arity === 1) {
    return defineUnaryOperator({
      ...common,
      evaluate: (x) => evaluate(x),
      gradient: (x) => partials([x])[0]!,
      tex: (a) => tex(a),
      dimension: unaryDimension(dimension),
    });
  }
  const rule = dimension as ScalarArgumentDimensionRule;
  if (arity === 2) {
    return defineBinaryOperator({
      ...common,
      exactArity: true,
      evaluate: (left, right) => evaluate(left, right),
      gradientLeft: (left, right) => partials([left, right])[0]!,
      gradientRight: (left, right) => partials([left, right])[1]!,
      tex: (left, right) => tex(left, right),
      dimension: rule,
      bridge: Object.freeze({ nodeType: 'FunctionNode' as const, fn: name }),
    });
  }
  return defineNaryOperator({
    ...common,
    arity,
    evaluate,
    gradient: partials,
    tex,
    dimension: rule,
  });
}

/**
 * Register an operator for scalar trees and symbolic regression.
 *
 * The registry belongs to the process, like the built-in tables: a name can be
 * defined once. Call {@link removeScalarOperator} to free it. The functions run
 * on the caller thread only, so a search with a custom operator rejects the
 * `parallel` option.
 *
 * @throws TypeError when a field has the wrong type.
 * @throws RangeError when the name is not an identifier or is already an
 *   operator, or when the arity, the complexity or the dimension rule is invalid.
 *
 * @example
 * ```ts
 * import { createScalarBuilder, defineScalarOperator } from '@danielsimonjr/mathts-expression';
 * const softplus = defineScalarOperator({
 *   name: 'softplus',
 *   arity: 1,
 *   evaluate: (x) => Math.log1p(Math.exp(x)),
 *   gradient: (x) => 1 / (1 + Math.exp(-x)),
 * });
 * const b = createScalarBuilder();
 * b.call(softplus.name, b.symbol('x')); // { kind: 'call', fn: 'softplus', arg: ... }
 * ```
 */
export function defineScalarOperator(definition: ScalarOperatorDefinition): ScalarOperatorHandle {
  if (typeof definition !== 'object' || definition === null || Array.isArray(definition)) {
    throw new TypeError(fail('expected a definition object'));
  }
  const { name, arity, evaluate, complexity, commutative } = definition;
  if (typeof name !== 'string') {
    throw new TypeError(fail(`name must be a string, got ${typeof name}`));
  }
  if (!IDENTIFIER.test(name)) {
    throw new RangeError(fail(`name '${name}' is not an identifier`));
  }
  if (typeof arity !== 'number') {
    throw new TypeError(fail(`arity must be an integer >= 1, got ${typeof arity}`));
  }
  if (!Number.isInteger(arity) || arity < 1) {
    throw new RangeError(fail(`arity must be an integer >= 1, got ${arity}`));
  }
  if (typeof evaluate !== 'function') {
    throw new TypeError(fail(`evaluate must be a function, got ${typeof evaluate}`));
  }
  checkOptionalFunction(definition, 'gradient');
  checkOptionalFunction(definition, 'tex');
  if (complexity !== undefined) {
    if (typeof complexity !== 'number') {
      throw new TypeError(fail(`complexity must be a number, got ${typeof complexity}`));
    }
    if (!Number.isFinite(complexity) || complexity < 0) {
      throw new RangeError(fail(`complexity must be finite and >= 0, got ${complexity}`));
    }
  }
  if (commutative !== undefined && typeof commutative !== 'boolean') {
    throw new TypeError(fail(`commutative must be a boolean, got ${typeof commutative}`));
  }
  if (definition.dimension !== undefined) {
    checkDimension(definition.dimension, arity);
  }
  if (scalarOperatorNameTaken(name)) {
    throw new RangeError(fail(`'${name}' is a built-in operator`));
  }
  if (customOperatorSpec(name) !== undefined) {
    throw new RangeError(fail(`'${name}' is already defined; call removeScalarOperator first`));
  }
  const probe: unknown = evaluate(...Array.from({ length: arity }, () => 1));
  if (typeof probe !== 'number') {
    throw new TypeError(fail(`evaluate of '${name}' must return a number, got ${typeof probe}`));
  }
  const spec = buildSpec(definition);
  addCustomOperatorSpec(spec);
  return Object.freeze({
    name: name as CustomScalarOperatorName,
    arity,
    differentiable: spec.differentiable !== false,
    complexity: spec.complexity,
  });
}

/**
 * Remove an operator registered with {@link defineScalarOperator}. Trees that
 * still name it can no longer be evaluated.
 *
 * @returns `true` when the name was a custom operator.
 * @throws RangeError when `name` is a built-in operator.
 *
 * @example
 * ```ts
 * import { defineScalarOperator, removeScalarOperator } from '@danielsimonjr/mathts-expression';
 * defineScalarOperator({ name: 'twice', arity: 1, evaluate: (x) => 2 * x, gradient: () => 2 });
 * removeScalarOperator('twice'); // true
 * removeScalarOperator('twice'); // false
 * ```
 */
export function removeScalarOperator(name: string): boolean {
  if (typeof name !== 'string') {
    throw new TypeError(`removeScalarOperator: name must be a string, got ${typeof name}`);
  }
  if (scalarOperatorNameTaken(name)) {
    throw new RangeError(`removeScalarOperator: '${name}' is a built-in operator`);
  }
  return deleteCustomOperatorSpec(name);
}

/**
 * Whether `name` was registered with {@link defineScalarOperator}.
 *
 * @example
 * ```ts
 * import { isCustomScalarOperator } from '@danielsimonjr/mathts-expression';
 * isCustomScalarOperator('sin'); // false
 * ```
 */
export function isCustomScalarOperator(name: string): name is CustomScalarOperatorName {
  return customOperatorSpec(name) !== undefined;
}

/**
 * Names registered with {@link defineScalarOperator}, in registration order.
 *
 * @example
 * ```ts
 * import { listCustomScalarOperators } from '@danielsimonjr/mathts-expression';
 * listCustomScalarOperators(); // [] in a new process
 * ```
 */
export function listCustomScalarOperators(): readonly string[] {
  return customOperatorNames();
}
