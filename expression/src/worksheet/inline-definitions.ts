/**
 * The text of an expression with the definitions of the worksheet filled in, for the symbolic
 * operators: with `a := 3` and `f(x) := x^2`, `a * f(t)` becomes `3 * (t ^ 2)`.
 *
 * @packageDocumentation
 */

import { isFraction } from '@danielsimonjr/mathts-core';
import { isBigNumber, isComplex, isFunctionNode, isSymbolNode } from '../guards/is.js';
import { definitionOf } from '../compiler/function-definitions.js';
import { isWorksheetNode } from '../node/worksheet-node-shape.js';
import type { Scope } from '../compiler/scope-types.js';
import type { MathNode } from '../node/Node.js';
import { boundVariable } from './binders.js';

/** Deepest chain of definitions to fill in; a function that calls itself has no closed text. */
const MAX_DEPTH = 64;

interface Frame {
  /** Names that keep their symbol: bound variables, and the variable of a directive. */
  readonly keep: ReadonlySet<string>;
  /** Parameters of the function whose body is written, with the text of their arguments. */
  readonly params: ReadonlyMap<string, string>;
  readonly depth: number;
}

/** The text of a numeric value, in parentheses unless it is a plain unsigned decimal. */
function valueText(value: unknown): string | undefined {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return undefined;
  } else if (typeof value !== 'bigint' && !isBigNumber(value) && !isComplex(value)) {
    if (!isFraction(value)) return undefined;
    return `(${value.numerator} / ${value.denominator})`;
  }
  const text = String(value);
  return /^\d+(\.\d+)?$/.test(text) ? text : `(${text})`;
}

/**
 * Write `node` with every defined name replaced by its value and every worksheet function by its
 * body. A name without a numeric value stays a symbol.
 *
 * @param node - The expression
 * @param scope - The worksheet scope
 * @param args - The parameters of the enclosing expression functions
 * @param keep - Names that stay symbols although they have a value
 */
export function inlineDefinitions(
  node: MathNode,
  scope: Scope,
  args: Record<string, unknown>,
  keep: ReadonlySet<string>
): string {
  const lookUp = (name: string): unknown =>
    name in args ? args[name] : scope.has(name) ? scope.get(name) : undefined;

  const write = (top: MathNode, frame: Frame): string => {
    if (frame.depth > MAX_DEPTH) {
      throw new RangeError('a function that calls itself has no symbolic form');
    }
    const body = (name: string, values: readonly string[]): string | undefined => {
      const definition = definitionOf(lookUp(name));
      if (definition === undefined) return undefined;
      if (definition.params.length !== values.length) {
        throw new TypeError(
          `${name} takes ${definition.params.length} argument(s), not ${values.length}`
        );
      }
      const params = new Map(definition.params.map((param, i) => [param, values[i] as string]));
      return write(definition.body, { keep, params, depth: frame.depth + 1 });
    };
    const handler = (child: MathNode): string | undefined => {
      if (isSymbolNode(child)) {
        const { name } = child;
        if (frame.keep.has(name)) return undefined;
        return frame.params.get(name) ?? valueText(lookUp(name));
      }
      const bound = boundVariable(child);
      if (bound !== undefined && !frame.keep.has(bound)) {
        const word = new RegExp(`(?<![\\p{L}\\p{N}_])${bound}(?![\\p{L}\\p{N}_])`, 'u');
        if ([...frame.params.values()].some((text) => word.test(text))) {
          throw new RangeError(
            `the argument uses "${bound}", which the function binds itself; rename one of them`
          );
        }
        return write(child, { ...frame, keep: new Set([...frame.keep, bound]) });
      }
      if (isFunctionNode(child) && isSymbolNode(child.fn)) {
        const { name } = child.fn;
        const values = child.args.map((value) => write(value as MathNode, frame));
        const text = body(name, values);
        // The function name is never replaced by a value of the same name.
        return text === undefined ? `${name}(${values.join(', ')})` : `(${text})`;
      }
      if (isWorksheetNode(child) && child.kind === 'prime') {
        const variable = write(child.args[0] as MathNode, frame);
        if (!/^\p{L}[\p{L}\p{N}_]*$/u.test(variable)) {
          throw new TypeError(
            `the symbolic derivative ${child.toString()} needs a variable, not a value`
          );
        }
        const name = child.name as string;
        const text = body(name, [variable]) ?? `${name}(${variable})`;
        return `∂(${text}, ${variable}, ${child.order as number})`;
      }
      return undefined;
    };
    return top.toString({ handler, implicit: 'show' });
  };
  return write(node, { keep, params: new Map(), depth: 0 });
}
