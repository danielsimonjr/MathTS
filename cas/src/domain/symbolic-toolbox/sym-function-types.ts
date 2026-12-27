/**
 * Symbolic functions as values (`symfun`), the symbolic truth values, and the type of the top
 * operator of an expression (`symFunType`).
 *
 * @packageDocumentation
 */

import { isSymMatrixValue } from '../../../../functions/src/shared/sym-brand.js';
import { type Sx, sxCall, sxFreeSymbols, sxHas, sxRational } from '../exact-expression/sx.js';
import { parseSx } from '../exact-expression/sx-text.js';
import { type BoolNode, parseBooleanFormula } from '../symbolic-logic/boolean-formula.js';
import { SymExpr, SymFunction, type SymInput, toExprString } from './sym-core.js';

/** The symbolic constant for a true condition (MATLAB `symtrue`). `and`, `or`, `not` and `xor` read it. */
export const symtrue: SymExpr = /* @__PURE__ */ new SymExpr('true');

/** The symbolic constant for a false condition (MATLAB `symfalse`). */
export const symfalse: SymExpr = /* @__PURE__ */ new SymExpr('false');

/**
 * Create a symbolic function from an expression and the names of its arguments (MATLAB `symfun`).
 *
 * @param formula - The expression of the function
 * @param inputs - Name, or list of names, of the arguments in order. The formula can hold other
 *   symbols, and an argument need not occur in it.
 * @param name - The name of the function, default `'f'`
 * @returns A `SymFunction`: `call(...)` applies it, `argnames` and `formula` read it
 *
 * @example
 * const f = symfun('x^2 + y', ['x', 'y']);
 * f.call(3, 'a').expr // => 'a + 9'
 * argnames(f)         // => ['x', 'y']
 */
export function symfun(
  formula: SymInput,
  inputs: SymInput | readonly SymInput[],
  name = 'f'
): SymFunction {
  const list = (Array.isArray(inputs) ? inputs : [inputs]).map(toExprString);
  if (list.length === 0) throw new RangeError('symfun: a function needs at least one argument');
  if (new Set(list).size !== list.length) {
    throw new RangeError('symfun: the names of the arguments must differ');
  }
  const body = toExprString(formula);
  if (body === '') throw new TypeError('symfun: the formula is empty');
  return new SymFunction(name, list, body);
}

const RELATIONS = { '==': 'eq', '!=': 'ne', '<': 'lt', '>': 'lt', '<=': 'le', '>=': 'le' } as const;

/** Constants that have a name. */
const NAMED_CONSTANTS = new Set(['pi', 'e', 'EulerGamma', 'Catalan', 'phi', 'tau']);

function expressionType(e: Sx, text: string): string {
  const free = sxFreeSymbols(e);
  if (free.size === 0) {
    const r = sxRational(e);
    if (r !== null) {
      if (/^[-+\s]*(?:\d+\.\d*|\.\d+|\d+(?:\.\d*)?e[-+]?\d+)$/i.test(text)) return 'vpareal';
      return r.den === 1n ? 'integer' : 'rational';
    }
    if (sxHas(e, 'i') && isRationalComplex(e)) return 'complex';
  }
  switch (e.kind) {
    case 'num':
      return 'integer';
    case 'sym':
      return NAMED_CONSTANTS.has(e.name) ? 'constant' : e.name === 'i' ? 'complex' : 'variable';
    case 'add':
      return 'plus';
    case 'mul':
      return 'times';
    case 'pow':
      return 'power';
    case 'call':
      return e.key === sxCall('exp', parseSx('1')).key ? 'constant' : e.fn;
  }
}

/** Whether an expression is `a + b*i` with rational numbers `a` and `b`. */
function isRationalComplex(e: Sx): boolean {
  const terms = e.kind === 'add' ? e.terms : [e];
  return terms.every((t) => {
    if (sxRational(t) !== null) return true;
    const factors = t.kind === 'mul' ? t.factors : [t];
    return factors.every((f) => sxRational(f) !== null || (f.kind === 'sym' && f.name === 'i'));
  });
}

function formulaType(node: BoolNode, text: string): string {
  switch (node.kind) {
    case 'const':
      return 'logicalconstant';
    case 'atom':
      return expressionType(parseSx(node.text), text);
    case 'rel':
      return RELATIONS[node.op];
    case 'implies':
      return 'or';
    case 'iff':
      return 'not';
    default:
      return node.kind;
  }
}

/**
 * The type of the top operator or function of an expression (MATLAB `symFunType`).
 *
 * - `'plus'`, `'times'`, `'power'`: a sum, a product or quotient, a power or square root
 * - the name of a function, such as `'sin'`, also for a function without a formula
 * - `'variable'`, `'constant'`, `'integer'`, `'rational'`, `'vpareal'` (a decimal), `'complex'`
 * - `'eq'`, `'ne'`, `'lt'` (both `<` and `>`), `'le'` (both `<=` and `>=`)
 * - `'and'`, `'or'`, `'not'`, `'xor'`, `'logicalconstant'`
 *
 * The expression is put in normal form first, so `x*x` is a power. An implication is an `or`, and an
 * equivalence the `not` of an `xor`.
 *
 * @param expr - An expression or condition, or a list or matrix of them
 * @returns The type, in the shape of the input
 *
 * @example
 * symFunType('x^2 + 1')                      // => 'plus'
 * symFunType(['x + y == 2', 'x <= 5', 'y > 3']) // => ['eq', 'le', 'lt']
 */
export function symFunType(expr: SymInput): string;
export function symFunType(expr: readonly SymInput[]): string[];
export function symFunType(expr: readonly (readonly SymInput[])[]): string[][];
export function symFunType(expr: unknown): unknown {
  if (Array.isArray(expr)) return expr.map((v: SymInput) => symFunType(v));
  if (isSymMatrixValue(expr)) return expr.entries.map((row) => row.map((v) => symFunType(v)));
  if (expr instanceof SymFunction) return symFunType(expr.body);
  const text = toExprString(expr as SymInput);
  if (text === '') throw new TypeError('symFunType: the expression is empty');
  return formulaType(parseBooleanFormula(text), text);
}
