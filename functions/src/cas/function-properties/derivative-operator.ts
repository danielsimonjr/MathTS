/**
 * Partial derivatives of any order (Wolfram `D`).
 *
 * @packageDocumentation
 */

import {
  SX_ZERO,
  type Sx,
  sxAdd,
  sxFreeSymbols,
  sxMul,
  sxReplaceSymbol,
  sxSym,
} from '../exact-expression/sx.js';
import {
  differentiateSx,
  printSx,
  requireVariable,
  sxIsZero,
  toSx,
} from '../exact-expression/sx-text.js';
import { sxSimplify } from '../exact-expression/sx-rational.js';

/**
 * What to differentiate by: `'x'`, `['x', n]` for the n-th derivative, or `[['x', 'y']]` for the
 * list of derivatives by each name (a gradient); `[['x', 'y'], n]` repeats that n times.
 */
export type DerivativeSpec =
  | string
  | readonly [string, number]
  | readonly [readonly string[]]
  | readonly [readonly string[], number];

/** Options of {@link D}. */
export interface DerivativeOptions {
  /** Symbols that depend on the variables; their derivatives are written `diff(y, x)`. */
  nonConstants?: readonly string[];
}

/** An expression text, or nested lists of them. */
export type DerivativeResult = string | DerivativeResult[];

const MAX_ORDER = 100;

/**
 * Partial derivatives (Wolfram `D`): `D(f, 'x')`, `D(f, ['x', n])`, `D(f, 'x', 'y')`, and
 * gradients and Hessians with a list of names.
 *
 * Knows the derivatives of the elementary functions and of `erf`, `erfc`, `erfi`, `gamma`,
 * `lgamma`, `digamma`, `polygamma`, Bessel and Airy functions, `lambertW` and the exponential
 * integrals.
 *
 * @param f - Expression, or a (nested) list of expressions
 * @param args - The variables in order, each a {@link DerivativeSpec}; the last argument can be
 *   an options object
 * @returns Text; a list when `f` or a specification is a list
 * @throws RangeError for a function without a derivative rule
 *
 * @example
 * D('erf(x)', 'x');              // => '2*exp(-x^2)/sqrt(pi)'
 * D('x^5', ['x', 3]);            // => '60*x^2'
 * D('x^2*y', [['x', 'y']]);      // => ['2*x*y', 'x^2']
 * D('x*y', 'x', { nonConstants: ['y'] }); // => 'diff(y, x)*x + y'
 */
export function D(
  f: DerivativeResult | number,
  ...args: ReadonlyArray<DerivativeSpec | DerivativeOptions>
): DerivativeResult {
  const caller = 'D';
  let options: DerivativeOptions = {};
  const specs: DerivativeSpec[] = [];
  args.forEach((a, k) => {
    if (typeof a === 'string' || Array.isArray(a)) specs.push(a as DerivativeSpec);
    else if (k === args.length - 1 && typeof a === 'object' && a !== null) {
      options = a as DerivativeOptions;
    } else throw new TypeError(`${caller}: give a variable, [variable, order] or [[variables]]`);
  });
  if (specs.length === 0) throw new TypeError(`${caller}: name a variable`);
  const moving = (options.nonConstants ?? []).map((y) =>
    requireVariable(y, caller, 'nonConstants')
  );
  // The symbol of a derivative of y is y__x__x__; the variables are sorted.
  const mark = (y: string, by: readonly string[]): string => `${y}__${[...by].sort().join('__')}__`;
  const labels = new Map<string, { y: string; by: string[] }>();
  const derive = (e: Sx, x: string): Sx => {
    const terms = [rule(e, x)];
    for (const s of sxFreeSymbols(e)) {
      if (s === x) continue;
      const known = labels.get(s) ?? (moving.includes(s) ? { y: s, by: [] } : null);
      if (known === null) continue;
      const by = [...known.by, x];
      const name = mark(known.y, by);
      labels.set(name, { y: known.y, by });
      terms.push(sxMul(rule(e, s), sxSym(name)));
    }
    return sxAdd(...terms);
  };
  const show = (e: Sx): string => {
    const names = new Map<string, string>();
    let k = 0;
    let marked = e;
    for (const s of sxFreeSymbols(e)) {
      const known = labels.get(s);
      if (known === undefined) continue;
      const counts = new Map<string, number>();
      for (const v of [...known.by].sort()) counts.set(v, (counts.get(v) ?? 0) + 1);
      const by = [...counts].map(([v, n]) => (n === 1 ? v : `${v}, ${n}`)).join(', ');
      const short = `diff_mark_${k++}_`;
      names.set(short, `diff(${known.y}, ${by})`);
      marked = sxReplaceSymbol(marked, s, sxSym(short));
    }
    let text = printSx(marked);
    for (const [short, full] of names) text = text.split(short).join(full);
    return text;
  };
  type Nested = Sx | Nested[];
  const map = (v: Nested, fn: (e: Sx) => Nested): Nested =>
    Array.isArray(v) ? v.map((w) => map(w, fn)) : fn(v);
  const read = (v: DerivativeResult | number): Nested =>
    Array.isArray(v) ? v.map(read) : toSx(v, caller);
  let value = read(f);
  for (const spec of specs) {
    const [by, times = 1] =
      typeof spec === 'string' ? [spec] : (spec as readonly [string, number?]);
    if (!Number.isInteger(times) || times < 0 || times > MAX_ORDER) {
      throw new RangeError(`${caller}: the order must be an integer from 0 to ${MAX_ORDER}`);
    }
    const list: unknown = by;
    if (Array.isArray(list)) {
      if (list.length === 0) throw new TypeError(`${caller}: the list of variables is empty`);
      const names = list.map((v) => requireVariable(v, caller));
      for (let k = 0; k < times; k++)
        value = map(value, (e) => names.map((x) => tidy(derive(e, x))));
      continue;
    }
    const x = requireVariable(by, caller);
    for (let k = 0; k < times; k++) value = map(value, (e) => tidy(derive(e, x)));
  }
  const text = (v: Nested): DerivativeResult => (Array.isArray(v) ? v.map(text) : show(v));
  return text(value);
}

function rule(e: Sx, x: string): Sx {
  try {
    return differentiateSx(e, x);
  } catch (error) {
    if (error instanceof RangeError) throw new RangeError(`D: ${error.message}`);
    throw error;
  }
}

/** The shorter of the plain and the simplified form; long forms stay as they are. */
function tidy(e: Sx): Sx {
  if (sxIsZero(e)) return SX_ZERO;
  const plain = printSx(e);
  if (plain.length > 4000) return e;
  const s = sxSimplify(e);
  return printSx(s).length <= plain.length ? s : e;
}
