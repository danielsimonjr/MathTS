/**
 * Continued fractions of exact numbers and of functions (`confrac`).
 *
 * @packageDocumentation
 */

import { type BigRat, bigRat } from '../../../../functions/src/typed/algebra/expr-ast.js';
import {
  type Sx,
  sxAdd,
  sxDiv,
  sxExpand,
  sxFreeSymbols,
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxRational,
  sxReplaceSymbol,
  sxSub,
  sxSym,
} from '../exact-expression/sx.js';
import { expandAt } from '../exact-expression/puiseux.js';
import { sxCancel, sxSimplify } from '../exact-expression/sx-rational.js';
import {
  decimalToRational,
  printSx,
  requireVariable,
  sxIsZero,
  toSx,
} from '../exact-expression/sx-text.js';
import { readEntry } from '../symbolic-matrix/exact-rows.js';
import { type SymInput, vpa } from '../symbolic-toolbox/sym-core.js';

/** Options of {@link confrac}. */
export interface ConfracOptions {
  /** The variable of a function; without it the expression must be a number. */
  variable?: string;
  /** The point at which a function is expanded, default 0. */
  point?: SymInput;
  /** The largest number of partial denominators, default 10. */
  terms?: number;
}

/** A continued fraction `b0 + a1/(b1 + a2/(b2 + ...))`. */
export interface ConfracResult {
  /** The partial denominators `b0, b1, ...`. */
  denominators: string[];
  /** The partial numerators `a1, a2, ...`: 1 for a number, powers of `x - point` for a function. */
  numerators: string[];
  /** Whether the fraction ends, so that it is equal to the input. */
  exact: boolean;
  /** The value of the listed terms as one quotient. */
  convergent: string;
  /** The nested form. */
  toString(): string;
}

function finish(b: readonly Sx[], a: readonly Sx[], exact: boolean): ConfracResult {
  let value = b[b.length - 1];
  for (let k = b.length - 2; k >= 0; k--) value = sxCancel(sxAdd(b[k], sxDiv(a[k], value)));
  const nested = (k: number): string => {
    const own = printSx(b[k]);
    if (k === b.length - 1) return own;
    const top = printSx(a[k]);
    const below = nested(k + 1);
    const plain = /^\w+$/.test(below) ? below : `(${below})`;
    const quotient = `${/^[\w^]+$/.test(top) ? top : `(${top})`}/${plain}`;
    return own === '0' ? quotient : `${own} + ${quotient}`;
  };
  return Object.freeze({
    denominators: b.map(printSx),
    numerators: a.map(printSx),
    exact,
    convergent: printSx(value),
    toString: () => nested(0),
  });
}

const floorOf = (r: BigRat): bigint => {
  const q = r.num / r.den;
  return r.num % r.den !== 0n && r.num < 0n ? q - 1n : q;
};

/** The partial quotients that two bounds have in common, and whether the expansion ends. */
function commonQuotients(low: BigRat, high: BigRat, terms: number): { q: bigint[]; ends: boolean } {
  const q: bigint[] = [];
  let [a, b] = [low, high];
  while (q.length < terms) {
    const n = floorOf(a);
    if (n !== floorOf(b)) return { q, ends: false };
    q.push(n);
    const [x, y] = [a.num - n * a.den, b.num - n * b.den];
    if (x === 0n || y === 0n) return { q, ends: x === 0n && y === 0n };
    [a, b] = [bigRat(a.den, x), bigRat(b.den, y)];
  }
  return { q, ends: false };
}

function numberFraction(e: Sx, terms: number): ConfracResult {
  const make = (q: readonly bigint[], exact: boolean): ConfracResult =>
    finish(
      q.map((v) => sxNum(v)),
      q.slice(1).map(() => sxNum(1)),
      exact
    );
  const r = sxRational(e);
  if (r !== null) {
    const { q, ends } = commonQuotients(r, r, terms);
    return make(q, ends);
  }
  // Bounds with more and more digits until they agree on enough quotients.
  for (let digits = 20 + 3 * terms; digits <= 900; digits *= 2) {
    const v = decimalToRational(vpa(printSx(e), digits));
    const size = String(v.num < 0n ? -v.num / v.den : v.num / v.den).length;
    const unit = 10n ** BigInt(Math.max(1, digits - size - 5));
    const at = (sign: bigint): BigRat => bigRat(v.num * unit + sign * v.den, v.den * unit);
    const { q } = commonQuotients(at(-1n), at(1n), terms);
    if (q.length === terms) return make(q, false);
  }
  throw new RangeError('confrac: the number is not known to enough digits');
}

type Series = Array<{ e: BigRat; c: Sx }>;

/** `1/s` for a power series that starts with a constant, up to and without the power `order`. */
function invertSeries(s: Series, step: bigint, order: number): Sx[] {
  // Coefficients on the grid of powers k/step.
  const c: Sx[] = Array.from({ length: order }, () => sxNum(0));
  for (const t of s) {
    const k = Number((t.e.num * step) / t.e.den);
    if (k < order) c[k] = t.c;
  }
  const out: Sx[] = [sxPow(c[0], sxNum(-1))];
  for (let k = 1; k < order; k++) {
    const sum = sxAdd(...Array.from({ length: k }, (_, j) => sxMul(c[k - j], out[j])));
    out.push(sxSimplify(sxNeg(sxDiv(sum, c[0]))));
  }
  return out;
}

function functionFraction(e: Sx, x: string, point: Sx, terms: number): ConfracResult {
  const t = 't_local_';
  const local = sxReplaceSymbol(e, x, sxAdd(point, sxSym(t, true)));
  const own = sxExpand(sxSub(sxSym(x), point));
  for (let width = 2 * terms + 4; ; width *= 2) {
    const series = expandAt(local, t, bigRat(BigInt(width), 1n));
    if (series.terms.some((v) => v.e.num < 0n)) {
      throw new RangeError('confrac: the function has a pole at the point');
    }
    const step = series.terms.reduce((m, v) => {
      let [a, b] = [m, v.e.den];
      while (b !== 0n) [a, b] = [b, a % b];
      return (m / a) * v.e.den;
    }, 1n);
    let rest: Series = [...series.terms];
    let known = width * Number(step);
    const b: Sx[] = [];
    const a: Sx[] = [];
    let ends = false;
    while (b.length < terms) {
      const head = rest.find((v) => v.e.num === 0n);
      b.push(head?.c ?? sxNum(0));
      const tail = rest.filter((v) => v.e.num !== 0n && !sxIsZero(v.c));
      if (tail.length === 0) {
        ends = series.order === null || known > 1;
        break;
      }
      const low = tail[0].e;
      const shift = Number((low.num * step) / low.den);
      known -= shift;
      if (known < 1) break;
      a.push(sxPow(own, sxNum(low.num, low.den)));
      const shifted = tail.map((v) => ({
        e: bigRat(v.e.num * low.den - low.num * v.e.den, v.e.den * low.den),
        c: v.c,
      }));
      rest = invertSeries(shifted, step, known).map((c, k) => ({ e: bigRat(BigInt(k), step), c }));
      rest = rest.filter((v) => !sxIsZero(v.c));
    }
    if (b.length === terms || ends) {
      const result = finish(b, a.slice(0, b.length - 1), false);
      // The series ends only for some functions: compare the quotient with the function.
      const same = ends && sxIsZero(sxSimplify(sxSub(toSx(result.convergent, 'confrac'), e)));
      return Object.freeze({ ...result, exact: same });
    }
    if (width > 400) throw new RangeError('confrac: the expansion needs too many terms');
  }
}

/**
 * The continued fraction of a number or of a function (Mathcad `confrac`).
 *
 * A number gives its regular continued fraction, with exact arithmetic: a rational number to its end,
 * another exact constant to the number of `terms`. A function of `variable` gives
 * `b0 + x^e1/(b1 + x^e2/(b2 + ...))` with constants `b`, which agrees with the Taylor series.
 *
 * @throws RangeError when the function has a pole or no series at the point
 *
 * @example
 * confrac('355/113').denominators                 // => ['3', '7', '16']
 * confrac('sqrt(2)', { terms: 4 }).denominators   // => ['1', '2', '2', '2']
 * String(confrac('tan(x)', { variable: 'x', terms: 4 }))
 * // => 'x/(1 + x^2/(-3 + x^2/5))'
 */
export function confrac(expr: SymInput, options: ConfracOptions = {}): ConfracResult {
  const { variable, point = 0, terms = 10 } = options;
  if (!Number.isInteger(terms) || terms < 1 || terms > 100) {
    throw new RangeError('confrac: terms must be an integer from 1 to 100');
  }
  const e = readEntry(expr, 'confrac', 'expression');
  if (variable !== undefined) {
    const x = requireVariable(variable, 'confrac');
    return functionFraction(e, x, readEntry(point, 'confrac', 'the point'), terms);
  }
  if (sxFreeSymbols(e).size > 0) {
    throw new RangeError('confrac: a function needs the option variable');
  }
  return numberFraction(e, terms);
}
