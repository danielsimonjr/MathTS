/**
 * The text of an expression under the display preferences of `sympref`.
 *
 * @packageDocumentation
 */

import {
  type Sx,
  sxAdd,
  sxCall,
  sxFreeSymbols,
  sxInteger,
  sxMul,
  sxNeg,
  sxPow,
  sxSplitCoefficient,
  sxSym,
  SX_I,
} from '../exact-expression/sx.js';
import { evaluateSx, parseSx, printSx } from '../exact-expression/sx-text.js';
import { symPreferences } from '../symbolic-core/sym-preferences.js';

/** A number as MATLAB's short format writes it. */
function shortNumber(v: number): string {
  const size = Math.abs(v);
  return size >= 1e5 || size < 1e-3 ? v.toExponential(4) : v.toFixed(4);
}

function decimalNode(v: number): Sx {
  if (Number.isInteger(v) && Math.abs(v) < 1e5) return parseSx(String(v));
  const node = sxSym(shortNumber(Math.abs(v)), true);
  return v < 0 ? sxNeg(node) : node;
}

/** Replace each constant that is not an integer by its decimal value. */
function withDecimals(e: Sx): Sx {
  if (sxInteger(e) !== null || e.kind === 'sym') return e;
  if (sxFreeSymbols(e).size === 0) {
    const v = evaluateSx(e);
    if (!Number.isFinite(v.re) || !Number.isFinite(v.im)) return e;
    return v.im === 0
      ? decimalNode(v.re)
      : sxAdd(decimalNode(v.re), sxMul(decimalNode(v.im), SX_I));
  }
  const split = (list: readonly Sx[], join: (...parts: Sx[]) => Sx): Sx => {
    const constant = list.filter((x) => sxFreeSymbols(x).size === 0);
    const rest = list.filter((x) => sxFreeSymbols(x).size > 0).map(withDecimals);
    return constant.length === 0 ? join(...rest) : join(withDecimals(join(...constant)), ...rest);
  };
  switch (e.kind) {
    case 'add':
      return split(e.terms, sxAdd);
    case 'mul':
      return split(e.factors, sxMul);
    case 'pow':
      return sxPow(withDecimals(e.base), withDecimals(e.exp));
    case 'call':
      return sxCall(e.fn, ...e.args.map(withDecimals));
    default:
      return e;
  }
}

/** The total degree of a term in its symbols. */
function degreeOf(term: Sx): number {
  const factors = term.kind === 'mul' ? term.factors : [term];
  return factors.reduce((s, f) => {
    if (f.kind === 'sym') return s + (f.name === 'i' || /^\d/.test(f.name) ? 0 : 1);
    if (f.kind === 'pow' && f.base.kind === 'sym') return s + (sxInteger(f.exp) ?? 0);
    return s;
  }, 0);
}

function orderedText(e: Sx, up: boolean): string {
  if (e.kind !== 'add') return printSx(e);
  const terms = e.terms.map((t) => ({ t, d: degreeOf(t) }));
  terms.sort((a, b) => (up ? a.d - b.d : b.d - a.d) || (printSx(a.t) < printSx(b.t) ? -1 : 1));
  return terms
    .map(({ t }, k) => {
      const negative = sxSplitCoefficient(t).c.num < 0n;
      const body = printSx(negative ? sxNeg(t) : t);
      if (k === 0) return negative ? `-${body}` : body;
      return `${negative ? '-' : '+'} ${body}`;
    })
    .join(' ');
}

/** The text of an expression under the preferences; the text itself with the default preferences. */
export function displayText(expr: string): string {
  const { FloatingPointOutput: decimals, PolynomialDisplayStyle: style } = symPreferences;
  if (!decimals && style === 'default') return expr;
  let e: Sx;
  try {
    e = parseSx(expr);
  } catch (error) {
    // A condition or a list is not an expression: its text has no other form.
    if (error instanceof SyntaxError) return expr;
    throw error;
  }
  if (decimals) e = withDecimals(e);
  return style === 'default' ? printSx(e) : orderedText(e, style === 'ascend');
}
