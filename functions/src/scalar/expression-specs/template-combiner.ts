/**
 * The fixed part of a template: how the evolved sub-expressions, the data columns and
 * the parameter vectors combine into one scalar tree.
 *
 * @packageDocumentation
 */

import {
  createScalarBuilder,
  mapScalar,
  ScalarBuildError,
  type ScalarNode,
} from '@danielsimonjr/mathts-expression';
import { requireFormulaTools } from '../scalar-simplifier.js';
import {
  argumentTree,
  substituteSymbols,
  type ComposableArgument,
} from './composable-expression.js';
import { scalarDerivative } from './scalar-tree-derivative.js';

const b = /* @__PURE__ */ createScalarBuilder();

/** A sub-expression inside a `combine` callback. Call it to place it in the template. */
export interface TemplateFunction {
  (...args: readonly ComposableArgument[]): ScalarNode;
  /** The partial derivative with respect to argument `index` (1-based). */
  derivative(index: number): TemplateFunction;
}

/** A parameter vector inside a `combine` callback. */
export interface TemplateParameter {
  readonly length: number;
  /**
   * The element at a 1-based index, or per row the element that a data column of
   * integers `1..length` selects.
   */
  at(index: number | ScalarNode): ScalarNode;
}

/** Combines the parts of a template into one tree. */
export type TemplateCombiner = (
  expressions: Readonly<Record<string, TemplateFunction>>,
  variables: Readonly<Record<string, ScalarNode>>,
  parameters: Readonly<Record<string, TemplateParameter>>
) => ScalarNode;

/** One place where the template calls a sub-expression. */
interface CallSite {
  readonly name: string;
  readonly derivatives: readonly number[];
  readonly args: readonly ScalarNode[];
}

/** A template with holes for its sub-expressions. */
export interface TemplateSkeleton {
  /** Number of arguments of each sub-expression. */
  readonly arity: Readonly<Record<string, number>>;
  /** Whether a sub-expression is differentiated. */
  readonly differentiates: boolean;
  /** Data columns that select a parameter, with the length of the vector. */
  readonly categories: readonly { readonly variable: string; readonly length: number }[];
  /** The tree for one tree per sub-expression, over the symbols `#1`, `#2`, ... */
  expand(parts: Readonly<Record<string, ScalarNode>>): ScalarNode;
}

/** Symbols that stand for the arguments of a sub-expression. */
export function argumentSymbols(count: number): string[] {
  return Array.from({ length: count }, (_, i) => `#${i + 1}`);
}

/** Name of the fitted scalar for element `index` (1-based) of the vector `name`. */
export function parameterElement(name: string, index: number): string {
  return `${name}_${index}`;
}

/** `D(D(f, 1), 2)` as one identifier, so the expression parser can read the call. */
const derivativeName = (inner: string, index: string): string => `D__${index}__${inner}`;

function rewriteDerivatives(source: string): string {
  let text = source;
  for (;;) {
    const next = text.replace(
      /\bD\(\s*([A-Za-z_]\w*)\s*,\s*(\d+)\s*\)/g,
      (_match, inner: string, index: string) => derivativeName(inner, index)
    );
    if (next === text) return text;
    text = next;
  }
}

function splitDerivatives(name: string): { base: string; derivatives: number[] } {
  const derivatives: number[] = [];
  let base = name;
  for (;;) {
    const match = /^D__(\d+)__(.+)$/.exec(base);
    // The outermost name is the last derivative that is taken.
    if (match === null) return { base, derivatives: derivatives.reverse() };
    derivatives.push(Number(match[1]));
    base = match[2]!;
  }
}

interface NodeView {
  readonly type: string;
  readonly name?: string;
  readonly value?: unknown;
  readonly fn?: NodeView;
  readonly args?: readonly unknown[];
  readonly object?: NodeView;
  readonly index?: { readonly dimensions: readonly unknown[] };
  readonly blocks?: readonly { readonly node: unknown }[];
}

/** The fields of a parsed node that this module reads. */
const viewOf = (node: unknown): NodeView => node as NodeView;

/** Compiles the text of a template to a callback. */
function combinerFromText(source: string): TemplateCombiner {
  const { parse, toScalar } = requireFormulaTools();
  let ast: ReturnType<typeof parse>;
  try {
    ast = parse(rewriteDerivatives(source));
  } catch (error) {
    if (!(error instanceof Error)) throw error;
    throw new RangeError(`template: cannot parse '${source}': ${error.message}`, { cause: error });
  }
  return (expressions, variables, parameters) => {
    const locals = new Map<string, ScalarNode>();
    return toScalar(ast, (node, convert) => {
      const view = viewOf(node);
      if (view.type === 'BlockNode' && node === ast) {
        let last: ScalarNode | undefined;
        for (const { node: statement } of view.blocks ?? []) {
          const { type, name = '', value } = statement as NodeView;
          if (type !== 'AssignmentNode') {
            last = convert(statement as typeof node);
            continue;
          }
          if ([expressions, variables, parameters].some((names) => Object.hasOwn(names, name))) {
            throw new RangeError(`template: '${name}' cannot be assigned`);
          }
          last = convert(value as typeof node);
          locals.set(name, last);
        }
        return last;
      }
      if (view.type === 'FunctionNode' && view.fn?.type === 'SymbolNode') {
        const { base, derivatives } = splitDerivatives(view.fn.name ?? '');
        if (!Object.hasOwn(expressions, base)) {
          if (derivatives.length === 0) return undefined;
          throw new RangeError(`template: D(${base}, k) needs the name of a sub-expression`);
        }
        const callee = derivatives.reduce((fn, k) => fn.derivative(k), expressions[base]!);
        return callee(...(view.args ?? []).map((arg) => convert(arg as typeof node)));
      }
      if (view.type === 'AccessorNode') {
        const name = view.object?.name ?? '';
        const dimensions = view.index?.dimensions ?? [];
        if (!Object.hasOwn(parameters, name) || dimensions.length !== 1) {
          throw new RangeError(`template: '${name}[...]' is not an element of a parameter vector`);
        }
        const [index] = dimensions;
        const { type, value } = viewOf(index);
        const parameter = parameters[name]!;
        return type === 'ConstantNode' && typeof value === 'number'
          ? parameter.at(value)
          : parameter.at(convert(index as typeof node));
      }
      if (view.type === 'SymbolNode') {
        const name = view.name ?? '';
        if (locals.has(name)) return locals.get(name);
        if (Object.hasOwn(variables, name)) return variables[name];
        if (Object.hasOwn(expressions, name)) {
          throw new RangeError(`template: sub-expression '${name}' is used without arguments`);
        }
        if (Object.hasOwn(parameters, name)) {
          throw new RangeError(`template: write '${name}[k]' for an element of a parameter vector`);
        }
        throw new RangeError(`template: unknown symbol '${name}'`);
      }
      return undefined;
    });
  };
}

/** 1 on the rows where `column` equals `value`, else 0. */
function indicator(column: ScalarNode, value: number): ScalarNode {
  const level = b.number(value);
  return b.op('*', [b.op('greater_equal', [column, level]), b.op('less_equal', [column, level])]);
}

/**
 * Element of a parameter vector per row. The weights are 0 and one 1, so their sum is
 * 1 on a row with a valid class and 0 on any other row, which makes that row undefined.
 */
function selectByColumn(elements: readonly ScalarNode[], column: ScalarNode): ScalarNode {
  const hits = elements.map((_, i) => indicator(column, i + 1));
  return b.op('/', [
    b.op(
      '+',
      elements.map((element, i) => b.op('*', [element, hits[i]!]))
    ),
    b.op('+', hits),
  ]);
}

/**
 * Runs the combiner once with placeholders, and returns the template with its holes.
 *
 * @throws RangeError when a sub-expression is not used or is called with different
 *   numbers of arguments, or when a parameter index is out of range.
 */
export function buildTemplateSkeleton(
  combine: string | TemplateCombiner,
  expressions: readonly string[],
  variables: readonly string[],
  parameters: Readonly<Record<string, number>>
): TemplateSkeleton {
  const sites: CallSite[] = [];
  const arity: Record<string, number> = {};
  const categories: { variable: string; length: number }[] = [];
  const holeName = (index: number): string => `#call${index}`;

  const templateFunction = (name: string, derivatives: readonly number[]): TemplateFunction =>
    Object.assign(
      (...args: readonly ComposableArgument[]): ScalarNode => {
        const known = arity[name];
        if (known !== undefined && known !== args.length) {
          throw new RangeError(
            `template: '${name}' is called with ${known} and with ${args.length} arguments`
          );
        }
        arity[name] = args.length;
        const bad = derivatives.find((k) => k > args.length);
        if (bad !== undefined) {
          throw new RangeError(
            `template: D(${name}, ${bad}) needs ${bad} arguments, '${name}' has ${args.length}`
          );
        }
        sites.push({ name, derivatives, args: args.map(argumentTree) });
        return b.symbol(holeName(sites.length - 1));
      },
      {
        derivative(index: number): TemplateFunction {
          if (!Number.isInteger(index) || index < 1) {
            throw new RangeError(
              `template: D(${name}, k) needs an argument index k >= 1, got ${index}`
            );
          }
          return templateFunction(name, [...derivatives, index]);
        },
      }
    );

  const templateParameter = (name: string, length: number): TemplateParameter => ({
    length,
    at(index) {
      if (typeof index === 'number') {
        if (!Number.isInteger(index) || index < 1 || index > length) {
          throw new RangeError(
            `template: index of '${name}' must be an integer in [1, ${length}], got ${index}`
          );
        }
        return b.symbol(parameterElement(name, index));
      }
      if (index.kind !== 'symbol' || !variables.includes(index.name)) {
        throw new RangeError(
          `template: '${name}' can be indexed by an integer or by a data column only`
        );
      }
      categories.push({ variable: index.name, length });
      return selectByColumn(
        Array.from({ length }, (_, i) => b.symbol(parameterElement(name, i + 1))),
        index
      );
    },
  });

  const callback = typeof combine === 'string' ? combinerFromText(combine) : combine;
  let root: ScalarNode;
  try {
    root = argumentTree(
      callback(
        Object.fromEntries(expressions.map((name) => [name, templateFunction(name, [])])),
        Object.fromEntries(variables.map((name) => [name, b.symbol(name)])),
        Object.fromEntries(
          Object.entries(parameters).map(([name, length]) => [
            name,
            templateParameter(name, length),
          ])
        )
      )
    );
  } catch (error) {
    if (error instanceof ScalarBuildError) {
      throw new RangeError(`template: ${error.message}`, { cause: error });
    }
    throw error;
  }
  const unused = expressions.find((name) => arity[name] === undefined);
  if (unused !== undefined) {
    throw new RangeError(`template: sub-expression '${unused}' is not used by combine`);
  }

  return {
    arity,
    differentiates: sites.some((site) => site.derivatives.length > 0),
    categories,
    expand(parts) {
      const derived = new Map<string, ScalarNode>();
      const bodyOf = ({ name, derivatives }: CallSite): ScalarNode => {
        const key = `${name}/${derivatives.join('/')}`;
        const known = derived.get(key);
        if (known !== undefined) return known;
        const body = derivatives.reduce((tree, k) => scalarDerivative(tree, `#${k}`), parts[name]!);
        derived.set(key, body);
        return body;
      };
      // The arguments of a call were built before the call, so holes in them have
      // smaller numbers and are filled first.
      const filled: ScalarNode[] = [];
      const fill = (tree: ScalarNode): ScalarNode =>
        mapScalar(tree, (node) =>
          node.kind === 'symbol' && node.name.startsWith('#call')
            ? filled[Number(node.name.slice(5))]!
            : node
        );
      for (const site of sites) {
        filled.push(
          substituteSymbols(bodyOf(site), argumentSymbols(site.args.length), site.args.map(fill))
        );
      }
      return fill(root);
    },
  };
}
