/**
 * Closed forms as solutions of a linear recurrence with polynomial coefficients, and values from
 * `RSolve` (#1622).
 *
 * @packageDocumentation
 */

import {
  type DifferenceRootObject,
  DifferenceRoot,
} from '../../../../functions/src/special/wave-and-other/holonomic-roots.js';
import { RSolve } from '../equation-solving/rsolve.js';
import { NoClosedFormError } from '../symbolic-core/no-closed-form.js';
import { shortestForm } from '../integral-transforms/pieces.js';
import {
  guardTransform,
  requireTransformVariable,
} from '../integral-transforms/transform-input.js';

/** Names written as `name(` or `name[`, with optional space before the opener. */
export function calledNames(text: string): string[] {
  const names: string[] = [];
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    const identStart = (c >= 65 && c <= 90) || (c >= 97 && c <= 122) || c === 95;
    if (!identStart) continue;
    let j = i + 1;
    while (j < text.length) {
      const d = text.charCodeAt(j);
      if ((d >= 65 && d <= 90) || (d >= 97 && d <= 122) || (d >= 48 && d <= 57) || d === 95) j++;
      else break;
    }
    let k = j;
    while (k < text.length && /\s/.test(text[k]!)) k++;
    if (text[k] === '(' || text[k] === '[') names.push(text.slice(i, j));
    i = j - 1;
  }
  return names;
}
import {
  type Kx,
  SX_ONE as ONE,
  SX_ZERO as ZERO,
  freeSymbols,
  intValue,
  kxAdd as add,
  kxFn as fn,
  kxMul as mul,
  kxNeg as neg,
  kxNum as num,
  kxPowi as powi,
  kxSub as sub,
  kxSym as sym,
  withSymbols,
} from '../symbolic-kernel/nodes.js';
import { binomialBig } from '../symbolic-kernel/bigint-helpers.js';
import { mapChildren, realValue, kxSubstitute, kxPolynomial } from '../symbolic-kernel/ops.js';
import { poleNode, rationalForm } from '../symbolic-kernel/partial-fractions.js';
import { isZeroKx, quotientParts, kxSimplify } from '../symbolic-kernel/ratio.js';
import { parseKx, toText } from '../symbolic-kernel/text.js';
import { solveNodes } from '../symbolic-sums/gosper.js';
import { type SequenceTerm, readSequenceTerms } from '../symbolic-sums/sequence-terms.js';

/** The result of {@link DifferenceRootReduce}. */
export interface DifferenceRootReduction {
  /** `coeffs[j]` holds the coefficients of the polynomial at `y(n + j)`, lowest power first. */
  readonly coeffs: readonly (readonly number[])[];
  /** The values at `startIndex`, `startIndex + 1`, ... */
  readonly initial: readonly number[];
  /** The first index at which the recurrence determines all later values. */
  readonly startIndex: number;
  /** The recurrence as a text, in `y`. */
  readonly recurrence: string;
  /** The sequence as a `DifferenceRoot` object. */
  readonly root: DifferenceRootObject;
}

/** The highest order of a recurrence. */
const MAX_ORDER = 12;

/**
 * The factor next to a hypergeometric one: the powers of `harmonicNumber(n)`, `fibonacci(n)` and
 * `fibonacci(n + 1)`.
 */
type Companion = readonly [harmonic: number, fib0: number, fib1: number];

/** A sum of `coefficient * hypergeometric factor * companion`, by a key. */
type State = Map<string, { term: SequenceTerm; companion: Companion; c: Kx }>;

const gammaKey = (t: SequenceTerm): string =>
  t.gammas
    .map((g) => `${g.a.key},${g.b.key},${g.power}`)
    .sort()
    .join(';');

function put(s: State, term: SequenceTerm, companion: Companion, c: Kx): void {
  const key = `${term.r.key}#${gammaKey(term)}#${companion}`;
  const known = s.get(key);
  s.set(key, { term, companion, c: known === undefined ? c : kxSimplify(add(known.c, c)) });
}

/** The factor of a term under `n -> n + 1`: a rational function. */
function stepRatio(t: SequenceTerm, n: string): Kx {
  const N = sym(n);
  const factors: Kx[] = [t.r];
  for (const { a, b, power } of t.gammas) {
    const step = intValue(a);
    if (step === null)
      throw new NoClosedFormError('a gamma function has a step that is no integer');
    const z = add(mul(a, N), b);
    for (let j = 0; j < step; j++) factors.push(powi(add(z, num(j)), power));
    for (let j = 1; j <= -step; j++) factors.push(powi(sub(z, num(j)), -power));
  }
  return mul(...factors);
}

function readState(f: Kx, n: string): State {
  const s: State = new Map();
  for (const t of readSequenceTerms(f, n, true)) {
    if (t.lo !== null || t.hi !== null || t.point !== null) {
      throw new NoClosedFormError('no recurrence for a step or an impulse');
    }
    put(s, t, companionOf(t.rest, n), mul(t.c, t.R));
  }
  return s;
}

/** The powers of the harmonic and Fibonacci numbers in a product. */
function companionOf(rest: Kx, n: string): Companion {
  let [harmonic, fib0] = [0, 0];
  for (const factor of rest.kind === 'mul' ? rest.args : [rest]) {
    if (factor.key === '1') continue;
    const [base, power] = factor.kind === 'pow' ? [factor.base, intValue(factor.exp)] : [factor, 1];
    const plain = base.kind === 'fn' && base.args[0].key === n && power !== null && power > 0;
    if (plain && base.name === 'harmonicNumber') harmonic += power;
    else if (plain && base.name === 'fibonacci') fib0 += power;
    else throw new NoClosedFormError(`no recurrence rule for ${toText(rest)}`);
  }
  return [harmonic, fib0, 0];
}

function shiftState(s: State, n: string): State {
  const N = sym(n);
  const out: State = new Map();
  for (const { term, companion, c } of s.values()) {
    const next = kxSimplify(mul(kxSubstitute(c, n, add(N, ONE)), stepRatio(term, n)));
    // H(n + 1) = H(n) + 1/(n + 1), and the pair (F(n), F(n + 1)) becomes (F(n + 1), F(n) + F(n + 1)).
    const [h, f0, f1] = companion;
    const step = powi(add(N, ONE), -1);
    for (let i = 0; i <= h; i++) {
      for (let j = 0; j <= f1; j++) {
        const weight = num(binomialBig(h, i) * binomialBig(f1, j));
        put(out, term, [h - i, j, f0 + f1 - j], mul(weight, next, powi(step, i)));
      }
    }
  }
  return out;
}

/** The least common recurrence: `sum of p_j(n) f(n + j) = 0`, with polynomials `p_j`. */
function annihilator(f: Kx, n: string): Kx[] {
  const states = [readState(f, n)];
  if ([...states[0].values()].every((x) => isZeroKx(x.c))) return [ONE];
  for (let order = 1; order <= MAX_ORDER; order++) {
    states.push(shiftState(states[order - 1], n));
    const keys = [...new Set(states.flatMap((s) => [...s.keys()]))];
    const rows = keys.map((key) => [
      ...states.slice(0, order).map((s) => s.get(key)?.c ?? ZERO),
      neg(states[order].get(key)?.c ?? ZERO),
    ]);
    const p = solveNodes(rows, order);
    if (p !== null) return clearDenominators([...p, ONE], n);
  }
  throw new NoClosedFormError(`the order of the recurrence is above ${MAX_ORDER}`);
}

function clearDenominators(p: readonly Kx[], n: string): Kx[] {
  let common: Kx = ONE;
  for (const c of p)
    common = quotientParts(mul(common, quotientParts(shortestForm(mul(c, common))).d)).n;
  const cleared = p.map((c) => shortestForm(mul(c, common)));
  // Divide by the content, and by a common polynomial factor.
  const list = cleared.map((c) => kxPolynomial(c, n));
  if (list.includes(null)) throw new NoClosedFormError('the coefficients are not polynomials');
  return cleared;
}

function numericPolynomial(c: Kx, n: string): number[] {
  return (kxPolynomial(shortestForm(c), n) ?? []).map((x) => {
    const v = realValue(kxSimplify(x));
    if (v === null) throw new NoClosedFormError(`the coefficient ${toText(x)} is no real number`);
    return v;
  });
}

/** The first index from which a coefficient at the end of the recurrence has no zero. */
function firstRegular(p: Kx, n: string): number {
  const form = rationalForm(powi(p, -1), n);
  let start = 0;
  for (const pole of form?.poles ?? []) {
    const at = intValue(poleNode(pole));
    if (at !== null) start = Math.max(start, at + 1);
  }
  return start;
}

/**
 * Write a sequence as a `DifferenceRoot`: the linear recurrence of the lowest order that the rules
 * find, with polynomial coefficients, and its initial values.
 *
 * The rules cover sums and products of rational functions, powers `r^n`, factorials, gamma
 * functions, binomials, sines of `n`, and powers of `harmonicNumber(n)` and `fibonacci(n)`. The expression must
 * have no other symbol.
 *
 * @param expr - the expression in the index
 * @param n - the index
 * @returns the recurrence, the initial values and the `DifferenceRoot` object
 * @throws {NoClosedFormError} when no rule applies
 *
 * @example
 * DifferenceRootReduce('n!', 'n').recurrence // 'y(n)*(-n - 1) + y(n + 1) = 0'
 */
export function DifferenceRootReduce(expr: string, n: string): DifferenceRootReduction {
  const caller = 'DifferenceRootReduce';
  const index = requireTransformVariable(n, caller, 'the index');
  return withSymbols({ variables: [index], integers: [index] }, () => {
    const f = parseKx(expr, caller, [index]);
    return guardTransform(caller, expr, () => {
      const extra = [...freeSymbols(f)].filter(
        (s) => ![index, 'pi', 'i', 'eulerGamma'].includes(s)
      );
      if (extra.length > 0) throw new NoClosedFormError(`the symbol ${extra[0]} has no value`);
      const found = annihilator(f, index);
      // The zero sequence: y(n + 1) - y(n) = 0 from 0.
      const p = found.length === 1 ? [num(-1), ONE] : found;
      const coeffs = p.map((c) => numericPolynomial(c, index));
      const order = coeffs.length - 1;
      let startIndex = firstRegular(p[order], index);
      const initial: number[] = [];
      for (let at = startIndex; initial.length < order; at++) {
        const value = valueAt(f, index, at);
        if (value === null) {
          initial.length = 0;
          startIndex = at + 1;
        } else initial.push(value);
        if (at > 1000) throw new NoClosedFormError('the sequence has no finite initial values');
      }
      const terms = p.map((c, j) => mul(shortestForm(c), fn('y', add(sym(index), num(j)))));
      return {
        coeffs,
        initial,
        startIndex,
        recurrence: `${toText(add(...terms))} = 0`,
        root: DifferenceRoot({ coeffs, initial, startIndex }),
      };
    });
  });
}

function valueAt(f: Kx, n: string, at: number): number | null {
  try {
    const v = realValue(kxSimplify(kxSubstitute(f, n, num(at))));
    return v !== null && Number.isFinite(v) ? v : null;
  } catch (error) {
    if (error instanceof RangeError) return null;
    throw error;
  }
}

/**
 * The value of an expression in the solution of a linear recurrence, as the `RSolveValue` of the
 * Wolfram Language.
 *
 * @param equations - the recurrence, or a list with the recurrence and the initial conditions
 * @param value - an expression in the sequence, such as `'a(n)'`, `'a(10)'` or `'a(n + 1) - a(n)'`
 * @param n - the index, default `'n'`
 * @param initialConditions - initial values by their index, see `RSolve`
 * @returns the text of the value; free constants are `C1`, `C2`, ...
 * @throws {RangeError} when `value` does not contain the sequence of the equations
 *
 * @example
 * RSolveValue(['a(n+1) == 2*a(n)', 'a(0) == 3'], 'a(n)') // '3*2^n'
 * RSolveValue(['a(n+1) == 2*a(n)', 'a(0) == 3'], 'a(5)') // '96'
 */
export function RSolveValue(
  equations: string | readonly string[],
  value: string,
  n = 'n',
  initialConditions?: Readonly<Record<number, number>>
): string {
  const caller = 'RSolveValue';
  if (typeof value !== 'string') throw new TypeError(`${caller}: the value must be a string`);
  const index = requireTransformVariable(n, caller, 'the index');
  const list: readonly unknown[] = [equations].flat();
  if (!list.every((e) => typeof e === 'string')) {
    throw new TypeError(`${caller}: the equations must be strings`);
  }
  const text = list.join(' ');
  const calls = calledNames(value);
  // The sequence is the called name that the equations call at the index.
  const name = calls.find((c) => new RegExp(`\\b${c}\\s*[([][^)\\]]*\\b${index}\\b`).test(text));
  if (name === undefined) {
    throw new RangeError(`${caller}: '${value}' does not contain the sequence of the equations`);
  }
  const solution = RSolve(equations, name, index, initialConditions);
  const plain = value.replace(/\s+/g, '').replace(/\[/g, '(').replace(/\]/g, ')');
  if (plain === `${name}(${index})`) return solution.expression;
  return withSymbols({ variables: [index], integers: [index] }, () => {
    const closed = parseKx(solution.expression, caller, [index]);
    const put = (x: Kx): Kx => {
      if (x.kind === 'num' || x.kind === 'sym') return x;
      const y = mapChildren(x, put);
      return y.kind === 'fn' && y.name === name && y.args.length === 1
        ? kxSubstitute(closed, index, y.args[0])
        : y;
    };
    return toText(shortestForm(put(parseKx(plain, caller, [index]))));
  });
}
