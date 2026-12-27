/**
 * Numerical sums and products with convergence acceleration (#1622).
 *
 * @packageDocumentation
 */

import { NumericError } from '@danielsimonjr/mathts-core';
import { nsum } from '../../../../functions/src/numeric/quadrature/nsum.js';
import { evaluate } from '../../../../functions/src/support/evaluate.js';
import {
  requireOptions,
  requireTransformVariable,
} from '../integral-transforms/transform-input.js';
import { SX_ONE as ONE, containsSym, kxSub as sub } from '../symbolic-kernel/nodes.js';
import { kxSimplify } from '../symbolic-kernel/ratio.js';
import { parseKx, toText } from '../symbolic-kernel/text.js';

/** The ways to sum an infinite series. */
export type NSumMethod =
  'Automatic' | 'EulerMaclaurin' | 'Condensation' | 'AlternatingSigns' | 'WynnEpsilon' | 'LevinU';

/** Options of {@link NSum} and {@link NProduct}. */
export interface NSumOptions {
  /**
   * The rule for an infinite upper bound. `'Automatic'` (the default) selects one from the signs
   * and the ratios of the terms.
   */
  method?: NSumMethod;
  /** The largest accepted relative error estimate, default `1e-10`. */
  tolerance?: number;
  /** The largest number of terms, default 1000000. */
  maxTerms?: number;
}

/** The rules behind the methods. */
type Rule = Exclude<NSumMethod, 'Automatic'> | 'Paired';

type Term = (k: number) => number;
interface Estimate {
  readonly value: number;
  readonly error: number;
}

const METHODS: readonly NSumMethod[] = [
  'Automatic',
  'EulerMaclaurin',
  'Condensation',
  'AlternatingSigns',
  'WynnEpsilon',
  'LevinU',
];
const EPS = 2.220446049250313e-16;

/** Terms before the accelerated part, and the length of the accelerated part. */
const HEAD = 12;
const LEVIN_TERMS = 34;
const WYNN_TERMS = 160;

/** Compensated addition (Neumaier). */
class Accumulator {
  private sum = 0;
  private lost = 0;
  add(x: number): void {
    const t = this.sum + x;
    this.lost += Math.abs(this.sum) >= Math.abs(x) ? this.sum - t + x : x - t + this.sum;
    this.sum = t;
  }
  get value(): number {
    // The correction of an infinite sum is NaN.
    return Number.isFinite(this.sum) ? this.sum + this.lost : this.sum;
  }
}

const relative = (e: Estimate): number =>
  Number.isFinite(e.value) ? e.error / Math.max(Math.abs(e.value), 1e-300) : Infinity;

/** Alternating series by Chebyshev weights (Cohen, Rodriguez Villegas and Zagier). */
function alternatingSum(term: Term, from: number): Estimate {
  const run = (n: number): number => {
    let d = (3 + Math.sqrt(8)) ** n;
    d = (d + 1 / d) / 2;
    let b = -1;
    let c = -d;
    const s = new Accumulator();
    for (let k = 0; k < n; k++) {
      c = b - c;
      s.add(c * term(from + k) * (k % 2 === 0 ? 1 : -1));
      b = ((k + n) * (k - n) * b) / ((k + 0.5) * (k + 1));
    }
    return s.value / d;
  };
  const value = run(26);
  return { value, error: Math.abs(value - run(21)) + 4 * EPS * Math.abs(value) };
}

/**
 * A series of one sign as an alternating one (van Wijngaarden):
 * `sum of a(k) = sum of (-1)^(k-1) b(k)` with `b(k) = sum for j >= 0 of 2^j a(2^j k)`.
 */
function condensedSum(term: Term, from: number, decay: number): Estimate {
  const shrink = decay === Infinity ? 0.5 : 2 ** (1 - decay);
  const known = new Map<number, number>();
  let open = 0;
  const b = (k: number): number => {
    const seen = known.get(k);
    if (seen !== undefined) return seen;
    const s = new Accumulator();
    for (let j = 0; ; j++) {
      const x = 2 ** j * term(from - 1 + 2 ** j * k);
      s.add(x);
      const rest = Math.abs(x) / (1 - shrink);
      if (rest <= (EPS / 4) * Math.abs(s.value)) break;
      if (j >= 900) {
        open = Math.max(open, rest);
        break;
      }
    }
    known.set(k, s.value);
    return s.value;
  };
  const e = alternatingSum((k) => (k % 2 === 1 ? b(k) : -b(k)), 1);
  return { value: e.value, error: e.error + open };
}

/**
 * A series of one sign by Richardson extrapolation of the partial sums up to the indices 16, 32,
 * 64, ... For terms like `k^(-p)(c + d/k + ...)` the rest is a sum of the powers `p - 1`, `p`, ...
 * of the reciprocal index. It needs no term beyond the index 8192, so rounding errors in small
 * terms do not grow.
 */
function dyadicSum(term: Term, from: number, decay: number): Estimate {
  const p = Math.round(4 * decay) / 4;
  if (from < 1 || Math.abs(p - decay) > 1e-3) return { value: NaN, error: Infinity };
  const s = new Accumulator();
  let k = from;
  let last: number[] = [];
  let best: Estimate = { value: NaN, error: Infinity };
  for (let m = 4; m <= 13; m++) {
    for (; k <= 2 ** m; k++) s.add(term(k));
    const row = [s.value];
    for (let j = 0; j < last.length; j++) {
      const f = 2 ** (p - 1 + j);
      row.push((f * row[j] - last[j]) / (f - 1));
    }
    if (last.length > 1) {
      const value = row[row.length - 1];
      const error = Math.abs(value - last[last.length - 1]) + 16 * EPS * Math.abs(row[0]);
      if (error < best.error) best = { value, error };
    }
    last = row;
  }
  return best;
}

/**
 * Terms of one sign. The condensation multiplies the rounding error of a far term by a power of 2,
 * and its error estimate does not show that; the dyadic sums do.
 */
function oneSignSum(term: Term, from: number, decay: number): Estimate {
  const a = condensedSum(term, from, decay);
  const b = dyadicSum(term, from, decay);
  // A bad extrapolation, as for terms with a logarithm, says nothing about the condensation.
  if (!(relative(b) < 1e-9)) return a;
  const gap = Math.abs(a.value - b.value);
  return gap <= a.error + b.error && a.error <= b.error ? a : b;
}

/** An alternating series with a part of one sign: the pairs of terms have one sign. */
function pairedSum(term: Term, from: number): Estimate {
  // Above 2^51 the even and the odd indices round to the same number.
  const pair = (k: number): number =>
    k > 2 ** 51 ? 0 : term(from + 2 * k) + term(from + 2 * k + 1);
  const seen = observe(pair, 0);
  if (seen.signs !== 'constant' || !(seen.decay > 1)) return { value: NaN, error: Infinity };
  return oneSignSum((k) => pair(k - 1), 1, seen.decay);
}

/** Levin's u transformation, with the best column by the change between columns. */
function levinSum(term: Term, from: number): Estimate {
  const s = new Accumulator();
  const N: number[] = [];
  const D: number[] = [];
  let best: Estimate = { value: NaN, error: Infinity };
  const beta = Math.max(1, Math.abs(from));
  const seen: number[] = [];
  for (let n = 0; n < LEVIN_TERMS; n++) {
    const a = term(from + n);
    s.add(a);
    if (a === 0) return { value: s.value, error: EPS * Math.abs(s.value) };
    const w = (n + beta) * a;
    N.push(s.value / w);
    D.push(1 / w);
    for (let j = n - 1; j >= 0; j--) {
      const k = n - j - 1;
      const f =
        ((j + beta) / (j + beta + k + 1)) * ((j + beta + k) / (j + beta + k + 1)) ** (k - 1);
      N[j] = N[j + 1] - f * N[j];
      D[j] = D[j + 1] - f * D[j];
    }
    const value = N[0] / D[0];
    seen.push(value);
    if (n < 6) continue;
    const error = 2 * Math.max(...seen.slice(-5, -1).map((x) => Math.abs(x - value)));
    if (error < best.error) best = { value, error };
  }
  return best;
}

/** Wynn's epsilon algorithm for series with several periodic or geometric parts. */
function wynnSum(term: Term, from: number): Estimate {
  const s = new Accumulator();
  let last: number[] = [];
  let best: Estimate = { value: NaN, error: Infinity };
  const seen: number[] = [];
  for (let n = 0; n < WYNN_TERMS; n++) {
    s.add(term(from + n));
    const row = [s.value];
    for (let k = 1; k <= n; k++) {
      const gap = row[k - 1] - last[k - 1];
      if (gap === 0) break;
      row.push((k > 1 ? last[k - 2] : 0) + 1 / gap);
    }
    const even = row.length % 2 === 1 ? row.length - 1 : row.length - 2;
    const value = row[even];
    seen.push(value);
    if (n > 6) {
      const near = seen.slice(-4, -1);
      const error = Math.max(...near.map((x) => Math.abs(x - value)));
      if (error < best.error) best = { value, error };
    }
    last = row;
  }
  return best;
}

function eulerMaclaurin(term: Term, from: number, maxTerms: number): Estimate {
  const r = nsum(term, from, Infinity, { maxterms: maxTerms, rtol: 1e-13, atol: 1e-300 });
  return { value: r.sum, error: r.error };
}

/** What the signs and the ratios of the terms say about a series. */
interface Behaviour {
  readonly signs: 'constant' | 'alternating' | 'mixed' | 'zero';
  /** The limit of `|a(k+1)/a(k)|`. */
  readonly ratio: number;
  /** The power `p` of `k^(-p)` for a ratio of 1. */
  readonly decay: number;
}

function observe(term: Term, from: number): Behaviour {
  for (const distance of [100000, 1000, 200, 40]) {
    try {
      return observeAt(term, from, from + distance);
    } catch (error) {
      // Inf/Inf far out, as in k!/k^k: look nearer.
      if (!(error instanceof RangeError) || distance === 40) throw error;
    }
  }
  throw new RangeError('unreachable');
}

function observeAt(term: Term, from: number, start: number): Behaviour {
  const near = Array.from({ length: 24 }, (_, j) => term(start + j));
  if (near.every((x) => x === 0)) return { signs: 'zero', ratio: 0, decay: Infinity };
  const signs = near.map(Math.sign);
  const constant = signs.every((s) => s === signs[0]);
  const alternating = signs.every((s, j) => s !== 0 && s === (j % 2 === 0 ? signs[0] : -signs[0]));
  // Sizes far out: a mixed series uses the largest of a block.
  const size = (k: number): number =>
    constant || alternating
      ? Math.abs(term(k))
      : Math.max(...Array.from({ length: 24 }, (_, j) => Math.abs(term(k + j))));
  const [a, b] = [size(start), size(start + 64)];
  const ratio = b === 0 ? 0 : (b / a) ** (1 / 64);
  const far = ratio < 0.999 ? [0, 0] : [2 ** 17, 2 ** 18].map((k) => size(from + k));
  const decay =
    far[0] === 0 || far[1] === 0
      ? Infinity
      : Math.log(far[0] / far[1]) / Math.log((from + 2 ** 18) / (from + 2 ** 17));
  return {
    signs: constant ? 'constant' : alternating ? 'alternating' : 'mixed',
    ratio,
    decay,
  };
}

/** Add terms until they no longer change the sum; the ratio bounds the rest. */
function directSum(term: Term, from: number, ratio: number, maxTerms: number): Estimate {
  const s = new Accumulator();
  let quiet = 0;
  let last = 0;
  for (let j = 0; j < maxTerms; j++) {
    last = term(from + j);
    s.add(last);
    quiet = Math.abs(last) <= (EPS / 8) * (1 - ratio) * Math.abs(s.value) ? quiet + 1 : 0;
    if (quiet >= 30) return { value: s.value, error: 4 * EPS * Math.abs(s.value) };
  }
  return { value: s.value, error: Math.abs(last) / (1 - ratio) };
}

const diverges = (caller: string): NumericError =>
  new NumericError(`${caller}: the series does not converge`);

function infiniteSum(
  caller: string,
  term: Term,
  from: number,
  method: NSumMethod,
  { tolerance, maxTerms }: Required<NSumOptions>,
  absolute: boolean
): number {
  const s = new Accumulator();
  for (let j = 0; j < HEAD; j++) s.add(term(from + j));
  const start = from + HEAD;
  const seen = observe(term, from);
  const finish = (rest: Estimate): Estimate => {
    s.add(rest.value);
    return { value: s.value, error: rest.error };
  };
  if (seen.signs === 'zero' || (seen.ratio < 0.999 && method === 'Automatic')) {
    return finish(directSum(term, start, seen.ratio, maxTerms)).value;
  }
  // The terms must tend to 0, and terms of one sign must fall faster than 1/k.
  if (seen.ratio > 1.00001 && !(seen.decay > 1)) throw diverges(caller);
  const least = seen.signs === 'constant' ? 1 + 1e-6 : 1e-3;
  if (!(seen.decay > least)) throw diverges(caller);
  const rules: Record<Rule, () => Estimate> = {
    EulerMaclaurin: () => eulerMaclaurin(term, start, maxTerms),
    Condensation: () => oneSignSum(term, start, seen.decay),
    AlternatingSigns: () => alternatingSum(term, start),
    WynnEpsilon: () => wynnSum(term, start),
    LevinU: () => levinSum(term, start),
    Paired: () => pairedSum(term, start),
  };
  const plan: Rule[] =
    method !== 'Automatic'
      ? [method]
      : seen.signs === 'alternating'
        ? ['AlternatingSigns', 'LevinU', 'Paired']
        : seen.signs === 'constant'
          ? ['Condensation', 'LevinU']
          : ['WynnEpsilon'];
  const size = (e: Estimate): number =>
    absolute ? (Number.isFinite(e.value) ? e.error : Infinity) : relative(e);
  let best: Estimate = { value: NaN, error: Infinity };
  for (const rule of plan) {
    const e = rules[rule]();
    if (size(e) < size(best)) best = e;
    if (size(best) <= Math.min(tolerance, 1e-12)) break;
  }
  if (seen.decay === Infinity || seen.ratio < 0.999) {
    const e = directSum(term, start, Math.min(seen.ratio, 0.999), maxTerms);
    if (size(e) < size(best)) best = e;
  }
  const total = finish(best);
  if (!Number.isFinite(total.value) || size(total) > tolerance) {
    throw new NumericError(
      `${caller}: the series did not reach the tolerance ${tolerance} (value ${total.value}, error estimate ${total.error})`
    );
  }
  return total.value;
}

interface Problem {
  readonly term: Term;
  readonly a: number;
  readonly b: number;
  readonly options: Required<NSumOptions>;
}

function readProblem(
  caller: string,
  args: readonly unknown[],
  compile: (expr: string, k: string) => Term
): Problem {
  let term: Term;
  let rest: readonly unknown[];
  if (typeof args[0] === 'function') {
    const f = args[0] as (k: number) => unknown;
    term = checked(caller, f);
    rest = args.slice(1);
  } else if (typeof args[0] === 'string') {
    const k = requireTransformVariable(args[1], caller, 'the index');
    term = checked(caller, compile(args[0], k));
    rest = args.slice(2);
  } else {
    throw new TypeError(`${caller}: the term must be a function or a string`);
  }
  const [a, b, options] = rest;
  if (typeof a !== 'number' || typeof b !== 'number') {
    throw new TypeError(`${caller}: the bounds must be numbers`);
  }
  if (!Number.isInteger(a) || !(b === Infinity || Number.isInteger(b))) {
    throw new RangeError(`${caller}: the bounds must be integers, and the last can be Infinity`);
  }
  requireOptions(options, ['method', 'tolerance', 'maxTerms'], caller);
  const given = (options ?? {}) as NSumOptions;
  const { method = 'Automatic', tolerance = 1e-10, maxTerms = 1000000 } = given;
  if (!METHODS.includes(method)) throw new RangeError(`${caller}: unknown method '${method}'`);
  if (typeof tolerance !== 'number' || !(tolerance > 0)) {
    throw new RangeError(`${caller}: tolerance must be a positive number`);
  }
  if (!Number.isInteger(maxTerms) || maxTerms < 100) {
    throw new RangeError(`${caller}: maxTerms must be an integer of at least 100`);
  }
  return { term, a, b, options: { method, tolerance, maxTerms } };
}

function checked(caller: string, f: (k: number) => unknown): Term {
  return (k) => {
    const v = f(k);
    if (typeof v !== 'number') throw new TypeError(`${caller}: the term at ${k} is not a number`);
    if (Number.isNaN(v)) throw new RangeError(`${caller}: the term at ${k} is NaN`);
    return v;
  };
}

const evaluated =
  (expr: string, k: string): Term =>
  (at) =>
    evaluate(expr, { [k]: at }) as number;

/**
 * The numerical value of `sum for k = a to b of f(k)`.
 *
 * A finite sum is added with compensation. An infinite sum is accelerated: weights of
 * Cohen, Rodriguez Villegas and Zagier for an alternating series, the condensation of van
 * Wijngaarden to such a series for terms of one sign, Wynn's epsilon algorithm for other signs,
 * and Levin's u transformation or the Euler-Maclaurin formula as alternatives. The last one reads
 * the term between the integers; the others need the integers only.
 *
 * @param expr - the summand as a text, or a function of the index
 * @param k - the index, for a text
 * @param a - the first index, an integer
 * @param b - the last index, an integer or `Infinity`
 * @param options - see {@link NSumOptions}
 * @returns the sum
 * @throws {NumericError} when the series diverges or the tolerance is not reached
 *
 * @example
 * NSum('1/k^2', 'k', 1, Infinity) // 1.6449340668482264
 * NSum((k) => (-1) ** k / (k + 1), 0, Infinity) // 0.6931471805599453
 */
export function NSum(expr: string, k: string, a: number, b: number, options?: NSumOptions): number;
export function NSum(
  term: (k: number) => number,
  a: number,
  b: number,
  options?: NSumOptions
): number;
export function NSum(
  expr: string | Term,
  k: string | number,
  a: number,
  b?: number | NSumOptions,
  options?: NSumOptions
): number {
  const {
    term,
    a: first,
    b: last,
    options: rules,
  } = readProblem('NSum', [expr, k, a, b, options], evaluated);
  if (last < first) return 0;
  if (last !== Infinity) {
    if (last - first >= rules.maxTerms) {
      const r = nsum(term, first, last, { maxterms: rules.maxTerms });
      if (r.converged) return r.sum;
      throw new NumericError(`NSum: the sum did not reach its tolerance (value ${r.sum})`);
    }
    const s = new Accumulator();
    for (let at = first; at <= last; at++) s.add(term(at));
    return s.value;
  }
  return infiniteSum('NSum', term, first, rules.method, rules, false);
}

/** `log(f(k))`. The text form writes `f - 1` first, so that a factor near 1 keeps its digits. */
function logFactor(expr: string, k: string): Term {
  let f: Term;
  try {
    const x = parseKx(expr, 'NProduct', [k]);
    const gap = kxSimplify(sub(x, ONE));
    if (!containsSym(gap, k)) f = evaluated(expr, k);
    else {
      const small = evaluated(toText(gap), k);
      return (at) => Math.log1p(small(at));
    }
  } catch {
    f = evaluated(expr, k);
  }
  return (at) => Math.log(f(at));
}

/**
 * The numerical value of `product for k = a to b of f(k)`.
 *
 * An infinite product is the exponential of an accelerated sum of logarithms, see {@link NSum}.
 * The first factors can have any sign; from the thirteenth on they must be positive.
 *
 * @param expr - the factor as a text, or a function of the index
 * @param k - the index, for a text
 * @param a - the first index, an integer
 * @param b - the last index, an integer or `Infinity`
 * @param options - see {@link NSumOptions}
 * @returns the product
 * @throws {NumericError} when the product does not converge or the tolerance is not reached
 *
 * @example
 * NProduct('1 + 1/k^2', 'k', 1, Infinity) // 3.676077910374978 = sinh(pi)/pi
 */
export function NProduct(
  expr: string,
  k: string,
  a: number,
  b: number,
  options?: NSumOptions
): number;
export function NProduct(
  factor: (k: number) => number,
  a: number,
  b: number,
  options?: NSumOptions
): number;
export function NProduct(
  expr: string | Term,
  k: string | number,
  a: number,
  b?: number | NSumOptions,
  options?: NSumOptions
): number {
  const {
    term,
    a: first,
    b: end,
    options: rules,
  } = readProblem('NProduct', [expr, k, a, b, options], evaluated);
  let head = 1;
  const last = end === Infinity ? first + HEAD - 1 : end;
  if (end !== Infinity && end - first >= rules.maxTerms) {
    throw new RangeError(`NProduct: more than ${rules.maxTerms} factors`);
  }
  for (let at = first; at <= last; at++) head *= term(at);
  if (end !== Infinity || head === 0) return head;
  const log: Term =
    typeof expr === 'string'
      ? logFactor(expr, requireTransformVariable(k, 'NProduct', 'the index'))
      : (at) => Math.log(term(at));
  const tail = checked('NProduct', log);
  return head * Math.exp(productTail(tail, last + 1, rules.method, rules));
}

/** The sum of the logarithms, with an absolute error below the tolerance. */
function productTail(
  log: Term,
  from: number,
  method: NSumMethod,
  options: Required<NSumOptions>
): number {
  const probe = observe(log, from);
  if (probe.signs === 'zero') {
    const s = new Accumulator();
    for (let j = 0; j < 40; j++) s.add(log(from + j));
    return s.value;
  }
  return infiniteSum('NProduct', log, from, method, options, true);
}
