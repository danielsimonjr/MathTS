/**
 * The symbolic operator `→` of a worksheet: an expression text and a list of steps, each a
 * function of the computer-algebra layer.
 *
 * @packageDocumentation
 */

import { isWorksheetNode, type SymbolicStep } from '@danielsimonjr/mathts-expression';
import { apart, collect, together } from '../../../../functions/src/typed/algebra.js';
import { evaluate, parse } from '../../../../functions/src/support/evaluate.js';
import { coeffs } from '../formula/index.js';
import {
  casDerivative,
  casExpand,
  casFactor,
  casSimplify,
  integrate,
  inverseLaplace,
  laplace,
  limit,
  series,
  solve,
  symbolicProd,
  symbolicSum,
} from '../symbolic-core/symbolic.js';
import {
  callName,
  operatorName,
  replaceSymbol,
  type AstNode,
} from '../symbolic-core/syntax-tree.js';

type Values = readonly string[];
type Step = (expression: string, args: Values) => unknown;

/** A syntax tree that can be rebuilt. */
interface Tree extends AstNode {
  map(callback: (child: Tree) => Tree): Tree;
  transform(callback: (node: Tree) => Tree): Tree;
  traverse(callback: (node: Tree, path: string, parent: Tree | null) => void): void;
  /** The target and the value of `x = v`. */
  object?: Tree;
  value?: unknown;
}

/** Read an expression text in the worksheet syntax, so `∑(...)` and `∂(...)` are calls. */
function read(text: string): Tree {
  const tree: object = parse(text, { worksheet: true });
  return tree as Tree;
}

const isName = (node: AstNode | undefined): node is AstNode & { name: string } =>
  node?.type === 'SymbolNode';

/** The free symbols of an expression, without the names of the functions it calls. */
function symbols(text: string): string[] {
  const names = new Set<string>();
  // An equation for `solve` is `left = right` as text, which would read as a definition.
  read(text.replace(' = ', ' - ')).traverse((node, path, parent) => {
    const isCallee = path === 'fn' && parent?.type === 'FunctionNode';
    if (isName(node) && !isCallee && !CONSTANTS.has(node.name)) names.add(node.name);
  });
  return [...names];
}

const CONSTANTS: ReadonlySet<string> = /* @__PURE__ */ new Set([
  'pi',
  'π',
  'e',
  'i',
  'tau',
  'phi',
  'Infinity',
]);

/** The variable that a step works on: its argument, or the only symbol of the expression. */
function variableOf(step: string, expression: string, args: Values, at = 0): string {
  const given = args[at];
  if (given !== undefined) {
    if (!isName(read(given))) {
      throw new TypeError(`→ ${step}: the variable must be a name, not ${given}`);
    }
    return given;
  }
  const names = symbols(expression);
  if (names.length !== 1) {
    throw new TypeError(
      `→ ${step}: name the variable; the expression has ${names.length === 0 ? 'none' : names.join(', ')}`
    );
  }
  return names[0] as string;
}

/** The value of an argument that must be a number. */
function numberOf(step: string, text: string): number {
  const value: unknown = evaluate(text);
  if (typeof value !== 'number' || Number.isNaN(value)) {
    throw new TypeError(`→ ${step}: expected a number, not ${text}`);
  }
  return value;
}

/** A sum, a product, an integral, a derivative or a limit inside the expression, as a formula. */
const OPERATORS: Readonly<Record<string, Step>> = {
  '∑': (body, [k = '', from = '', to = '']) => symbolicSum(plain(body), k, from, to),
  '∏': (body, [k = '', from = '', to = '']) => symbolicProd(plain(body), k, from, to),
  '∂': (body, [x = '', order = '1']) => derivative(body, x, numberOf('∂', order)),
  '∫': (body, [x = '', from, to]) => {
    if (from === undefined || to === undefined) return antiderivative(body, x);
    const primitive = antiderivative(body, x);
    const at = (end: string): string => {
      const text = plain(end);
      return text === 'Infinity' || text === '-Infinity'
        ? valueAtInfinity(primitive, x, text === 'Infinity' ? Infinity : -Infinity)
        : foldAtZero(replaceSymbol(primitive, x, text));
    };
    return casSimplify(`(${at(to)}) - (${at(from)})`);
  },
  lim: (body, [x = '', at = '', side]) => {
    const value = limit(plain(body), x, numberOf('lim', at), sideOf(side));
    if (Number.isNaN(value)) throw new RangeError('lim: the limit does not exist');
    return String(value);
  },
};

const OPERATOR_ALIASES: Readonly<Record<string, string>> = {
  sumOver: '∑',
  productOver: '∏',
  derivativeOf: '∂',
  integralOver: '∫',
  limitOf: 'lim',
};

/** `erf(0)` and the like as the integer they are; the simplifier leaves such a call as it is. */
function foldAtZero(text: string): string {
  return read(text)
    .transform((node) => {
      if (callName(node) === null || symbols(node.toString()).length > 0) return node;
      if (node.args?.length !== 1 || evaluate(String(node.args[0])) !== 0) return node;
      const value: unknown = evaluate(node.toString());
      return Number.isInteger(value) ? read(String(value)) : node;
    })
    .toString();
}

/** What a function tends to when its argument tends to minus and to plus infinity. */
const TAILS: Readonly<Record<string, readonly [string, string | undefined]>> = {
  erf: ['-1', '1'],
  atan: ['-pi/2', 'pi/2'],
  tanh: ['-1', '1'],
  exp: ['0', undefined],
};

/** The limit of an antiderivative at an infinity: exact when its tails give it, else a decimal. */
function valueAtInfinity(primitive: string, x: string, at: number): string {
  const value = limit(primitive, x, at);
  if (!Number.isFinite(value)) throw new RangeError('∫: the improper integral diverges');
  const exact = casSimplify(
    read(primitive)
      .transform((node) => {
        const name = callName(node);
        if (name === null || node.args?.length !== 1 || !Object.hasOwn(TAILS, name)) return node;
        const [low, high] = TAILS[name] as (typeof TAILS)[string];
        const tail = limit(String(node.args[0]), x, at);
        const text = tail === Infinity ? high : tail === -Infinity ? low : undefined;
        return text === undefined ? node : read(`(${text})`);
      })
      .toString()
  );
  if (symbols(exact).length > 0) return String(value);
  // The product of a tail and a growing factor may tend to something else, so compare.
  const size: unknown = evaluate(exact);
  const agrees = typeof size === 'number' && Math.abs(size - value) <= 1e-9 * (1 + Math.abs(value));
  return agrees ? exact : String(value);
}

function sideOf(side: string | undefined): 'left' | 'right' | undefined {
  const name = side?.replaceAll('"', '');
  if (name === undefined || name === 'both') return undefined;
  if (name === 'left' || name === 'right') return name;
  throw new RangeError('lim: the side must be "left", "right" or "both"');
}

function antiderivative(body: string, x: string): string {
  const result = integrate(plain(body), x);
  if (/\bintegral\(/.test(result)) {
    throw new Error(`∫: no antiderivative found for ${plain(body)}`);
  }
  return result;
}

function derivative(body: string, x: string, order: number): string {
  if (!Number.isInteger(order) || order < 1 || order > 100) {
    throw new RangeError('the order of a derivative must be an integer from 1 to 100');
  }
  let result = plain(body);
  for (let i = 0; i < order; i++) result = casDerivative(result, x);
  return result;
}

const ARGUMENT_COUNTS: Readonly<Record<string, readonly number[]>> = {
  '∑': [4],
  '∏': [4],
  '∂': [2, 3],
  '∫': [2, 4],
  lim: [3, 4],
};

/** The operator that a call stands for, by its sign, with the count of its arguments checked. */
function operatorOf(node: Tree): string | undefined {
  const name = callName(node);
  if (name === null) return undefined;
  const sign = Object.hasOwn(OPERATOR_ALIASES, name) ? OPERATOR_ALIASES[name] : name;
  if (sign === undefined || !Object.hasOwn(OPERATORS, sign)) return undefined;
  const args = node.args ?? [];
  if (!ARGUMENT_COUNTS[sign]?.includes(args.length) || !isName(args[1])) {
    throw new TypeError(
      `${sign}: a symbolic result needs an expression, a variable and its bounds`
    );
  }
  return sign;
}

/** The expression with every worksheet operator in it carried out. */
function plain(text: string): string {
  const resolve = (node: Tree): Tree => {
    const sign = operatorOf(node);
    if (sign === undefined) {
      if (isWorksheetNode(node)) {
        throw new TypeError(`${node.toString()} has no symbolic form`);
      }
      return node.map(resolve);
    }
    const [body = '', ...args] = (node.args ?? []).map(String);
    return read(`(${String((OPERATORS[sign] as Step)(body, args))})`);
  };
  const tree = resolve(read(text));
  return (tree.type === 'ParenthesisNode' ? tree.content : tree)?.toString() ?? '';
}

/** The two sides of `a == b` as the equation text `a = b`; any other text as it is. */
function equation(text: string): string {
  let node: AstNode = read(text);
  while (node.type === 'ParenthesisNode' && node.content !== undefined) node = node.content;
  if (operatorName(node) === 'equal') {
    const [left, right] = node.args ?? [];
    return `${plain(String(left))} = ${plain(String(right))}`;
  }
  return plain(text);
}

function substituteAll(expression: string, args: Values): string {
  if (args.length === 0) throw new TypeError('→ substitute: write substitute(x = value)');
  let result = expression;
  for (const arg of args) {
    const { type, object, value } = read(arg);
    if (type !== 'AssignmentNode' || !isName(object)) {
      throw new TypeError(`→ substitute: expected name = value, not ${arg}`);
    }
    result = replaceSymbol(result, object.name, plain(String(value)));
  }
  return casSimplify(result);
}

/** Evaluate to a number with a number of significant digits; a symbol is an error. */
function float(expression: string, [digits]: Values): unknown {
  const names = symbols(expression);
  if (names.length > 0) {
    throw new TypeError(`→ float: ${names.join(', ')} has no value`);
  }
  if (digits === undefined) return evaluate(expression);
  return String(evaluate(expression, {}, { digits: numberOf('float', digits) }));
}

const collectOver: Step = (e, args) => collect(e, variableOf('collect', e, args));
const partialFractions: Step = (e, args) => apart(e, variableOf('parfrac', e, args));
const differentiateBy: Step = (e, args) =>
  derivative(e, variableOf('diff', e, args), args[1] === undefined ? 1 : numberOf('diff', args[1]));

/** The steps by name. The Mathcad keywords are next to the names of this library. */
const STEPS: Readonly<Record<string, Step>> = {
  simplify: (e) => casSimplify(e),
  expand: (e) => casExpand(e),
  factor: (e) => casFactor(e),
  collect: collectOver,
  parfrac: partialFractions,
  apart: partialFractions,
  together: (e) => together(e),
  combine: (e) => together(e),
  coeffs: (e, args) => coeffs(e, variableOf('coeffs', e, args), 'asc-all'),
  substitute: substituteAll,
  diff: differentiateBy,
  derivative: differentiateBy,
  integrate: (e, args) => antiderivative(e, variableOf('integrate', e, args)),
  solve: (e, args) => solve(e, variableOf('solve', e, args)),
  series: (e, args) => {
    // `series(x)`, `series(x = 1)` and `series(x = 1, 4)`: the centre is written as an equation.
    const [first = variableOf('series', e, []), order = '5'] = args;
    const [name = '', centre = '0'] = first.split('=').map((part) => part.trim());
    const n = numberOf('series', order);
    if (!Number.isInteger(n) || n < 0) throw new RangeError('→ series: the order is an integer');
    return series(e, variableOf('series', e, [name]), numberOf('series', centre), n);
  },
  laplace: (e, args) => laplace(e, variableOf('laplace', e, args), args[1] ?? 's'),
  invlaplace: (e, args) => inverseLaplace(e, variableOf('invlaplace', e, args), args[1] ?? 't'),
  float,
};

/**
 * Carry out the steps after `→` on an expression, one after another. Without a step the
 * expression is simplified.
 *
 * @param expression - The expression, in the worksheet syntax, with its definitions filled in
 * @param steps - The steps, each a name and its arguments as text: `simplify`, `expand`, `factor`,
 *   `collect(x)`, `parfrac(x)` or `apart(x)`, `together` or `combine`, `coeffs(x)`,
 *   `substitute(x = v, ...)`, `diff(x, n)`, `integrate(x)`, `solve(x)`, `series(x = a, n)`,
 *   `laplace(t)`, `invlaplace(s)` and `float(digits)`. A step after a list works on each item
 * @returns A formula as text; a list for `solve` and `coeffs`; a number for `float`
 * @throws RangeError for an unknown step
 *
 * @example
 * ```ts
 * symbolicEvaluate('(x + 1)^2', [{ name: 'expand', args: [] }]); // 'x^2 + 2*x + 1'
 * symbolicEvaluate('∑(k, k, 1, n)', []); // the formula for the sum
 * ```
 */
export function symbolicEvaluate(expression: string, steps: readonly SymbolicStep[] = []): unknown {
  if (typeof expression !== 'string') throw new TypeError('symbolicEvaluate: expected a text');
  let value: unknown = steps[0]?.name === 'solve' ? equation(expression) : plain(expression);
  if (steps.length === 0) return casSimplify(value as string);
  for (const { name, args } of steps) {
    if (!Object.hasOwn(STEPS, name)) {
      throw new RangeError(
        `→ ${name}: unknown symbolic step; use ${Object.keys(STEPS).join(', ')}`
      );
    }
    const step = STEPS[name] as Step;
    const apply = (item: unknown): unknown => step(String(item), args);
    value = Array.isArray(value) ? value.map(apply) : apply(value);
  }
  return value;
}
