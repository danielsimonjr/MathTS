/**
 * Truncated exact power series as objects: Taylor, Laurent and Puiseux expansions at a finite
 * point or at infinity, with the arithmetic, composition and reversion of such series.
 *
 * @packageDocumentation
 */

import { Fraction } from '@danielsimonjr/mathts-core';
import {
  type BigRat,
  bigRat,
  bigRatAdd,
  bigRatDiv,
  bigRatMul,
  bigRatNeg,
  bigRatSub,
} from '../../../../functions/src/typed/algebra/expr-ast.js';
import {
  SX_NEG_ONE,
  SX_ONE,
  SX_ZERO,
  type Sx,
  sxAdd,
  sxCall,
  sxExpand,
  sxHas,
  sxIsZeroNum,
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxRat,
  sxRational,
  sxReplaceKeys,
  sxReplaceSymbol,
  sxSub,
  sxSym,
} from '../exact-expression/sx.js';
import { printSx, requireVariable, sxIsZero, toSx } from '../exact-expression/sx-text.js';
import { sxSimplify } from '../exact-expression/sx-rational.js';
import {
  type Puiseux,
  type PuiseuxTerm,
  NoSeriesError,
  compareRat,
  expandAt,
  puiseuxAdd,
  puiseuxConstant,
  puiseuxMultiply,
  puiseuxPower,
} from '../exact-expression/puiseux.js';
import { applyAssumptions } from '../exact-expression/sx-assumptions.js';
import type { AssumptionInput } from '../../../../functions/src/typed/algebra/assumptions-store.js';

/** A center of an expansion: an exact text (`'pi'`), a number, a Fraction, or an infinity. */
export type SeriesCenter = string | number | Fraction;

/** Options of {@link Series} and {@link SeriesCoefficient}. */
export interface SeriesOptions {
  /** Facts about the parameters, such as `'a > 0'` or `{ a: 'positive' }`. */
  assumptions?: AssumptionInput;
}

const STEP = 't_series_';
const PLACE = 'u_series_';
const STEP_SYMBOL = /* @__PURE__ */ sxSym(STEP, true);
const PLACE_SYMBOL = /* @__PURE__ */ sxSym(PLACE, true);
const ONE: BigRat = { num: 1n, den: 1n };
const intRat = (n: number): BigRat => ({ num: BigInt(n), den: 1n });

type Center = { kind: 'finite'; at: Sx } | { kind: 'infinite'; sign: 1 | -1 };

function readCenter(value: unknown, caller: string): Center {
  if (value === Infinity || value === -Infinity) {
    return { kind: 'infinite', sign: value > 0 ? 1 : -1 };
  }
  if (typeof value === 'string') {
    const text = value.trim();
    if (/^\+?(Infinity|inf|oo)$/i.test(text)) return { kind: 'infinite', sign: 1 };
    if (/^-(Infinity|inf|oo)$/i.test(text)) return { kind: 'infinite', sign: -1 };
    return { kind: 'finite', at: toSx(text, caller, 'center') };
  }
  if (value instanceof Fraction) {
    return { kind: 'finite', at: sxNum(value.numerator, value.denominator) };
  }
  if (typeof value === 'number' && !Number.isNaN(value)) {
    return { kind: 'finite', at: toSx(value, caller, 'center') };
  }
  throw new TypeError(
    `${caller}: the center must be a real number, a Fraction or an expression string`
  );
}

const centerText = (c: Center): string =>
  c.kind === 'finite' ? printSx(c.at) : c.sign > 0 ? 'Infinity' : '-Infinity';

/** `x` in terms of the small positive step `t` (`side` -1 approaches a finite center from below). */
function pointOf(c: Center, side: 1 | -1 = 1): Sx {
  if (c.kind === 'infinite') return sxMul(sxNum(c.sign), sxPow(STEP_SYMBOL, SX_NEG_ONE));
  return sxAdd(c.at, sxMul(sxNum(side), STEP_SYMBOL));
}

/** The base of the powers as an expression in the variable: `x - x0`, `1/x` or `-1/x`. */
function baseOf(c: Center, variable: string): Sx {
  const x = sxSym(variable);
  if (c.kind === 'infinite') return sxMul(sxNum(c.sign), sxPow(x, SX_NEG_ONE));
  return sxSub(x, c.at);
}

const NON_ANALYTIC = new Set(['abs', 'sign', 'floor', 'ceil', 'round', 'fix']);

function hasNonAnalyticCall(e: Sx): boolean {
  switch (e.kind) {
    case 'call':
      return NON_ANALYTIC.has(e.fn) || e.args.some(hasNonAnalyticCall);
    case 'add':
      return e.terms.some(hasNonAnalyticCall);
    case 'mul':
      return e.factors.some(hasNonAnalyticCall);
    case 'pow':
      return hasNonAnalyticCall(e.base) || hasNonAnalyticCall(e.exp);
    default:
      return false;
  }
}

/** The exact expansion of `e` at a center, with every term of degree up to `n`. */
function expansionOf(e: Sx, variable: string, c: Center, n: number): Puiseux {
  const limit = intRat(n + 1);
  const at = (side: 1 | -1): Puiseux =>
    expandAt(sxReplaceSymbol(e, variable, pointOf(c, side)), STEP, limit);
  const right = at(1);
  if (c.kind === 'finite' && hasNonAnalyticCall(e)) {
    const left = at(-1);
    const flip = (x: PuiseuxTerm): Sx => sxMul(x.c, sxPow(SX_NEG_ONE, sxRat(x.e)));
    const same =
      left.terms.length === right.terms.length &&
      left.terms.every(
        (x, i) =>
          compareRat(x.e, right.terms[i].e) === 0 && sxIsZero(sxSub(flip(x), right.terms[i].c))
      );
    if (!same) {
      throw new NoSeriesError('the expansions from the left and from the right differ');
    }
  }
  return right;
}

const lcm = (a: bigint, b: bigint): bigint => {
  let [x, y] = [a, b];
  while (y !== 0n) [x, y] = [y, x % y];
  return (a / x) * b;
};

/**
 * A truncated power series `sum a_k*(x - x0)^((nmin + k)/den) + O((x - x0)^(nmax/den))` with
 * exact coefficients. The powers are powers of `1/x` when the center is infinite.
 *
 * @example
 * new SeriesData('x', 0, [1, 1, '1/2'], 0, 3).toString() // => '1 + x + x^2/2 + O(x^3)'
 */
export class SeriesData {
  /** The variable of the series. */
  readonly variable: string;
  /** The center as exact text; `'Infinity'` or `'-Infinity'` for an expansion in `1/x`. */
  readonly center: string;
  /** Exact coefficients of the powers `nmin/den, (nmin + 1)/den, ...`. */
  readonly coefficients: readonly string[];
  /** The lowest power, times `den`. */
  readonly nmin: number;
  /** The power of the error term, times `den`. */
  readonly nmax: number;
  /** The common denominator of the powers. */
  readonly den: number;

  /** The same coefficients in internal form. */
  readonly #values: readonly Sx[];
  readonly #center: Center;

  /**
   * Make a truncated series from its coefficients.
   *
   * @param variable - Name of the variable
   * @param center - Center of the expansion (a number, an exact text, or an infinity)
   * @param coefficients - Coefficients from the power `nmin/den` upward
   * @param nmin - Lowest power times `den`
   * @param nmax - Power of the error term times `den`
   * @param den - Common denominator of the powers (default 1)
   */
  constructor(
    variable: string,
    center: SeriesCenter,
    coefficients: ReadonlyArray<string | number>,
    nmin: number,
    nmax: number,
    den = 1
  ) {
    this.variable = requireVariable(variable, 'SeriesData');
    for (const [name, v] of [
      ['nmin', nmin],
      ['nmax', nmax],
      ['den', den],
    ] as const) {
      if (!Number.isSafeInteger(v)) throw new TypeError(`SeriesData: ${name} must be an integer`);
    }
    if (den < 1) throw new RangeError('SeriesData: den must be at least 1');
    if (!Array.isArray(coefficients)) {
      throw new TypeError('SeriesData: coefficients must be an array');
    }
    this.#center = readCenter(center, 'SeriesData');
    this.center = centerText(this.#center);
    const values = coefficients.map((c) => toSx(c, 'SeriesData', 'coefficient'));
    this.#values = values.slice(0, Math.max(0, nmax - nmin));
    this.coefficients = this.#values.map(printSx);
    this.nmin = nmin;
    this.nmax = nmax;
    this.den = den;
  }

  /** Build a series from exact terms below the order `order`. */
  static fromTerms(
    variable: string,
    center: SeriesCenter,
    terms: ReadonlyArray<{ power: string | number; coefficient: string | number }>,
    order: string | number
  ): SeriesData {
    const read = (v: string | number, name: string): BigRat => {
      const r = sxRational(toSx(v, 'SeriesData.fromTerms', name));
      if (r === null) throw new TypeError(`SeriesData.fromTerms: ${name} must be rational`);
      return r;
    };
    return seriesFromPuiseux(requireVariable(variable, 'SeriesData.fromTerms'), center, {
      terms: terms.map((t) => ({
        e: read(t.power, 'power'),
        c: toSx(t.coefficient, 'SeriesData.fromTerms', 'coefficient'),
      })),
      order: read(order, 'order'),
    });
  }

  /** The exact coefficient of the power `power` (an integer, or a text such as `'1/2'`). */
  coefficient(power: number | string): string {
    const p = sxRational(toSx(power, 'SeriesData.coefficient', 'power'));
    if (p === null) throw new TypeError('SeriesData.coefficient: power must be rational');
    if (compareRat(p, bigRat(BigInt(this.nmax), BigInt(this.den))) >= 0) {
      throw new RangeError('SeriesData.coefficient: the power is in the error term');
    }
    const k = bigRatSub(bigRatMul(p, intRat(this.den)), intRat(this.nmin));
    if (k.den !== 1n || k.num < 0n || k.num >= BigInt(this.#values.length)) return '0';
    return this.coefficients[Number(k.num)];
  }

  /** The sum of the known terms without the error term. */
  normal(): string {
    return printTerms(seriesToPuiseux(this).terms, this.variable, this.#center);
  }

  /** The sum of two series, or of a series and an expression that is expanded first. */
  add(other: SeriesData | string | number): SeriesData {
    return this.#combine(other, puiseuxAdd);
  }

  /** The product of two series, or of a series and an expression that is expanded first. */
  multiply(other: SeriesData | string | number): SeriesData {
    return this.#combine(other, puiseuxMultiply);
  }

  /** The series to a rational power (`-1` gives the reciprocal). */
  pow(power: number | string): SeriesData {
    const p = toSx(power, 'SeriesData.pow', 'power');
    if (sxRational(p) === null) throw new TypeError('SeriesData.pow: power must be rational');
    const s = seriesToPuiseux(this);
    const width = bigRat(BigInt(Math.max(1, this.nmax - this.nmin)), BigInt(this.den));
    return seriesFromPuiseux(this.variable, this.center, puiseuxPower(s, p, width));
  }

  #combine(
    other: SeriesData | string | number,
    rule: (a: Puiseux, b: Puiseux) => Puiseux
  ): SeriesData {
    const mine = seriesToPuiseux(this);
    let theirs: Puiseux;
    if (other instanceof SeriesData) {
      if (other.variable !== this.variable || other.center !== this.center) {
        throw new RangeError('SeriesData: both series need the same variable and center');
      }
      theirs = seriesToPuiseux(other);
    } else {
      const degree =
        Math.ceil(this.nmax / this.den) + Math.max(0, Math.ceil(-this.nmin / this.den));
      theirs = expansionOf(
        toSx(other, 'SeriesData', 'operand'),
        this.variable,
        this.#center,
        Math.max(1, degree)
      );
    }
    return seriesFromPuiseux(this.variable, this.center, rule(mine, theirs));
  }

  /** The series as text, with its error term. */
  toString(): string {
    const known = this.normal();
    const order = printPower(
      bigRat(BigInt(this.nmax), BigInt(this.den)),
      this.variable,
      this.#center
    );
    return known === '0' ? `O(${order})` : `${known} + O(${order})`;
  }

  /** The internal coefficient list (exact expressions). @internal */
  exactCoefficients(): readonly Sx[] {
    return this.#values;
  }
}

/** The powers of a series as an internal sum. */
function seriesToPuiseux(s: SeriesData): Puiseux {
  const den = BigInt(s.den);
  return {
    terms: s
      .exactCoefficients()
      .map((c, k) => ({ e: bigRat(BigInt(s.nmin + k), den), c }))
      .filter((x) => !sxIsZeroNum(x.c)),
    order: bigRat(BigInt(s.nmax), den),
  };
}

function seriesFromPuiseux(variable: string, center: SeriesCenter, p: Puiseux): SeriesData {
  if (p.order === null) throw new RangeError('SeriesData: the series has no error term');
  const den = p.terms.reduce((d, x) => lcm(d, x.e.den), p.order.den);
  if (den > 1000n) throw new RangeError('SeriesData: the powers have no small common denominator');
  const scaled = (r: BigRat): number => Number((r.num * den) / r.den);
  const nmax = scaled(p.order);
  const sorted = [...p.terms].sort((a, b) => compareRat(a.e, b.e));
  const nmin = sorted.length > 0 ? scaled(sorted[0].e) : nmax;
  const list: Array<string | number> = Array.from({ length: Math.max(0, nmax - nmin) }, () => 0);
  for (const { e, c } of sorted) if (scaled(e) < nmax) list[scaled(e) - nmin] = printSx(c);
  return new SeriesData(variable, center, list, nmin, nmax, Number(den));
}

function basePlaceText(c: Center, variable: string): string {
  if (c.kind === 'infinite') return variable;
  const base = printSx(baseOf(c, variable));
  if (sxIsZeroNum(c.at)) return base;
  // `x - x0` reads better than the canonical order of a sum.
  const minus = printSx(sxNeg(c.at));
  const inner = c.at.kind === 'add' ? `(${printSx(c.at)})` : printSx(c.at);
  return minus.startsWith('-') ? `(${variable} - ${inner})` : `(${variable} + ${minus})`;
}

function printPower(e: BigRat, variable: string, c: Center): string {
  return printTerm({ e, c: SX_ONE }, variable, c);
}

function printTerm(x: PuiseuxTerm, variable: string, c: Center): string {
  let coefficient = x.c;
  let e = x.e;
  if (c.kind === 'infinite') {
    // A power of the small step at infinity is a power of 1/x (or -1/x).
    if (c.sign < 0) coefficient = sxMul(coefficient, sxPow(SX_NEG_ONE, sxRat(e)));
    e = bigRatNeg(e);
  }
  const text = printSx(sxMul(coefficient, sxPow(PLACE_SYMBOL, sxRat(e))));
  const base = basePlaceText(c, variable);
  return text
    .replaceAll(`sqrt(${PLACE})`, base.startsWith('(') ? `sqrt${base}` : `sqrt(${base})`)
    .replaceAll(PLACE, base);
}

function printTerms(terms: readonly PuiseuxTerm[], variable: string, c: Center): string {
  let out = '';
  for (const x of terms) {
    const text = printTerm(x, variable, c);
    if (out === '') out = text;
    else out += text.startsWith('-') ? ` - ${text.slice(1)}` : ` + ${text}`;
  }
  return out === '' ? '0' : out;
}

/** Write `log(t)` back as a logarithm of the base in the variable, and simplify. */
function settle(c: Sx, variable: string, center: Center): Sx {
  const logarithm = sxCall('log', baseOf(center, variable));
  const value =
    center.kind === 'infinite' && center.sign > 0
      ? sxNeg(sxCall('log', sxSym(variable)))
      : logarithm;
  const back = sxReplaceKeys(c, new Map([[sxCall('log', STEP_SYMBOL).key, value]]));
  const expanded = sxExpand(back);
  const short = sxSimplify(back);
  return printSx(expanded).length <= printSx(short).length ? expanded : short;
}

function checkOrder(n: unknown, caller: string): number {
  if (typeof n !== 'number' || !Number.isSafeInteger(n) || n < -200 || n > 200) {
    throw new RangeError(`${caller}: the order must be an integer from -200 to 200`);
  }
  return n;
}

/** Read `[variable, center, order]`. */
function readSpec(
  spec: unknown,
  caller: string
): { variable: string; center: Center; order: number } {
  if (!Array.isArray(spec) || spec.length !== 3) {
    throw new TypeError(`${caller}: expected [variable, center, order]`);
  }
  return {
    variable: requireVariable(spec[0], caller),
    center: readCenter(spec[1], caller),
    order: checkOrder(spec[2], caller),
  };
}

/** The exact terms of `expr` up to the power `n`. @internal */
export function exactExpansion(
  expr: string | number,
  variable: string,
  center: SeriesCenter,
  n: number,
  caller: string,
  assumptions?: AssumptionInput
): { terms: PuiseuxTerm[]; center: Center; order: BigRat } {
  const at = readCenter(center, caller);
  const facts = applyAssumptions(toSx(expr, caller), assumptions);
  const found = expansionOf(facts.expression, variable, at, n);
  const cut = intRat(n);
  const terms = found.terms
    .filter((x) => compareRat(x.e, cut) <= 0)
    .map((x) => ({ e: x.e, c: settle(facts.restore(x.c), variable, at) }))
    .filter((x) => !sxIsZeroNum(x.c));
  const den = terms.reduce((d, x) => lcm(d, x.e.den), 1n);
  let order = bigRatAdd(cut, bigRat(1n, den));
  if (found.order !== null && compareRat(found.order, order) < 0) order = found.order;
  const next = found.terms.find((x) => compareRat(x.e, cut) > 0);
  if (next && compareRat(next.e, order) < 0) order = next.e;
  return { terms, center: at, order };
}

/** The exact expansion as text without an error term. @internal */
export function exactSeriesText(
  expr: string | number,
  variable: string,
  center: SeriesCenter,
  n: number,
  caller: string
): string {
  const found = exactExpansion(expr, variable, center, n, caller);
  return printTerms(found.terms, variable, found.center);
}

/**
 * The exact power series of an expression: Taylor, Laurent or Puiseux at a finite center, and
 * powers of `1/x` at an infinite center. Coefficients are exact numbers, constants or expressions
 * in the parameters. A logarithm of the base can be part of a coefficient (`x^x` at 0).
 *
 * @param expr - Expression string
 * @param specs - One `[variable, center, order]` or more; several expand in the last variable first
 * @param options - {@link SeriesOptions}
 * @returns A {@link SeriesData} object; for several variables, the coefficients are expanded in
 *   turn and hold the known terms of the inner series
 * @throws RangeError when the expression has an essential singularity at the center
 *
 * @example
 * Series('1/sin(x)', ['x', 0, 3]).toString()     // => '1/x + x/6 + 7*x^3/360 + O(x^4)'
 * Series('sqrt(x)*exp(x)', ['x', 0, 2]).normal() // => 'sqrt(x) + x^(3/2)'
 */
export function Series(
  expr: string | number,
  specs:
    | readonly [string, SeriesCenter, number]
    | ReadonlyArray<readonly [string, SeriesCenter, number]>,
  options: SeriesOptions = {}
): SeriesData {
  if (!Array.isArray(specs) || specs.length === 0) {
    throw new TypeError('Series: expected [variable, center, order]');
  }
  const list = (Array.isArray(specs[0]) ? specs : [specs]) as ReadonlyArray<
    readonly [string, SeriesCenter, number]
  >;
  const [first, ...rest] = list;
  const { variable, order } = readSpec(first, 'Series');
  const found = exactExpansion(expr, variable, first[1], order, 'Series', options.assumptions);
  const terms = found.terms.map(({ e, c }) => {
    let coefficient = c;
    for (const spec of rest) {
      const inner = readSpec(spec, 'Series');
      const text = exactSeriesText(
        printSx(coefficient),
        inner.variable,
        spec[1],
        inner.order,
        'Series'
      );
      coefficient = toSx(text, 'Series');
    }
    return { e, c: coefficient };
  });
  return seriesFromPuiseux(variable, centerText(found.center), { terms, order: found.order });
}

/**
 * The exact coefficient of one power in the series of an expression (Wolfram
 * `SeriesCoefficient`). The coefficient of a negative power comes from the Laurent series.
 *
 * @param expr - Expression string, or a {@link SeriesData} object
 * @param spec - `[variable, center, power]`, or the power alone for a series object
 * @param options - {@link SeriesOptions}
 * @returns The coefficient as exact text
 *
 * @example
 * SeriesCoefficient('exp(x)', ['x', 0, 3])   // => '1/6'
 * SeriesCoefficient('1/sin(x)', ['x', 0, -1]) // => '1'
 */
export function SeriesCoefficient(
  expr: string | number | SeriesData,
  spec: readonly [string, SeriesCenter, number | string] | number | string,
  options: SeriesOptions = {}
): string {
  if (expr instanceof SeriesData) {
    if (typeof spec !== 'number' && typeof spec !== 'string') {
      throw new TypeError('SeriesCoefficient: a series object needs one power');
    }
    return expr.coefficient(spec);
  }
  if (!Array.isArray(spec) || spec.length !== 3) {
    throw new TypeError('SeriesCoefficient: expected [variable, center, power]');
  }
  const [name, center, power] = spec as readonly [string, SeriesCenter, number | string];
  const variable = requireVariable(name, 'SeriesCoefficient');
  const p = sxRational(toSx(power, 'SeriesCoefficient', 'power'));
  if (p === null) throw new TypeError('SeriesCoefficient: power must be rational');
  const n = checkOrder(Math.ceil(Number(p.num) / Number(p.den)), 'SeriesCoefficient');
  const found = exactExpansion(expr, variable, center, n, 'SeriesCoefficient', options.assumptions);
  const term = found.terms.find((x) => compareRat(x.e, p) === 0);
  return printSx(term?.c ?? SX_ZERO);
}

/**
 * The known terms of a series as an ordinary expression, without the error term (Wolfram
 * `Normal` of a series; the name `Normal` is the normal distribution here).
 *
 * @example
 * SeriesNormal(Series('exp(x)', ['x', 0, 2])) // => '1 + x + x^2/2'
 */
export function SeriesNormal(series: SeriesData): string {
  if (!(series instanceof SeriesData)) {
    throw new TypeError('SeriesNormal: expected a SeriesData object');
  }
  return series.normal();
}

/**
 * The error term `O((x - x0)^n)` as a series without known terms (Wolfram `O[x, x0]^n`). Add it
 * to an expression with {@link SeriesData.add} to expand that expression to the same order.
 *
 * @param variable - Name of the variable
 * @param n - Power of the error term
 * @param center - Center of the expansion (default 0)
 *
 * @example
 * BigO('x', 3).add('exp(x)').toString() // => '1 + x + x^2/2 + O(x^3)'
 */
export function BigO(variable: string, n: number, center: SeriesCenter = 0): SeriesData {
  if (!Number.isSafeInteger(n)) throw new TypeError('BigO: n must be an integer');
  return new SeriesData(variable, center, [], n, n);
}

function requireSeries(s: unknown, caller: string): SeriesData {
  if (!(s instanceof SeriesData)) {
    throw new TypeError(`${caller}: expected a SeriesData object`);
  }
  if (s.exactCoefficients().some((c) => sxHas(c, s.variable))) {
    throw new RangeError(`${caller}: a coefficient holds a logarithm of the variable`);
  }
  return s;
}

/** Substitute the series `inner`, which tends to 0, for the base of the terms of `outer`. */
function substituteSeries(outer: Puiseux, inner: Puiseux, caller: string): Puiseux {
  if (inner.order === null) throw new RangeError(`${caller}: the series has no error term`);
  const lead = inner.terms[0]?.e ?? inner.order;
  if (lead.num <= 0n) {
    throw new RangeError(`${caller}: the inner series must tend to the center of the outer series`);
  }
  let order: BigRat | null = null;
  if (outer.order !== null) order = bigRatMul(outer.order, lead);
  let sum: Puiseux = { terms: [], order };
  const width = bigRatSub(inner.order, lead);
  for (const { e, c } of outer.terms) {
    const power =
      e.num === 0n
        ? puiseuxConstant(SX_ONE)
        : puiseuxPower(inner, sxRat(e), width.num > 0n ? width : ONE);
    sum = puiseuxAdd(sum, puiseuxMultiply(puiseuxConstant(c), power));
  }
  return sum;
}

/**
 * The composition `s1(s2(...(x)))` of power series (Wolfram `ComposeSeries`).
 *
 * @param series - Two series or more. The constant term of each one must be the center of the
 *   series before it.
 * @returns The composed series in the variable of the last series
 *
 * @example
 * ComposeSeries(Series('exp(x)', ['x', 0, 3]), Series('sin(x)', ['x', 0, 3])).toString()
 * // => '1 + x + x^2/2 + O(x^4)'
 */
export function ComposeSeries(...series: SeriesData[]): SeriesData {
  if (series.length < 2) throw new TypeError('ComposeSeries: expected two series or more');
  let result = requireSeries(series[series.length - 1], 'ComposeSeries');
  for (let i = series.length - 2; i >= 0; i--) {
    const outer = requireSeries(series[i], 'ComposeSeries');
    const center = readCenter(outer.center, 'ComposeSeries');
    let inner = seriesToPuiseux(result);
    if (center.kind === 'infinite') {
      const width = bigRat(BigInt(Math.max(1, result.nmax - result.nmin)), BigInt(result.den));
      inner = puiseuxPower(
        puiseuxMultiply(puiseuxConstant(sxNum(center.sign)), inner),
        SX_NEG_ONE,
        width
      );
    } else {
      inner = puiseuxAdd(inner, puiseuxConstant(sxNeg(center.at)));
    }
    result = seriesFromPuiseux(
      result.variable,
      result.center,
      substituteSeries(seriesToPuiseux(outer), inner, 'ComposeSeries')
    );
  }
  return result;
}

/**
 * The inverse of a power series: the series of `x` in powers of `y - y0`, where `y` is the value
 * of the given series and `y0` is its constant term (Wolfram `InverseSeries`). A series that
 * starts with the power `p` of the base gives powers of `(y - y0)^(1/p)`.
 *
 * @param series - A series with a finite value at its center
 * @param variable - Name of the variable of the result (default: the variable of the series)
 *
 * @example
 * InverseSeries(Series('sin(x)', ['x', 0, 5]), 'y').toString() // => 'y + y^3/6 + 3*y^5/40 + O(y^6)'
 */
export function InverseSeries(series: SeriesData, variable?: string): SeriesData {
  const s = requireSeries(series, 'InverseSeries');
  const name = requireVariable(variable ?? s.variable, 'InverseSeries');
  const center = readCenter(s.center, 'InverseSeries');
  if (center.kind === 'infinite') {
    throw new RangeError('InverseSeries: the center must be finite');
  }
  const full = seriesToPuiseux(s);
  if (full.order === null) throw new RangeError('InverseSeries: the series has no error term');
  const y0 = full.terms.find((x) => x.e.num === 0n)?.c ?? SX_ZERO;
  const terms = full.terms.filter((x) => x.e.num !== 0n);
  if (terms.length === 0) throw new RangeError('InverseSeries: the series is constant');
  const [{ e: v, c }] = terms;
  if (v.num <= 0n) throw new RangeError('InverseSeries: the series has a pole at its center');
  // y - y0 = c*t^v*(1 + r(t)); with w = ((y - y0)/c)^(1/v): t = w*(1 + r(t))^(-1/v).
  const relative: Puiseux = {
    terms: terms.map((x) => ({
      e: bigRatSub(x.e, v),
      c: sxSimplify(sxMul(x.c, sxPow(c, SX_NEG_ONE))),
    })),
    order: bigRatSub(full.order, v),
  };
  const width = relative.order as BigRat;
  const exponent = sxNeg(sxRat(bigRatDiv(ONE, v)));
  const factor = puiseuxPower(relative, exponent, width);
  let t: Puiseux = { terms: [{ e: ONE, c: SX_ONE }], order: null };
  const wanted = bigRatAdd(ONE, width);
  for (let round = 0; round < 400; round++) {
    const inner: Puiseux = { terms: t.terms, order: wanted };
    const next = puiseuxMultiply(
      { terms: [{ e: ONE, c: SX_ONE }], order: null },
      substituteSeries(factor, inner, 'InverseSeries')
    );
    const same =
      next.terms.length === t.terms.length &&
      next.terms.every(
        (x, i) => compareRat(x.e, t.terms[i].e) === 0 && sxIsZero(sxSub(x.c, t.terms[i].c))
      );
    t = next;
    if (same) break;
  }
  // Back from w to y - y0.
  const inverse = bigRatDiv(ONE, v);
  const scaled = t.terms.map((x) => {
    const e = bigRatMul(x.e, inverse);
    return { e, c: sxSimplify(sxMul(x.c, sxPow(c, sxNeg(sxRat(e))))) };
  });
  const order = bigRatMul(t.order ?? wanted, inverse);
  const shifted = puiseuxAdd({ terms: scaled, order }, puiseuxConstant(center.at));
  return seriesFromPuiseux(name, printSx(y0), shifted);
}
