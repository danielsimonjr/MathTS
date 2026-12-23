/**
 * Elimination of quantifiers (`Resolve`).
 *
 * @packageDocumentation
 */

import { Exists, ForAll, type QuantifierDomain } from '../symbolic-logic/logic-cad.js';
import type { BoolNode } from '../symbolic-logic/boolean-formula.js';
import { type SymInput } from '../symbolic-toolbox/sym-core.js';
import { eliminateComplex } from './complex-elimination.js';
import { formulaNames, type PrenexFormula, readPrenex } from './quantifier-prefix.js';
import { decomposeSystem, readFormulaText } from './real-decomposition.js';

/** The text of a formula without quantifiers. */
function formulaText(node: BoolNode): string {
  switch (node.kind) {
    case 'const':
      return String(node.value);
    case 'atom':
      return node.text;
    case 'rel':
      return `${node.lhs} ${node.op} ${node.rhs}`;
    case 'not':
      return `!(${formulaText(node.child)})`;
    default: {
      const sign = { and: '&&', or: '||', xor: 'xor', implies: '=>', iff: '<=>' }[node.kind];
      return `(${formulaText(node.left)}) ${sign} (${formulaText(node.right)})`;
    }
  }
}

/** Eliminate the blocks of equal quantifiers from the inside with `Exists` and `ForAll`. */
function eliminateBlocks(
  { prefix, matrix }: PrenexFormula,
  domain: QuantifierDomain
): boolean | string {
  let text: boolean | string = formulaText(matrix);
  let end = prefix.length;
  while (end > 0 && typeof text === 'string') {
    let start = end - 1;
    while (start > 0 && prefix[start - 1].kind === prefix[end - 1].kind) start--;
    const names = prefix.slice(start, end).map((q) => q.name);
    const apply: typeof Exists = prefix[start].kind === 'exists' ? Exists : ForAll;
    // The truth-table method takes any list; the other methods take the variables one by one.
    text = apply(names, text, domain);
    end = start;
  }
  return text;
}

/**
 * Eliminate the quantifiers of a formula (Wolfram `Resolve`). (`resolve` with a small letter is the
 * mathjs function that puts values into an expression tree.)
 *
 * The formula is a text with `Exists(x, f)`, `Exists([x, y], f)`, `Exists(x, condition, f)` and the
 * same forms of `ForAll`, nested in any way with `&&`, `||`, `!`, `=>` and `<=>`. Names without a
 * quantifier are free.
 *
 * - `'Reals'` (default): relations between rational functions with rational coefficients, by an exact
 *   cylindrical decomposition. The answer is a cylindrical formula in the free names, in the order in
 *   which they occur.
 * - `'PositiveReals'`: the same, where the quantified variables are positive.
 * - `'Complexes'`: polynomial equations and inequations (`==`, `!=`).
 * - `'Integers'`: one quantified variable and no free name.
 * - `'Booleans'`: names stand for truth values.
 *
 * @returns `true` or `false` when no free name is left, else a formula without quantifiers
 * @throws RangeError when the formula has a kind that the domain does not support
 *
 * @example
 * Resolve('Exists(x, x^2 + b*x + c == 0)')           // => 'c <= b^2/4'
 * Resolve('ForAll(x, Exists(y, y > x))')             // => true
 * Resolve('Exists(x, a*x + b == 0)', 'Complexes')    // => 'b == 0 || a != 0'
 */
export function Resolve(formula: SymInput, domain: QuantifierDomain = 'Reals'): boolean | string {
  const name = typeof domain === 'object' && domain !== null ? domain.name : domain;
  const prenex = readPrenex(readFormulaText(formula, 'Resolve'));
  const { prefix, matrix } = prenex;
  const bound = new Set(prefix.map((q) => q.name));
  const free = formulaNames(matrix).filter((v) => !bound.has(v));
  const settle = (text: string): boolean | string =>
    text === 'true' ? true : text === 'false' ? false : text;
  if (name === 'Reals' || name === 'PositiveReals') {
    let own = matrix;
    if (name === 'PositiveReals') {
      for (const { kind, name: v } of [...prefix].reverse()) {
        const positive: BoolNode = { kind: 'rel', lhs: v, op: '>', rhs: '0' };
        own = { kind: kind === 'exists' ? 'and' : 'implies', left: positive, right: own };
      }
    }
    const vars = [...free, ...prefix.map((q) => q.name)];
    if (vars.length > 0) {
      const text = decomposeSystem(
        own,
        vars,
        prefix.map((q) => q.kind),
        'Resolve'
      );
      if (text !== null) return settle(text);
    }
  } else if (name === 'Complexes') {
    const text = eliminateComplex(matrix, free, prefix);
    if (text !== null) return settle(text);
    throw new RangeError(
      'Resolve: over the complex numbers a formula has polynomial equations and inequations only'
    );
  } else if (name === 'Integers' && prefix.length !== 1) {
    throw new RangeError('Resolve: over the integers there must be one quantified variable');
  }
  if (prefix.length === 0) {
    throw new RangeError('Resolve: the formula has no quantifier and is not a polynomial system');
  }
  return eliminateBlocks(prenex, domain);
}
