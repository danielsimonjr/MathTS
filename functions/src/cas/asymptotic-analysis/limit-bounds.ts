/**
 * Limit superior and inferior, and the asymptotic relations between functions (#1619).
 *
 * @packageDocumentation
 */
import { multipleAngle } from '../antiderivative-rules/antiderivative-search.js';
import {
  exCompile,
  exEqual,
  exExpand,
  exIsZero,
  exPolyCoeffs,
  exReplace,
  exSimplify,
  exSubst,
  exTransform,
  exValue,
  ratToNumber,
} from '../calculus-kernel/ex-calculus.js';
import {
  EX_INFINITY,
  EX_NEG_INFINITY,
  LimitUnknownError,
  UnboundedOscillation,
  exContinuousValue,
  exInfinitySign,
  exLimitForm,
} from '../calculus-kernel/ex-limits.js';
import { exParse, exText } from '../calculus-kernel/ex-text.js';
import {
  EX_ONE,
  EX_PI,
  EX_TWO,
  EX_ZERO,
  exAdd,
  exDiv,
  exFn,
  exHas,
  exInt,
  exMul,
  exNeg,
  exPow,
  exRat,
  exSqrt,
  exSub,
  exSym,
  exSymbols,
  exTerms,
  exWalk,
  type Ex,
} from '../calculus-kernel/ex.js';
import type { SymInput } from '../symbolic-toolbox/expr-string.js';
import { variableName } from '../vector-fields/field-input.js';

/** The side from which a variable goes to a finite point. */
export type LimitDirection = 'Reals' | 'FromAbove' | 'FromBelow';

/** Options of the limit functions. */
export interface LimitBoundOptions {
  /** The side of a finite point: both sides (`'Reals'`, default), above or below. */
  direction?: LimitDirection;
}

/** The range of the limit points of a function on one side: `[min, max]`. */
interface LimitRange {
  readonly low: Ex;
  readonly high: Ex;
}

/** The sides of `to` that `direction` selects. */
export function sidesOf(to: Ex, direction: LimitDirection | undefined, caller: string): (1 | -1)[] {
  if (exInfinitySign(to) !== 0) return [1];
  switch (direction ?? 'Reals') {
    case 'Reals':
      return [1, -1];
    case 'FromAbove':
      return [1];
    case 'FromBelow':
      return [-1];
    default:
      throw new RangeError(
        `${caller}: direction must be 'Reals', 'FromAbove' or 'FromBelow', got '${String(direction)}'`
      );
  }
}

/** The limit points of `f` at one side of `to`. */
function limitRange(f: Ex, x: string, to: Ex, side: 1 | -1): LimitRange {
  const direct = exContinuousValue(f, x, to);
  if (direct !== null) return { low: direct, high: direct };
  let form;
  try {
    form = exLimitForm(f, x, to, side);
  } catch (err) {
    if (err instanceof UnboundedOscillation) return { low: EX_NEG_INFINITY, high: EX_INFINITY };
    throw err;
  }
  const { value, angles } = form;
  if (angles.length === 0) return { low: value, high: value };
  return angleRange(value, angles);
}

/** The minimum and the maximum of `value` over the free angles. */
function angleRange(value: Ex, angles: readonly string[]): LimitRange {
  const constant: Ex[] = [];
  let groups: { terms: Ex[]; on: Set<string> }[] = [];
  for (const t of exTerms(exExpand(value))) {
    const on = angles.filter((a) => exHas(t, a));
    if (on.length === 0) {
      constant.push(t);
      continue;
    }
    const joined = groups.filter((g) => on.some((a) => g.on.has(a)));
    groups = groups.filter((g) => !joined.includes(g));
    groups.push({
      terms: [...joined.flatMap((g) => g.terms), t],
      on: new Set([...on, ...joined.flatMap((g) => [...g.on])]),
    });
  }
  // Angles of incommensurable phases are independent: the ranges of the groups add.
  const low = [...constant];
  const high = [...constant];
  for (const g of groups) {
    const e = exAdd(...g.terms);
    const names = [...g.on];
    high.push(maximum(e, names));
    low.push(exNeg(maximum(exNeg(e), names)));
  }
  return { low: exSimplify(exAdd(...low)), high: exSimplify(exAdd(...high)) };
}

/** The largest value of `e` over all angles `names`. */
function maximum(e: Ex, names: readonly string[]): Ex {
  if (names.length === 1) {
    const exact = singleAngleMaximum(e, names[0]);
    if (exact !== null) return exact;
  }
  if (exSymbols(e).some((s) => !names.includes(s))) {
    throw new LimitUnknownError('the range over an angle depends on a parameter');
  }
  const { value, at } = numericMaximum(e, names);
  // An exact value at a multiple of pi/24, when the maximum is there.
  const point = Object.fromEntries(
    names.map((n, i) => [n, exMul(exRat(Math.round((at[i] * 24) / Math.PI), 24), EX_PI)])
  );
  const exact = exSubst(e, point);
  const v = exValue(exact);
  if (v !== null && Math.abs(v - value) <= 1e-12 * Math.max(1, Math.abs(value))) {
    return exSimplify(exact);
  }
  return exParse(value, 'MaxLimit');
}

/** `B sin(t) + C cos(t)` has the maximum `sqrt(B² + C²)`; a quadratic in `sin(t)` its vertex. */
function singleAngleMaximum(e: Ex, t: string): Ex | null {
  const plain = exTransform(e, (n) => {
    if (n.k !== 'fn' || (n.name !== 'sin' && n.name !== 'cos')) return n;
    const times = exDiv(n.args[0], exSym(t));
    const k = exInt(times);
    return k !== null && k > 1 && k <= 6 ? multipleAngle(n.name, k, exSym(t)) : n;
  });
  return waveMaximum(plain, t) ?? waveMaximum(e, t);
}

function waveMaximum(e: Ex, t: string): Ex | null {
  let angle: Ex | null = null;
  let one = true;
  exWalk(e, (n) => {
    if (n.k !== 'fn' || !exHas(n, t)) return;
    if (n.name !== 'sin' && n.name !== 'cos') one = false;
    else if (angle !== null && angle.key !== n.args[0].key) one = false;
    else angle = n.args[0];
  });
  if (angle === null || !one) return null;
  const [S, C] = [exSym('~S'), exSym('~C')];
  const g = exReplace(
    e,
    new Map([
      [exFn('sin', angle).key, S],
      [exFn('cos', angle).key, C],
    ])
  );
  if (exHas(g, t)) return null;
  const c = exPolyCoeffs(g, '~C', 2);
  if (c === null) return null;
  const linear = c.length <= 2 && !exHas(c[1] ?? EX_ZERO, '~S');
  const s = exPolyCoeffs(c[0], '~S', 2);
  if (linear && s !== null && s.length <= 2) {
    return exAdd(
      s[0],
      exSqrt(exAdd(exPow(s[1] ?? EX_ZERO, EX_TWO), exPow(c[1] ?? EX_ZERO, EX_TWO)))
    );
  }
  // Only even powers of cos: a polynomial in sin.
  if (c.length === 3 && !exIsZero(c[1])) return null;
  const inSin = exPolyCoeffs(
    exExpand(exAdd(c[0], exMul(c[2] ?? EX_ZERO, exSub(EX_ONE, exPow(S, EX_TWO))))),
    '~S',
    2
  );
  if (inSin === null || (c.length === 2 && !exIsZero(c[1])) || inSin.length !== 3) return null;
  const [p, q, r] = inSin;
  const at = (v: Ex): Ex => exAdd(p, exMul(q, v), exMul(r, exPow(v, EX_TWO)));
  const candidates = [at(EX_ONE), at(exRat(-1))];
  const vertex = exNeg(exDiv(q, exMul(EX_TWO, r)));
  const w = exValue(vertex);
  if (w === null) return null;
  if (Math.abs(w) < 1) candidates.push(at(vertex));
  const values = candidates.map(exValue);
  if (values.some((v) => v === null)) return null;
  const best = values.reduce<number>((k, v, i) => ((v ?? 0) > (values[k] ?? 0) ? i : k), 0);
  return exSimplify(candidates[best]);
}

/** The global maximum over the torus of angles: a grid, then golden-section steps by coordinate. */
function numericMaximum(e: Ex, names: readonly string[]): { value: number; at: number[] } {
  const f = exCompile(e, names);
  // sin(t/3) has the period 6*pi.
  let period = 1;
  exWalk(e, (n) => {
    if (n.k === 'mul' && n.args[0].k === 'num') period = Math.max(period, Number(n.args[0].d));
  });
  const span = 2 * Math.PI * period;
  const per = names.length === 1 ? 4096 : names.length === 2 ? 160 : 40;
  const total = per ** names.length;
  let best = -Infinity;
  let at = names.map(() => 0);
  for (let i = 0; i < total; i++) {
    let k = i;
    const p = names.map(() => {
      const v = (k % per) * (span / per);
      k = Math.floor(k / per);
      return v;
    });
    const v = f(p);
    if (v > best) {
      best = v;
      at = p;
    }
  }
  let width = span / per;
  for (let round = 0; round < 60 && width > 1e-10; round++) {
    for (let j = 0; j < names.length; j++) {
      for (const step of [-width, width]) {
        const p = [...at];
        p[j] += step;
        const v = f(p);
        if (v > best) {
          best = v;
          at = p;
        }
      }
    }
    width *= 0.6;
  }
  return { value: best, at };
}

/** The text of a limit point; a value from the numeric search prints as a decimal. */
function limitText(e: Ex): string {
  return e.k === 'num' && e.d > 1000000000n ? String(ratToNumber(e.n, e.d)) : exText(e);
}

function readLimit(
  expr: SymInput,
  variable: string,
  to: SymInput,
  caller: string
): { f: Ex; x: string; at: Ex } {
  const x = variableName(variable, caller);
  const at = exParse(to, caller);
  if (exHas(at, x)) throw new RangeError(`${caller}: the limit point depends on ${x}`);
  return { f: exParse(expr, caller), x, at };
}

function boundOf(
  expr: SymInput,
  variable: string,
  to: SymInput,
  options: LimitBoundOptions | undefined,
  caller: string,
  upper: boolean
): string {
  const { f, x, at } = readLimit(expr, variable, to, caller);
  const sides = sidesOf(at, options?.direction, caller);
  let ranges: LimitRange[];
  try {
    ranges = sides.map((s) => limitRange(f, x, at, s));
  } catch (err) {
    if (err instanceof LimitUnknownError) {
      throw new RangeError(`${caller}: no rule decides the limit points (${err.message})`);
    }
    throw err;
  }
  const values = ranges.map((r) => (upper ? r.high : r.low));
  const [a, b] = values;
  if (b === undefined) return limitText(a);
  const [p, q] = values.map((v) => {
    const s = exInfinitySign(v);
    return s !== 0 ? s * Infinity : exValue(v);
  });
  if (exInfinitySign(a) === 0 && exInfinitySign(b) === 0 && exEqual(a, b)) return limitText(a);
  if (p === null || q === null) {
    throw new RangeError(`${caller}: the sides of the point give values with parameters`);
  }
  return limitText(p > q === upper ? a : b);
}

/**
 * The limit superior: the largest limit point of `expr` (Wolfram `MaxLimit`). It exists also when
 * the limit does not, as for `sin(x)` at infinity.
 *
 * @param expr - Expression
 * @param variable - The variable of the limit
 * @param to - The point: a number, an expression, `'Infinity'` or `'-Infinity'`
 * @param options - Side of a finite point
 * @returns The value as an expression; `'Infinity'` and `'-Infinity'` are possible
 * @throws RangeError when no rule decides the limit points
 *
 * @example
 * MaxLimit('sin(x)', 'x', 'Infinity') // '1'
 * MaxLimit('sin(1/x) + cos(1/x)', 'x', 0) // 'sqrt(2)'
 * MaxLimit('x*sin(x)', 'x', 'Infinity') // 'Infinity'
 */
export function MaxLimit(
  expr: SymInput,
  variable: string,
  to: SymInput,
  options?: LimitBoundOptions
): string {
  return boundOf(expr, variable, to, options, 'MaxLimit', true);
}

/**
 * The limit inferior: the smallest limit point of `expr` (Wolfram `MinLimit`).
 *
 * @param expr - Expression
 * @param variable - The variable of the limit
 * @param to - The point: a number, an expression, `'Infinity'` or `'-Infinity'`
 * @param options - Side of a finite point
 * @returns The value as an expression; `'Infinity'` and `'-Infinity'` are possible
 * @throws RangeError when no rule decides the limit points
 *
 * @example
 * MinLimit('sin(x)^2 + 3', 'x', 'Infinity') // '3'
 * MinLimit('abs(x)/x', 'x', 0) // '-1'
 */
export function MinLimit(
  expr: SymInput,
  variable: string,
  to: SymInput,
  options?: LimitBoundOptions
): string {
  return boundOf(expr, variable, to, options, 'MinLimit', false);
}

/** The lower and upper limit of `|f/g|`, with `Infinity` for an unbounded quotient. */
interface Quotient {
  /** 0, a positive bound, or Infinity. */
  readonly low: 'zero' | 'bounded' | 'infinite';
  readonly high: 'zero' | 'bounded' | 'infinite';
  /** The limit of `f/g` when it exists. */
  readonly limit: Ex | null;
}

function quotientRange(f: Ex, g: Ex, x: string, to: Ex, side: 1 | -1): Quotient {
  try {
    return classify(limitRange(exDiv(f, g), x, to, side));
  } catch (err) {
    if (!(err instanceof LimitUnknownError)) throw err;
    // g oscillates through 0: look at g/f and turn the answer around.
    const r = classify(limitRange(exDiv(g, f), x, to, side));
    const flip = { zero: 'infinite', bounded: 'bounded', infinite: 'zero' } as const;
    return { low: flip[r.high], high: flip[r.low], limit: null };
  }
}

function classify({ low, high }: LimitRange): Quotient {
  const infinite = [low, high].map((v) => exInfinitySign(v) !== 0);
  if (infinite[0] && infinite[1]) {
    const same = low.key === high.key;
    return { low: same ? 'infinite' : 'zero', high: 'infinite', limit: null };
  }
  if (infinite[0] || infinite[1]) return { low: 'zero', high: 'infinite', limit: null };
  const same = low.key === high.key;
  if (same && exIsZero(low)) return { low: 'zero', high: 'zero', limit: EX_ZERO };
  if (same) return { low: 'bounded', high: 'bounded', limit: low };
  const [p, q] = [exValue(low), exValue(high)];
  if (p === null || q === null) throw new LimitUnknownError('a bound with parameters');
  const crosses = p <= 1e-12 && q >= -1e-12;
  return { low: crosses ? 'zero' : 'bounded', high: 'bounded', limit: null };
}

function relation(
  caller: string,
  f: SymInput,
  g: SymInput,
  variable: string,
  to: SymInput,
  options: LimitBoundOptions | undefined,
  holds: (q: Quotient) => boolean
): boolean {
  const { f: p, x, at } = readLimit(f, variable, to, caller);
  const q = exParse(g, caller);
  if (exIsZero(q)) throw new RangeError(`${caller}: the second function is 0`);
  if (exIsZero(p)) {
    return holds({ low: 'zero', high: 'zero', limit: EX_ZERO });
  }
  try {
    return sidesOf(at, options?.direction, caller).every((s) =>
      holds(quotientRange(p, q, x, at, s))
    );
  } catch (err) {
    if (err instanceof LimitUnknownError) {
      throw new RangeError(`${caller}: no rule decides the relation (${err.message})`);
    }
    throw err;
  }
}

/**
 * True when `f` and `g` have the same order (Wolfram `AsymptoticEqual`, `f = Θ(g)`): the quotient
 * `|f/g|` stays between two positive constants near the point.
 *
 * @param f - First function
 * @param g - Second function
 * @param variable - The variable that goes to `to`
 * @param to - The point (default `'Infinity'`)
 * @param options - Side of a finite point
 * @throws RangeError when no rule decides the relation
 *
 * @example
 * AsymptoticEqual('3*x^2 + x', 'x^2', 'x') // true
 * AsymptoticEqual('(2 + sin(x))*x', 'x', 'x') // true
 */
export function AsymptoticEqual(
  f: SymInput,
  g: SymInput,
  variable: string,
  to: SymInput = 'Infinity',
  options?: LimitBoundOptions
): boolean {
  return relation(
    'AsymptoticEqual',
    f,
    g,
    variable,
    to,
    options,
    (q) => q.low === 'bounded' && q.high === 'bounded'
  );
}

/**
 * True when `f/g` goes to 1 (Wolfram `AsymptoticEquivalent`, `f ~ g`).
 *
 * @param f - First function
 * @param g - Second function
 * @param variable - The variable that goes to `to`
 * @param to - The point (default `'Infinity'`)
 * @param options - Side of a finite point
 * @throws RangeError when no rule decides the relation
 *
 * @example
 * AsymptoticEquivalent('factorial(n)', 'sqrt(2*pi*n)*(n/e)^n', 'n') // true
 * AsymptoticEquivalent('sin(x)', 'x', 'x', 0) // true
 */
export function AsymptoticEquivalent(
  f: SymInput,
  g: SymInput,
  variable: string,
  to: SymInput = 'Infinity',
  options?: LimitBoundOptions
): boolean {
  return relation(
    'AsymptoticEquivalent',
    f,
    g,
    variable,
    to,
    options,
    (q) => q.limit !== null && exEqual(q.limit, EX_ONE)
  );
}

/**
 * True when `f` grows strictly slower than `g` (Wolfram `AsymptoticLess`, `f = o(g)`): `f/g` goes
 * to 0.
 *
 * @param f - First function
 * @param g - Second function
 * @param variable - The variable that goes to `to`
 * @param to - The point (default `'Infinity'`)
 * @param options - Side of a finite point
 * @throws RangeError when no rule decides the relation
 *
 * @example
 * AsymptoticLess('log(x)', 'x^0.01', 'x') // true
 */
export function AsymptoticLess(
  f: SymInput,
  g: SymInput,
  variable: string,
  to: SymInput = 'Infinity',
  options?: LimitBoundOptions
): boolean {
  return relation('AsymptoticLess', f, g, variable, to, options, (q) => q.high === 'zero');
}

/**
 * True when `f` grows at most as fast as `g` (Wolfram `AsymptoticLessEqual`, `f = O(g)`): `|f/g|`
 * is bounded.
 *
 * @param f - First function
 * @param g - Second function
 * @param variable - The variable that goes to `to`
 * @param to - The point (default `'Infinity'`)
 * @param options - Side of a finite point
 * @throws RangeError when no rule decides the relation
 *
 * @example
 * AsymptoticLessEqual('x*sin(x)', 'x', 'x') // true
 */
export function AsymptoticLessEqual(
  f: SymInput,
  g: SymInput,
  variable: string,
  to: SymInput = 'Infinity',
  options?: LimitBoundOptions
): boolean {
  return relation('AsymptoticLessEqual', f, g, variable, to, options, (q) => q.high !== 'infinite');
}

/**
 * True when `f` grows strictly faster than `g` (Wolfram `AsymptoticGreater`, `f = ω(g)`): `g/f`
 * goes to 0.
 *
 * @param f - First function
 * @param g - Second function
 * @param variable - The variable that goes to `to`
 * @param to - The point (default `'Infinity'`)
 * @param options - Side of a finite point
 * @throws RangeError when no rule decides the relation
 *
 * @example
 * AsymptoticGreater('exp(x)', 'x^100', 'x') // true
 */
export function AsymptoticGreater(
  f: SymInput,
  g: SymInput,
  variable: string,
  to: SymInput = 'Infinity',
  options?: LimitBoundOptions
): boolean {
  return relation('AsymptoticGreater', f, g, variable, to, options, (q) => q.low === 'infinite');
}

/**
 * True when `f` grows at least as fast as `g` (Wolfram `AsymptoticGreaterEqual`, `f = Ω(g)`):
 * `|f/g|` stays above a positive constant.
 *
 * @param f - First function
 * @param g - Second function
 * @param variable - The variable that goes to `to`
 * @param to - The point (default `'Infinity'`)
 * @param options - Side of a finite point
 * @throws RangeError when no rule decides the relation
 *
 * @example
 * AsymptoticGreaterEqual('x^2', '5*x^2 + x', 'x') // true
 */
export function AsymptoticGreaterEqual(
  f: SymInput,
  g: SymInput,
  variable: string,
  to: SymInput = 'Infinity',
  options?: LimitBoundOptions
): boolean {
  return relation('AsymptoticGreaterEqual', f, g, variable, to, options, (q) => q.low !== 'zero');
}
