/**
 * Coefficients and partial sums of cosine, sine and full Fourier series (#1622).
 *
 * @packageDocumentation
 */

import {
  type Kx,
  SX_HALF as HALF,
  SX_I as I,
  SX_ONE as ONE,
  SX_PI as PI,
  SX_TWO as TWO,
  SX_ZERO as ZERO,
  kxAdd as add,
  kxDiv as div,
  kxFn as fn,
  kxMul as mul,
  kxNeg as neg,
  kxNum as num,
  kxPowi as powi,
  kxSub as sub,
  kxSym as sym,
  withSymbols,
} from '../symbolic-kernel/nodes.js';
import { decideSign } from '../symbolic-kernel/partial-fractions.js';
import { parseKx, toText } from '../symbolic-kernel/text.js';
import { fourierCore } from './fourier-engine.js';
import { shortestForm } from './pieces.js';
import {
  guardTransform,
  requireDistinct,
  requireOptions,
  requireTransformVariable,
  transformText,
} from './transform-input.js';

/** Options of the Fourier series functions. */
export interface FourierSeriesOptions {
  /** The period of the series, as a positive number or an expression. Default `2*pi`. */
  readonly period?: string | number;
}

/** The most terms that a series function builds. */
const MAX_TERMS = 1000;

function readPeriod(options: FourierSeriesOptions | undefined, caller: string): Kx {
  requireOptions(options, ['period'], caller);
  const given = options?.period;
  if (given === undefined) return mul(TWO, PI);
  if (typeof given !== 'string' && typeof given !== 'number') {
    throw new TypeError(`${caller}: period must be a number or an expression`);
  }
  if (typeof given === 'number' && !Number.isFinite(given)) {
    throw new RangeError(`${caller}: period must be finite, got ${given}`);
  }
  const period = parseKx(String(given), caller);
  if (decideSign(period) !== 1) throw new RangeError(`${caller}: period must be positive`);
  return period;
}

/** `integral from lo to hi of f(t) * trig(k*t) dt`. */
function windowTrig(f: Kx, t: string, lo: Kx, hi: Kx, k: Kx, kind: 'cos' | 'sin'): Kx {
  const T = sym(t);
  const inside = mul(f, fn('heaviside', sub(T, lo)), fn('heaviside', sub(hi, T)));
  const plus = fourierCore(inside, t, k);
  if (k.key === '0') return kind === 'cos' ? shortestForm(plus) : ZERO;
  const minus = fourierCore(inside, t, neg(k));
  return shortestForm(
    kind === 'cos' ? mul(HALF, add(plus, minus)) : mul(num(-1, 2), I, sub(plus, minus))
  );
}

type Index = { readonly node: Kx; readonly zero: boolean; readonly name: string | null };

function readIndex(n: unknown, caller: string, least: number): Index {
  if (typeof n === 'number') {
    if (!Number.isInteger(n) || n < least) {
      throw new RangeError(`${caller}: n must be an integer >= ${least}, got ${n}`);
    }
    return { node: num(n), zero: n === 0, name: null };
  }
  const name = requireTransformVariable(n, caller, 'n');
  return { node: sym(name), zero: false, name };
}

/** The coefficient of a cosine or sine series on half a period. */
function halfCoefficient(f: Kx, t: string, n: Index, period: Kx, kind: 'cos' | 'sin'): Kx {
  const half = mul(HALF, period);
  const k = div(mul(TWO, PI, n.node), period);
  const scale = div(n.zero ? ONE : TWO, half);
  return shortestForm(mul(scale, windowTrig(f, t, ZERO, half, k, kind)));
}

function coefficient(
  caller: string,
  expr: string,
  t: string,
  n: string | number,
  options: FourierSeriesOptions | undefined,
  kind: 'cos' | 'sin'
): string {
  const variable = requireTransformVariable(t, caller, 'the variable');
  const index = readIndex(n, caller, kind === 'cos' ? 0 : 1);
  if (index.name !== null) requireDistinct([variable, index.name], caller);
  const integers = index.name === null ? [] : [index.name];
  return transformText(caller, expr, { variables: [variable], integers }, (f) =>
    halfCoefficient(f, variable, index, readPeriod(options, caller), kind)
  );
}

function checkOrder(n: unknown, caller: string): number {
  if (typeof n !== 'number') throw new TypeError(`${caller}: n must be a number`);
  if (!Number.isInteger(n) || n < 0 || n > MAX_TERMS) {
    throw new RangeError(`${caller}: n must be an integer from 0 to ${MAX_TERMS}, got ${n}`);
  }
  return n;
}

/** Print a series term by term, lowest frequency first. */
function seriesText(terms: readonly Kx[]): string {
  let text = '';
  for (const term of terms) {
    if (term.key === '0') continue;
    const part = toText(term);
    if (text === '') text = part;
    else text += part.startsWith('-') ? ` - ${part.slice(1)}` : ` + ${part}`;
  }
  return text === '' ? '0' : text;
}

function series(
  caller: string,
  expr: string,
  t: string,
  n: number,
  options: FourierSeriesOptions | undefined,
  terms: (f: Kx, variable: string, order: number, period: Kx) => Kx[]
): string {
  const variable = requireTransformVariable(t, caller, 'the variable');
  const order = checkOrder(n, caller);
  if (typeof expr !== 'string') throw new TypeError(`${caller}: the expression must be a string`);
  return withSymbols({ variables: [variable], integers: [] }, () => {
    const f = parseKx(expr, caller, [variable]);
    const period = readPeriod(options, caller);
    return guardTransform(caller, expr, () => seriesText(terms(f, variable, order, period)));
  });
}

/** The factor `trig(2*pi*k*t/period)`. */
function wave(kind: 'cos' | 'sin', k: number, t: string, period: Kx): Kx {
  return fn(kind, mul(div(mul(num(2 * k), PI), period), sym(t)));
}

/**
 * The coefficient of `cos(n*t)` in the cosine series of an expression on `[0, pi]`:
 * `(2/pi) * integral of f(t)*cos(n*t) dt`, and half of it for `n = 0`.
 *
 * With a name as `n`, the result holds for the integers `n >= 1` at which it is finite. Give a
 * number to get the coefficient at a resonance, such as `n = 1` for `cos(t)`.
 *
 * @param expr - the expression in `t`
 * @param t - the variable
 * @param n - the index: a non-negative integer or a name
 * @param options - `period` of the even extension, default `2*pi`
 * @returns the text of the coefficient
 * @throws {NoClosedFormError} when no rule applies
 */
export function FourierCosCoefficient(
  expr: string,
  t: string,
  n: string | number,
  options?: FourierSeriesOptions
): string {
  return coefficient('FourierCosCoefficient', expr, t, n, options, 'cos');
}

/**
 * The coefficient of `sin(n*t)` in the sine series of an expression on `[0, pi]`:
 * `(2/pi) * integral of f(t)*sin(n*t) dt`.
 *
 * With a name as `n`, the result holds for the integers `n >= 1` at which it is finite.
 *
 * @param expr - the expression in `t`
 * @param t - the variable
 * @param n - the index: a positive integer or a name
 * @param options - `period` of the odd extension, default `2*pi`
 * @returns the text of the coefficient
 * @throws {NoClosedFormError} when no rule applies
 */
export function FourierSinCoefficient(
  expr: string,
  t: string,
  n: string | number,
  options?: FourierSeriesOptions
): string {
  return coefficient('FourierSinCoefficient', expr, t, n, options, 'sin');
}

/**
 * The cosine series of order `n` of an expression on `[0, pi]`.
 *
 * @param expr - the expression in `t`
 * @param t - the variable
 * @param n - the highest frequency
 * @param options - `period` of the even extension, default `2*pi`
 * @returns the text of the partial sum, lowest frequency first
 * @throws {NoClosedFormError} when no rule applies
 */
export function FourierCosSeries(
  expr: string,
  t: string,
  n: number,
  options?: FourierSeriesOptions
): string {
  return series('FourierCosSeries', expr, t, n, options, (f, v, order, period) =>
    Array.from({ length: order + 1 }, (_, k) => {
      const index: Index = { node: num(k), zero: k === 0, name: null };
      return mul(halfCoefficient(f, v, index, period, 'cos'), wave('cos', k, v, period));
    })
  );
}

/**
 * The sine series of order `n` of an expression on `[0, pi]`.
 *
 * @param expr - the expression in `t`
 * @param t - the variable
 * @param n - the highest frequency
 * @param options - `period` of the odd extension, default `2*pi`
 * @returns the text of the partial sum, lowest frequency first
 * @throws {NoClosedFormError} when no rule applies
 */
export function FourierSinSeries(
  expr: string,
  t: string,
  n: number,
  options?: FourierSeriesOptions
): string {
  return series('FourierSinSeries', expr, t, n, options, (f, v, order, period) =>
    Array.from({ length: order }, (_, j) => {
      const index: Index = { node: num(j + 1), zero: false, name: null };
      return mul(halfCoefficient(f, v, index, period, 'sin'), wave('sin', j + 1, v, period));
    })
  );
}

/**
 * The Fourier series of order `n` of an expression on `[-pi, pi]`, with exact coefficients.
 * (`fourierSeries` gives numeric coefficients by quadrature.)
 *
 * @param expr - the expression in `t`
 * @param t - the variable
 * @param n - the highest frequency
 * @param options - `period`, default `2*pi`
 * @returns the text of the partial sum, lowest frequency first
 * @throws {NoClosedFormError} when no rule applies
 */
export function FourierTrigSeries(
  expr: string,
  t: string,
  n: number,
  options?: FourierSeriesOptions
): string {
  return series('FourierTrigSeries', expr, t, n, options, (f, v, order, period) => {
    const half = mul(HALF, period);
    const part = (k: number, kind: 'cos' | 'sin'): Kx => {
      const w = div(mul(num(2 * k), PI), period);
      const scale = mul(k === 0 ? ONE : TWO, powi(period, -1));
      return mul(
        shortestForm(mul(scale, windowTrig(f, v, neg(half), half, w, kind))),
        wave(kind, k, v, period)
      );
    };
    const out: Kx[] = [part(0, 'cos')];
    for (let k = 1; k <= order; k++) out.push(part(k, 'cos'), part(k, 'sin'));
    return out;
  });
}
