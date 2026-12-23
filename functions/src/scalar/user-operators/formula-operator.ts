/**
 * User operators written as a formula (PySR `"inv2(x) = 1/x^2"`).
 *
 * The text is parsed by the expression parser and converted to a scalar tree;
 * nothing is evaluated as JavaScript. The gradient is exact, because the tree is
 * differentiated by the scalar tape.
 *
 * @packageDocumentation
 */

import {
  ScalarBuildError,
  defineScalarOperator,
  getScalarOperator,
  isCustomScalarOperator,
  scalarSymbols,
  type ScalarNode,
  type ScalarOperatorDefinition,
  type ScalarOperatorHandle,
} from '@danielsimonjr/mathts-expression';
import { compileScalarGradient } from '../scalar-compile.js';
import { derivativeBarriers } from '../scalar-differentiability.js';
import { formulaToScalar, parseScalarFormula } from '../scalar-simplifier.js';

/** Metadata for {@link defineScalarOperatorFromFormula}; the formula gives the rest. */
export type FormulaOperatorOptions = Pick<
  ScalarOperatorDefinition,
  'tex' | 'dimension' | 'complexity' | 'commutative'
>;

const CONSTANTS: Readonly<Record<string, number>> = {
  pi: Math.PI,
  e: Math.E,
  tau: 2 * Math.PI,
};

interface DefinedFormula {
  readonly source: string;
  readonly handle: ScalarOperatorHandle;
}

/** Formulas defined without options, so that the same text can be given twice. */
const defined = new Map<string, DefinedFormula>();

/** Direct evaluator of a body; `NaN` and infinities pass through as in the function form. */
function bodyEvaluator(
  node: ScalarNode,
  params: readonly string[]
): (args: readonly number[]) => number {
  switch (node.kind) {
    case 'number': {
      const { value } = node;
      return () => value;
    }
    case 'symbol': {
      const index = params.indexOf(node.name);
      if (index >= 0) return (args) => args[index]!;
      const value = CONSTANTS[node.name]!;
      return () => value;
    }
    case 'call': {
      const spec = getScalarOperator(node.fn)!;
      const evaluate = spec.evaluate as (x: number) => number;
      const arg = bodyEvaluator(node.arg, params);
      return (args) => evaluate(arg(args));
    }
    case 'op': {
      const spec = getScalarOperator(node.op)!;
      const evaluate = spec.evaluate as (...values: readonly number[]) => number;
      const parts = node.args.map((arg) => bodyEvaluator(arg, params));
      if (spec.arity === 2) {
        // `a + b + c` is one node with three arguments: a left fold.
        return (args) => {
          let acc = parts[0]!(args);
          for (let i = 1; i < parts.length; i++) acc = evaluate(acc, parts[i]!(args));
          return acc;
        };
      }
      return (args) => evaluate(...parts.map((part) => part(args)));
    }
  }
}

/**
 * Define a scalar operator from the text `name(a, b) = expression`.
 *
 * The expression may use the arguments, numbers, `pi`, `e`, `tau`, and every
 * scalar operator, by its scalar name (`cond`, `round` and `log` mean the scalar
 * operators). The same text can be given again and returns the same handle.
 *
 * @param source - The definition, for example `'inv2(x) = 1/x^2'`.
 * @param options - LaTeX, dimension rule, complexity and commutativity.
 * @returns The handle; put `handle.name` in a grammar.
 * @throws TypeError when `source` is not a string.
 * @throws RangeError when the text is not a definition, uses an unknown name, or
 *   defines a name that is already an operator.
 *
 * @example
 * ```ts
 * import { defineScalarOperatorFromFormula, evaluateScalar, scalar } from '@danielsimonjr/mathts-functions';
 * const hill = defineScalarOperatorFromFormula('hill(x, k) = x^2 / (k^2 + x^2)');
 * evaluateScalar(scalar.op(hill.name, [scalar.number(1), scalar.number(2)])); // 0.2
 * ```
 */
export function defineScalarOperatorFromFormula(
  source: string,
  options?: FormulaOperatorOptions
): ScalarOperatorHandle {
  const prefix = 'defineScalarOperatorFromFormula:';
  if (typeof source !== 'string') {
    throw new TypeError(`${prefix} source must be a string, got ${typeof source}`);
  }
  const { name, params, expr } = parseScalarFormula(source, prefix);
  const text = source.trim();
  const known = defined.get(name);
  if (
    known !== undefined &&
    options === undefined &&
    known.source === text &&
    isCustomScalarOperator(name)
  ) {
    return known.handle;
  }
  if (new Set(params).size !== params.length) {
    throw new RangeError(`${prefix} '${name}' has a duplicate argument name`);
  }
  let body: ScalarNode;
  try {
    body = formulaToScalar(expr);
  } catch (err) {
    if (err instanceof ScalarBuildError) {
      throw new RangeError(`${prefix} cannot use '${text}': ${err.message}`);
    }
    throw err;
  }
  for (const symbol of scalarSymbols(body)) {
    if (!params.includes(symbol) && !Object.prototype.hasOwnProperty.call(CONSTANTS, symbol)) {
      throw new RangeError(`${prefix} '${symbol}' is not an argument of '${name}'`);
    }
  }
  const evaluate = bodyEvaluator(body, params);
  const constants = Object.fromEntries(
    Object.entries(CONSTANTS).filter(([constant]) => !params.includes(constant))
  );
  const gradient =
    derivativeBarriers(body, params).gradientless === undefined
      ? compileScalarGradient(body, { variables: [], parameters: params, constants })
      : undefined;
  const handle = defineScalarOperator({
    ...options,
    name,
    arity: params.length,
    evaluate: (...args) => evaluate(args),
    ...(gradient === undefined
      ? {}
      : { gradient: (...args: readonly number[]) => Array.from(gradient.evaluate([], args).grad) }),
  });
  if (options === undefined) {
    defined.set(name, { source: text, handle });
  } else {
    defined.delete(name);
  }
  return handle;
}
