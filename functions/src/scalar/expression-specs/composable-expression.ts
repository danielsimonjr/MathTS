/**
 * A scalar tree with an argument list, so it can be called and composed
 * (SymbolicRegression.jl `ComposableExpression`).
 *
 * @packageDocumentation
 */

import { mapScalar, scalarSymbols, type ScalarNode } from '@danielsimonjr/mathts-expression';
import { compileScalar } from '../scalar-compile.js';
import { scalarToEquationString } from '../scalar-export.js';
import { requireFormulaTools } from '../scalar-simplifier.js';
import { scalarDerivative } from './scalar-tree-derivative.js';

/** An argument of {@link ComposableExpression.compose}: an expression, a tree or a constant. */
export type ComposableArgument = ComposableExpression | ScalarNode | number;

/** A column of values, or one value for every row. */
export type ComposableColumn = ArrayLike<number> | number;

/** The tree of an argument; a number becomes a constant. */
export function argumentTree(value: ComposableArgument): ScalarNode {
  if (typeof value === 'number') return { kind: 'number', value };
  if (value instanceof ComposableExpression) return value.tree;
  if (value === null || typeof value !== 'object' || !('kind' in value)) {
    throw new TypeError(
      'expected a ComposableExpression, a scalar tree or a number as an expression argument'
    );
  }
  return value;
}

/** `tree` with each symbol of `names` replaced by the tree at the same position. */
export function substituteSymbols(
  tree: ScalarNode,
  names: readonly string[],
  values: readonly ScalarNode[]
): ScalarNode {
  return mapScalar(tree, (node) => {
    if (node.kind !== 'symbol') return node;
    const index = names.indexOf(node.name);
    return index < 0 ? node : values[index]!;
  });
}

function formulaTree(source: string): ScalarNode {
  const { parse, toScalar } = requireFormulaTools();
  try {
    return toScalar(parse(source));
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    throw new RangeError(`ComposableExpression: cannot read '${source}': ${error.message}`, {
      cause: error,
    });
  }
}

/**
 * A scalar expression as a function of named arguments. It evaluates on columns,
 * composes with other expressions, and has symbolic partial derivatives.
 *
 * @example
 * ```ts
 * import { ComposableExpression } from '@danielsimonjr/mathts-functions';
 * const f = new ComposableExpression('x^2 + y', ['x', 'y']);
 * const g = new ComposableExpression('2 * t', ['t']);
 * f.evaluate(3, 1); // 10
 * const h = f.compose(g, 1); // (2 t)^2 + 1
 * Array.from(h.evaluate([1, 2]) as Float64Array); // [5, 17]
 * f.derivative(1).evaluate(3, 1); // 6
 * ```
 */
export class ComposableExpression {
  /** The expression tree over {@link variables}. */
  readonly tree: ScalarNode;
  /** Argument names, in call order. */
  readonly variables: readonly string[];

  /**
   * Builds the expression and orders its arguments.
   *
   * @param expression - A scalar tree, or a formula in the expression language.
   * @param variables - Argument names. Default: the symbols, sorted by name.
   * @throws RangeError when a symbol of the expression is not an argument.
   */
  constructor(expression: ScalarNode | string, variables?: readonly string[]) {
    this.tree = typeof expression === 'string' ? formulaTree(expression) : argumentTree(expression);
    const symbols = [...scalarSymbols(this.tree)].sort();
    this.variables = Object.freeze([...(variables ?? symbols)]);
    if (new Set(this.variables).size !== this.variables.length) {
      throw new RangeError('ComposableExpression: an argument name is listed twice');
    }
    const unknown = symbols.find((name) => !this.variables.includes(name));
    if (unknown !== undefined) {
      throw new RangeError(`ComposableExpression: symbol '${unknown}' is not an argument`);
    }
  }

  /** The expression with every argument replaced. The arguments of the parts become its own. */
  compose(...args: readonly ComposableArgument[]): ComposableExpression {
    this.checkCount(args.length, 'compose');
    const tree = substituteSymbols(this.tree, this.variables, args.map(argumentTree));
    const names = new Set<string>();
    for (const arg of args) {
      if (arg instanceof ComposableExpression) arg.variables.forEach((name) => names.add(name));
      else [...scalarSymbols(argumentTree(arg))].forEach((name) => names.add(name));
    }
    return new ComposableExpression(tree, [...names]);
  }

  /** The partial derivative with respect to argument `index` (1-based, as in a template). */
  derivative(index = 1): ComposableExpression {
    if (!Number.isInteger(index) || index < 1 || index > this.variables.length) {
      throw new RangeError(
        `ComposableExpression.derivative: argument index must be an integer in [1, ${this.variables.length}], got ${index}`
      );
    }
    return new ComposableExpression(
      scalarDerivative(this.tree, this.variables[index - 1]!),
      this.variables
    );
  }

  /**
   * The values on the given columns. A number stands for a constant column; when every
   * argument is a number the result is a number. An undefined row is `NaN`.
   *
   * @throws RangeError when the number of columns or their lengths do not match.
   */
  evaluate(...columns: readonly ComposableColumn[]): Float64Array | number {
    this.checkCount(columns.length, 'evaluate');
    const lengths = columns.flatMap((column) => {
      if (typeof column === 'number') return [];
      if (column === null || typeof column !== 'object' || typeof column.length !== 'number') {
        throw new TypeError('ComposableExpression.evaluate: a column must be numbers or a number');
      }
      return [column.length];
    });
    const rows = lengths[0] ?? 1;
    if (lengths.some((length) => length !== rows)) {
      throw new RangeError('ComposableExpression.evaluate: columns have different lengths');
    }
    const data = columns.map((column) =>
      typeof column === 'number'
        ? new Float64Array(rows).fill(column)
        : column instanceof Float64Array
          ? column
          : Float64Array.from(column)
    );
    const compiled = compileScalar(this.tree, {
      variables: this.variables,
      shareSubexpressions: true,
    });
    if (data.length === 0) {
      return compiled.evaluateRow(new Float64Array(0)) ?? Number.NaN;
    }
    const batch = compiled.evaluate(data);
    const values = batch.values.map((value, i) => (batch.valid[i] === 1 ? value : Number.NaN));
    return lengths.length === 0 ? values[0]! : values;
  }

  /** The expression as text, with the argument names. */
  toString(): string {
    return scalarToEquationString(this.tree);
  }

  private checkCount(count: number, method: string): void {
    if (count !== this.variables.length) {
      throw new RangeError(
        `ComposableExpression.${method}: expected ${this.variables.length} arguments, got ${count}`
      );
    }
  }
}
