/**
 * Substitute values without a computation (`explicit`), and name the repeated parts of expressions
 * (`decomp`).
 *
 * @packageDocumentation
 */

import { isFraction } from '@danielsimonjr/mathts-core';
import { parse } from '../../../../functions/src/support/evaluate.js';
import {
  type Sx,
  sxAdd,
  sxCall,
  sxFreeSymbols,
  sxMul,
  sxPow,
  sxSplitCoefficient,
  sxSym,
} from '../exact-expression/sx.js';
import { printSx } from '../exact-expression/sx-text.js';
import { readEntry } from '../symbolic-matrix/exact-rows.js';
import type { AstNode } from '../symbolic-core/syntax-tree.js';
import { type SymInput, toExprString } from '../symbolic-toolbox/sym-core.js';

/**
 * Put values in place of the names in an expression and compute nothing (Mathcad `explicit`). The
 * result shows the numbers of a calculation.
 *
 * @param expr - The expression
 * @param values - The value of each name: a number or an expression
 * @param names - The names to replace, default all names in `values`
 *
 * @example
 * explicit('m*v^2/2', { m: 80, v: -3 })          // => '80 * (-3) ^ 2 / 2'
 * explicit('m*v^2/2', { m: 80, v: 'v0 + a' }, ['v']) // => 'm * (v0 + a) ^ 2 / 2'
 */
export function explicit(
  expr: SymInput,
  values: Readonly<Record<string, SymInput>>,
  names: readonly string[] = Object.keys(values)
): string {
  if (typeof values !== 'object' || values === null) {
    throw new TypeError('explicit: the values must be a record');
  }
  const source = toExprString(expr);
  if (source.trim() === '') throw new TypeError('explicit: the expression is empty');
  const map = new Map<string, string>();
  for (const name of names) {
    if (!Object.hasOwn(values, name)) throw new RangeError(`explicit: no value for ${name}`);
    const value = values[name];
    if (typeof value === 'number' && Number.isNaN(value)) {
      throw new RangeError(`explicit: the value of ${name} is not a number`);
    }
    const text = toExprString(value);
    // A name or a plain number needs no parentheses in any place.
    map.set(name, /^\w+(?:\.\d+)?$/.test(text) && !isFraction(value) ? text : `(${text})`);
  }
  return parse(source)
    .transform((node) => {
      const { type, name } = node as AstNode;
      const text = type === 'SymbolNode' && name !== undefined ? map.get(name) : undefined;
      return text === undefined ? node : parse(text);
    })
    .toString();
}

/** The parts that {@link decomp} can name. */
export type DecompPart = 'power' | 'func' | 'coeff' | 'expr';

/** Options of {@link decomp}. */
export interface DecompOptions {
  /**
   * The parts that get a name: powers and roots, function calls, products (`'coeff'`) and sums
   * (`'expr'`). Default: all.
   */
  parts?: readonly DecompPart[];
  /** The largest number of names. The parts that save the most text come first. */
  max?: number;
  /** The start of each name, default `'t'` for `t1, t2, ...`. */
  prefix?: string;
}

/** Result of {@link decomp}. */
export interface DecompResult<T> {
  /** The expression, or the list of expressions, in terms of the new names. */
  expr: T;
  /** The new names with their expressions, in an order in which each uses only earlier names. */
  definitions: Array<[string, string]>;
}

const PART_KINDS: Readonly<Record<string, DecompPart>> = {
  pow: 'power',
  call: 'func',
  mul: 'coeff',
  add: 'expr',
};

const childrenOf = (e: Sx): readonly Sx[] => {
  switch (e.kind) {
    case 'add':
      return e.terms;
    case 'mul':
      return e.factors;
    case 'pow':
      return [e.base, e.exp];
    case 'call':
      return e.args;
    default:
      return [];
  }
};

/** Give names to the parts that occur more than once. */
function nameParts(
  roots: readonly Sx[],
  kinds: ReadonlySet<DecompPart>,
  max: number,
  prefix: string
): { exprs: Sx[]; definitions: Array<[string, string]> } {
  const counts = new Map<string, { e: Sx; n: number; at: number }>();
  const visit = (e: Sx): void => {
    const seen = counts.get(e.key);
    if (seen !== undefined) {
      // The inside of a repeated part repeats with it and is not counted again.
      seen.n++;
      return;
    }
    childrenOf(e).forEach(visit);
    counts.set(e.key, { e, n: 1, at: counts.size });
  };
  roots.forEach(visit);
  const saving = (c: { e: Sx; n: number }): number => (c.n - 1) * printSx(c.e).length;
  const chosen = [...counts.values()]
    .filter(({ e, n }) => {
      const kind = PART_KINDS[e.kind];
      if (n < 2 || kind === undefined || !kinds.has(kind)) return false;
      // A number times a name, or a constant, is as short as a new name.
      const { rest } = sxSplitCoefficient(e);
      return rest !== null && rest.kind !== 'sym' && sxFreeSymbols(e).size > 0;
    })
    .sort((a, b) => saving(b) - saving(a))
    .slice(0, max)
    .sort((a, b) => a.at - b.at);
  const used = new Set(roots.flatMap((e) => [...sxFreeSymbols(e)]));
  const names = new Map<string, Sx>();
  let k = 0;
  const rebuild = (e: Sx, top = false): Sx => {
    const own = top ? undefined : names.get(e.key);
    if (own !== undefined) return own;
    switch (e.kind) {
      case 'add':
        return sxAdd(...e.terms.map((x) => rebuild(x)));
      case 'mul':
        return sxMul(...e.factors.map((x) => rebuild(x)));
      case 'pow':
        return sxPow(rebuild(e.base), rebuild(e.exp));
      case 'call':
        return sxCall(e.fn, ...e.args.map((x) => rebuild(x)));
      default:
        return e;
    }
  };
  const definitions = chosen.map(({ e }): [string, string] => {
    do k++;
    while (used.has(`${prefix}${k}`));
    const text = printSx(rebuild(e, true));
    names.set(e.key, sxSym(`${prefix}${k}`));
    return [`${prefix}${k}`, text];
  });
  return { exprs: roots.map((e) => rebuild(e)), definitions };
}

/**
 * Write a long expression, or a list of them, with names for the parts that occur more than once
 * (Mathcad `decomp`).
 *
 * @example
 * decomp('sin(a + b)^2*(a + b)')
 * // => { expr: 't1*sin(t1)^2', definitions: [['t1', 'a + b']] }
 */
export function decomp(expr: SymInput, options?: DecompOptions): DecompResult<string>;
export function decomp(expr: readonly SymInput[], options?: DecompOptions): DecompResult<string[]>;
export function decomp(
  expr: SymInput | readonly SymInput[],
  options: DecompOptions = {}
): DecompResult<string> | DecompResult<string[]> {
  const { parts = ['power', 'func', 'coeff', 'expr'], max = Infinity, prefix = 't' } = options;
  const known = Object.values(PART_KINDS);
  if (!Array.isArray(parts) || parts.some((p: DecompPart) => !known.includes(p))) {
    throw new RangeError(`decomp: parts must be a list of ${known.join(', ')}`);
  }
  if (max !== Infinity && (!Number.isInteger(max) || max < 0)) {
    throw new RangeError('decomp: max must be a nonnegative integer');
  }
  if (typeof prefix !== 'string' || !/^[A-Za-z_]\w*$/.test(prefix)) {
    throw new TypeError('decomp: prefix must be a name');
  }
  const list = (Array.isArray(expr) ? expr : [expr]) as readonly SymInput[];
  const { exprs, definitions } = nameParts(
    list.map((v) => readEntry(v, 'decomp', 'expression')),
    new Set(parts),
    max,
    prefix
  );
  const texts = exprs.map(printSx);
  return Array.isArray(expr) ? { expr: texts, definitions } : { expr: texts[0], definitions };
}
