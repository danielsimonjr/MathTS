/**
 * Shifts, ratios, Casoratians, continued fractions and fixed points of sequences.
 *
 * @packageDocumentation
 */

import {
  SX_ONE,
  SX_ZERO,
  type Sx,
  sxAdd,
  sxCall,
  sxDiv,
  sxExpand,
  sxHas,
  sxInteger,
  sxMapChildren,
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxReplaceSymbol,
  sxSub,
  sxSubstitute,
  sxSym,
} from '../exact-expression/sx.js';
import {
  differentiateSx,
  printSx,
  requireVariable,
  sxConstantSign,
  sxIsZero,
  toSx,
} from '../exact-expression/sx-text.js';
import { compileSx } from '../exact-expression/sx-compile.js';
import { sxCoefficients, sxNumerDenom, sxSimplify } from '../exact-expression/sx-rational.js';
import { solveSystem } from '../equation-solving/exact-system.js';
import { readRecurrence, shiftName } from '../recurrence-equations/recurrence-text.js';

/** `gamma` factors whose arguments differ by integers become products. */
function reduceGammas(e: Sx): Sx {
  const inner = sxMapChildren(e, reduceGammas);
  const factors = inner.kind === 'mul' ? inner.factors : [inner];
  const rest: Sx[] = [];
  const groups: Array<{ u: Sx; list: Array<{ k: number; power: Sx }> }> = [];
  for (const f of factors) {
    const [base, power] = f.kind === 'pow' ? [f.base, f.exp] : [f, SX_ONE];
    if (base.kind !== 'call' || base.fn !== 'gamma') {
      rest.push(f);
      continue;
    }
    const u = base.args[0];
    let found = false;
    for (const g of groups) {
      const k = sxInteger(sxSimplify(sxSub(u, g.u)));
      if (k === null || Math.abs(k) > 1000) continue;
      g.list.push({ k, power });
      found = true;
      break;
    }
    if (!found) groups.push({ u, list: [{ k: 0, power }] });
  }
  if (groups.length === 0) return inner;
  for (const { u, list } of groups) {
    const low = Math.min(...list.map((v) => v.k));
    rest.push(sxPow(sxCall('gamma', sxAdd(u, sxNum(low))), sxAdd(...list.map((v) => v.power))));
    for (const { k, power } of list) {
      for (let j = low; j < k; j++) rest.push(sxPow(sxAdd(u, sxNum(j)), power));
    }
  }
  return sxMul(...rest);
}

/** Write factorials and binomials with `gamma`. */
function toGammas(e: Sx): Sx {
  const n = sxMapChildren(e, toGammas);
  if (n.kind !== 'call') return n;
  const gamma = (u: Sx): Sx => sxCall('gamma', sxAdd(u, SX_ONE));
  if (n.fn === 'factorial') return gamma(n.args[0]);
  if (n.fn === 'combinations' && n.args.length === 2) {
    const [a, b] = n.args;
    return sxDiv(gamma(a), sxMul(gamma(b), gamma(sxSub(a, b))));
  }
  return n;
}

/** Simplify a quotient of hypergeometric terms: powers and gamma functions are joined. */
export function simplifyRatio(top: Sx, bottom: Sx): Sx {
  const joined = reduceGammas(sxDiv(toGammas(top), toGammas(bottom)));
  // c^(n + 1)/c^n = c
  const powers = (e: Sx): Sx => {
    const m = sxMapChildren(e, powers);
    if (m.kind !== 'mul') return m;
    const groups = new Map<string, { base: Sx; exps: Sx[] }>();
    for (const f of m.factors) {
      const [base, exp] =
        f.kind === 'pow'
          ? [f.base, f.exp]
          : f.kind === 'call' && f.fn === 'exp'
            ? [sxCall('exp', SX_ONE), f.args[0]]
            : [f, SX_ONE];
      const old = groups.get(base.key) ?? { base, exps: [] };
      old.exps.push(exp);
      groups.set(base.key, old);
    }
    return sxMul(
      ...[...groups.values()].map(({ base, exps }) => {
        const exp = sxExpand(sxAdd(...exps));
        return base.kind === 'call' && base.fn === 'exp' ? sxCall('exp', exp) : sxPow(base, exp);
      })
    );
  };
  return sxSimplify(powers(joined));
}

/** A shift: the index, or `[index, count]`, or `[index, count, step]`. */
export type ShiftSpec =
  string | readonly [string, number | string] | readonly [string, number | string, number | string];

function readShift(spec: unknown, caller: string): { n: string; count: Sx; step: Sx } {
  const list = typeof spec === 'string' ? [spec] : spec;
  if (!Array.isArray(list) || list.length < 1 || list.length > 3) {
    throw new TypeError(`${caller}: give the index as 'n', ['n', count] or ['n', count, step]`);
  }
  return {
    n: requireVariable(list[0], caller, 'index'),
    count: list.length > 1 ? toSx(list[1], caller, 'count') : SX_ONE,
    step: list.length > 2 ? toSx(list[2], caller, 'step') : SX_ONE,
  };
}

/**
 * Shift the index of a sequence: `f(n + count*step)` (Wolfram `DiscreteShift`).
 *
 * @param f - Expression in the index
 * @param shifts - One or more indices, each `'n'`, `['n', count]` or `['n', count, step]`; a
 *   count can be a symbol
 *
 * @example
 * DiscreteShift('n^2', ['n', 2]); // => '(n + 2)^2'
 */
export function DiscreteShift(f: string, ...shifts: readonly ShiftSpec[]): string {
  const caller = 'DiscreteShift';
  if (shifts.length === 0) throw new TypeError(`${caller}: name the index`);
  let e = toSx(f, caller);
  for (const s of shifts) {
    const { n, count, step } = readShift(s, caller);
    e = sxReplaceSymbol(e, n, sxAdd(sxSym(n), sxMul(count, step)));
  }
  return printSx(e);
}

/**
 * The ratio `f(n + step)/f(n)`, simplified (Wolfram `DiscreteRatio`); a count k takes the ratio k
 * times.
 *
 * @param f - Expression in the index; factorials, binomials and powers cancel
 * @param shifts - One or more indices, each `'n'`, `['n', count]` or `['n', count, step]`
 *
 * @example
 * DiscreteRatio('factorial(n)', 'n'); // => 'n + 1'
 * DiscreteRatio('2^(n^2)', ['n', 2]); // => '4'
 */
export function DiscreteRatio(f: string, ...shifts: readonly ShiftSpec[]): string {
  const caller = 'DiscreteRatio';
  if (shifts.length === 0) throw new TypeError(`${caller}: name the index`);
  let e = toSx(f, caller);
  for (const s of shifts) {
    const { n, count, step } = readShift(s, caller);
    const k = sxInteger(count);
    if (k === null || k < 0 || k > 20) {
      throw new RangeError(`${caller}: the count must be an integer from 0 to 20`);
    }
    for (let j = 0; j < k; j++) {
      if (sxIsZero(e)) throw new RangeError(`${caller}: the sequence is zero`);
      e = simplifyRatio(sxReplaceSymbol(e, n, sxAdd(sxSym(n), step)), e);
    }
  }
  return printSx(e);
}

function determinant(M: ReadonlyArray<readonly Sx[]>): Sx {
  if (M.length === 1) return M[0][0];
  return sxAdd(
    ...M[0].map((v, j) =>
      sxIsZero(v)
        ? SX_ZERO
        : sxMul(
            j % 2 === 0 ? v : sxNeg(v),
            determinant(M.slice(1).map((r) => r.filter((_, i) => i !== j)))
          )
    )
  );
}

/**
 * The Casoratian `det [y_j(n + i*step)]` of sequences (Wolfram `Casoratian`). It is zero exactly
 * when the sequences are linearly dependent. For a linear recurrence and the name of its sequence
 * the result is the Casoratian of a set of solutions, up to a constant factor.
 *
 * @param sequences - Expressions in the index, or a recurrence such as `a(n+2) = a(n+1) + a(n)`
 * @param n - The index, `'n'` or `['n', step]`; for a recurrence the sequence name
 * @param index - For a recurrence: the index
 *
 * @example
 * Casoratian(['2^n', '3^n'], 'n');                    // => '6^n'
 * Casoratian('a(n+2) = a(n+1) + a(n)', 'a', 'n');     // => '(-1)^n'
 */
export function Casoratian(
  sequences: string | readonly string[],
  n: string | readonly [string, number | string],
  index?: string
): string {
  const caller = 'Casoratian';
  if (typeof sequences === 'string') {
    if (index === undefined)
      throw new TypeError(`${caller}: a recurrence needs a name and an index`);
    const problem = readRecurrence(sequences, n, index, caller);
    const order = problem.orders[0];
    const [e] = problem.equations;
    const lead = (k: number): Sx => {
      const c = sxCoefficients(e, shiftName(problem.names[0], k));
      if (c === null || c.length > 2 || /_s\d+_/.test(printSx(c[1] ?? SX_ZERO))) {
        throw new RangeError(`${caller}: the recurrence is not linear`);
      }
      return c[1] ?? SX_ZERO;
    };
    // C(n + 1) = (-1)^order*p_0(n)/p_order(n)*C(n)
    const ratio = sxSimplify(sxDiv(lead(0), sxMul(sxNum(order % 2 === 0 ? 1 : -1), lead(order))));
    return printSx(productOf(ratio, problem.variable, caller));
  }
  if (!Array.isArray(sequences) || sequences.length === 0 || sequences.length > 7) {
    throw new RangeError(`${caller}: give 1 to 7 sequences`);
  }
  const { n: name, step } = ((): { n: string; step: Sx } => {
    if (typeof n === 'string') return { n: requireVariable(n, caller, 'index'), step: SX_ONE };
    return { n: requireVariable(n[0], caller, 'index'), step: toSx(n[1], caller, 'step') };
  })();
  const y = sequences.map((s) => toSx(s, caller));
  // Divide each column by its sequence, so that powers and factorials cancel.
  const rows = y.map((_, i) =>
    y.map((e) => {
      if (sxIsZero(e)) return SX_ZERO;
      const moved = sxReplaceSymbol(e, name, sxAdd(sxSym(name), sxMul(sxNum(i), step)));
      return simplifyRatio(moved, e);
    })
  );
  const d = sxSimplify(determinant(rows));
  if (sxIsZero(d)) return '0';
  const product = sxMul(d, ...y);
  const factors = product.kind === 'mul' ? product.factors : [product];
  const short = sxMul(
    sxSimplify(sxMul(...factors.filter((f) => !isTranscendental(f, name)))),
    ...factors.filter((f) => isTranscendental(f, name))
  );
  const forms = [product, sxSimplify(product), short].map((e) => printSx(joinPowers(e, name)));
  // Quotients of waves do not cancel: expand the determinant instead.
  if (y.some((e) => /\b(sin|cos|tan)\(/.test(printSx(e)))) {
    const plain = y.map((_, i) =>
      y.map((e) => sxReplaceSymbol(e, name, sxAdd(sxSym(name), sxMul(sxNum(i), step))))
    );
    forms.push(printSx(sxExpand(determinant(plain))));
  }
  return forms.reduce((a, b) => (b.length < a.length ? b : a));
}

/** True for a function call or a power whose exponent holds `n`. */
function isTranscendental(e: Sx, n: string): boolean {
  if (!sxHas(e, n)) return false;
  if (e.kind === 'call' || (e.kind === 'pow' && sxHas(e.exp, n))) return true;
  let found = false;
  sxMapChildren(e, (c) => {
    found ||= isTranscendental(c, n);
    return c;
  });
  return found;
}

/** `a^n*b^n = (a*b)^n` for numbers. */
function joinPowers(e: Sx, n: string): Sx {
  const factors = e.kind === 'mul' ? e.factors : [e];
  const groups = new Map<string, { exp: Sx; base: Sx[] }>();
  const rest: Sx[] = [];
  for (const f of factors) {
    if (f.kind === 'pow' && sxHas(f.exp, n) && f.base.kind === 'num') {
      const old = groups.get(f.exp.key) ?? { exp: f.exp, base: [] };
      old.base.push(f.base);
      groups.set(f.exp.key, old);
    } else rest.push(f);
  }
  return sxMul(...rest, ...[...groups.values()].map(({ exp, base }) => sxPow(sxMul(...base), exp)));
}

/** `prod r(k), k < n`, up to a constant factor, for a product of linear factors. */
function productOf(ratio: Sx, n: string, caller: string): Sx {
  const N = sxSym(n);
  const out: Sx[] = [];
  for (const f of ratio.kind === 'mul' ? ratio.factors : [ratio]) {
    if (!sxHas(f, n)) {
      out.push(sxPow(f, N));
      continue;
    }
    const [base, exp] = f.kind === 'pow' ? [f.base, f.exp] : [f, SX_ONE];
    const c = sxCoefficients(base, n);
    if (c === null || c.length !== 2 || sxHas(exp, n)) {
      throw new RangeError(
        `${caller}: the ratio ${printSx(ratio)} is not a product of linear factors`
      );
    }
    out.push(sxPow(c[1], sxMul(exp, N)));
    out.push(sxPow(sxCall('gamma', sxAdd(N, sxDiv(c[0], c[1]))), exp));
  }
  return sxMul(...out);
}

/** Options of {@link ContinuedFractionK}. */
export interface ContinuedFractionOptions {
  /** Return the exact value as text; the range must be finite (default `false`). */
  exact?: boolean;
  /** Relative tolerance for an infinite fraction (default `1e-15`). */
  tolerance?: number;
}

/**
 * The generalized continued fraction `f1/(g1 + f2/(g2 + ...))` (Wolfram `ContinuedFractionK`).
 *
 * @param f - Partial numerators as an expression in the index
 * @param g - Partial denominators
 * @param range - `[index, first, last]`; `last` can be `Infinity`
 * @param options - `exact` for text output, `tolerance` for infinite fractions
 * @returns A number, or text with `exact: true`
 * @throws RangeError when an infinite fraction does not converge
 *
 * @example
 * ContinuedFractionK('1', '1', ['k', 1, Infinity]);         // => 0.618033988749895
 * ContinuedFractionK('1', 'k', ['k', 1, 4], { exact: true }); // => '30/43'
 */
export function ContinuedFractionK(
  f: string | number,
  g: string | number,
  range: readonly [string, number, number],
  options: ContinuedFractionOptions & { exact: true }
): string;
export function ContinuedFractionK(
  f: string | number,
  g: string | number,
  range: readonly [string, number, number],
  options?: ContinuedFractionOptions & { exact?: false }
): number;
export function ContinuedFractionK(
  f: string | number,
  g: string | number,
  range: readonly [string, number, number],
  options: ContinuedFractionOptions = {}
): number | string {
  const caller = 'ContinuedFractionK';
  if (!Array.isArray(range) || range.length !== 3) {
    throw new TypeError(`${caller}: the range must be [index, first, last]`);
  }
  const [name, first, last] = range as [string, number, number];
  const k = requireVariable(name, caller, 'index');
  if (!Number.isInteger(first) || !(Number.isInteger(last) || last === Infinity)) {
    throw new RangeError(`${caller}: the range needs integers`);
  }
  const [F, G] = [toSx(f, caller), toSx(g, caller)];
  if (options.exact === true) {
    if (!Number.isFinite(last) || last - first > 10_000) {
      throw new RangeError(`${caller}: an exact value needs a finite range of at most 10000 terms`);
    }
    let v: Sx = SX_ZERO;
    for (let j = last; j >= first; j--) {
      const at = (e: Sx): Sx => sxReplaceSymbol(e, k, sxNum(j));
      v = sxSimplify(sxDiv(at(F), sxAdd(at(G), v)));
    }
    return printSx(v);
  }
  const a = compileSx(F, [k], caller);
  const b = compileSx(G, [k], caller);
  if (Number.isFinite(last)) {
    let v = 0;
    for (let j = last; j >= first; j--) v = a([j]) / (b([j]) + v);
    return v;
  }
  // The method of Lentz in the form of Thompson and Barnett.
  const tolerance = options.tolerance ?? 1e-15;
  const tiny = 1e-300;
  let value = tiny;
  let C = value;
  let d = 0;
  for (let j = first; j < first + 5_000_000; j++) {
    const [p, q] = [a([j]), b([j])];
    if (p === 0) return value === tiny ? 0 : value;
    d = q + p * d || tiny;
    C = q + p / C || tiny;
    d = 1 / d;
    const step = C * d;
    value *= step;
    if (!Number.isFinite(value)) break;
    if (Math.abs(step - 1) < tolerance) return value;
  }
  throw new RangeError(`${caller}: the continued fraction does not converge`);
}

// ---------------------------------------------------------------------------
// Fixed points of recurrences
// ---------------------------------------------------------------------------

/** The first-order form of a system of recurrences: the states and the next value of each. */
function firstOrder(
  equations: string | readonly string[],
  functions: string | readonly string[],
  variable: string,
  caller: string
): { names: string[]; orders: number[]; states: string[]; next: Sx[] } {
  const problem = readRecurrence(equations, functions, variable, caller);
  const { names, orders } = problem;
  if (problem.equations.length !== names.length) {
    throw new RangeError(`${caller}: ${names.length} sequences need as many equations`);
  }
  if (problem.equations.some((e) => sxHas(e, problem.variable))) {
    throw new RangeError(`${caller}: the equations must not depend on ${problem.variable}`);
  }
  const still = orders.indexOf(0);
  if (still >= 0) throw new RangeError(`${caller}: ${names[still]} has one shift only`);
  const tops = names.map((a, j) => shiftName(a, orders[j]));
  const found = solveSystem(problem.equations, tops);
  if (found.length !== 1 || found[0].size !== tops.length) {
    throw new RangeError(`${caller}: the equations do not give one next value`);
  }
  const states = names.flatMap((a, j) =>
    Array.from({ length: orders[j] }, (_, k) => shiftName(a, k))
  );
  const next = names.flatMap((a, j) =>
    Array.from({ length: orders[j] }, (_, k) =>
      k + 1 < orders[j] ? sxSym(shiftName(a, k + 1)) : (found[0].get(tops[j]) ?? SX_ZERO)
    )
  );
  return { names, orders, states, next };
}

function fixedPoints(
  names: readonly string[],
  states: readonly string[],
  next: readonly Sx[]
): Sx[][] {
  // At a fixed point every shift of a sequence has one value.
  const owner = states.map((s) => names.find((a) => s.startsWith(`${a}_s`)) ?? s);
  const table = new Map(states.map((s, i) => [s, sxSym(`${owner[i]}_fixed_`)] as [string, Sx]));
  const unknowns = names.map((a) => `${a}_fixed_`);
  const equations = states.flatMap((s, i) => {
    const e = sxSimplify(sxSub(sxSubstitute(next[i], table), sxSubstitute(sxSym(s), table)));
    return sxIsZero(e) ? [] : [sxNumerDenom(e).num];
  });
  if (equations.length === 0) return [names.map((a) => sxSym(a))];
  return solveSystem(equations, unknowns).map((s) =>
    names.map((a, j) => {
      const v = s.get(unknowns[j]);
      return v === undefined ? sxSym(a) : sxSimplify(v);
    })
  );
}

/**
 * The fixed points of autonomous recurrences (Wolfram `RFixedPoints`).
 *
 * @param equations - Recurrences without the index in their coefficients
 * @param functions - The sequence name, or a list of them
 * @param variable - The index
 * @returns One list of exact values (as text) per fixed point, in the order of `functions`.
 *   Complex fixed points are included. A free value keeps the name of its sequence.
 *
 * @example
 * RFixedPoints('x(n+1) = r*x(n)*(1 - x(n))', 'x', 'n'); // => [['0'], ['1 - 1/r']]
 */
export function RFixedPoints(
  equations: string | readonly string[],
  functions: string | readonly string[],
  variable: string
): string[][] {
  const { names, states, next } = firstOrder(equations, functions, variable, 'RFixedPoints');
  return fixedPoints(names, states, next).map((p) => p.map(printSx));
}

/** One fixed point with its stability, from {@link RStabilityConditions}. */
export interface StabilityCondition {
  /** The value of each sequence at the fixed point. */
  readonly point: readonly string[];
  /**
   * Inequalities that hold together exactly when the fixed point is asymptotically stable in the
   * linear approximation (all eigenvalues inside the unit circle).
   */
  readonly conditions: readonly string[];
  /** `true` or `false` when the conditions hold no symbol, else null. */
  readonly stable: boolean | null;
}

/**
 * Conditions for the stability of the fixed points of autonomous recurrences (Wolfram
 * `RStabilityConditions`), from the criterion of Jury for the characteristic polynomial of the
 * Jacobian. The parameters count as real.
 *
 * @param equations - Recurrences without the index in their coefficients
 * @param functions - The sequence name, or a list of them
 * @param variable - The index
 * @param point - One fixed point; default: all points of `RFixedPoints`
 *
 * @example
 * RStabilityConditions('x(n+1) = r*x(n)*(1 - x(n))', 'x', 'n');
 * // => [{ point: ['0'], conditions: ['1 - r > 0', 'r + 1 > 0'], stable: null },
 * //     { point: ['1 - 1/r'], conditions: ['r - 1 > 0', '3 - r > 0'], stable: null }]
 */
export function RStabilityConditions(
  equations: string | readonly string[],
  functions: string | readonly string[],
  variable: string,
  point?: ReadonlyArray<string | number>
): StabilityCondition[] {
  const caller = 'RStabilityConditions';
  const { names, states, next } = firstOrder(equations, functions, variable, caller);
  let points: Sx[][];
  if (point === undefined) points = fixedPoints(names, states, next);
  else {
    if (!Array.isArray(point) || point.length !== names.length) {
      throw new TypeError(`${caller}: the point needs ${names.length} value(s)`);
    }
    points = [point.map((v) => toSx(v, caller, 'point'))];
  }
  const s = sxSym('s_char_');
  const jacobian = next.map((e) => states.map((v) => differentiateSx(e, v)));
  return points.map((p) => {
    const table = new Map(
      states.map((v) => [v, p[names.findIndex((a) => v.startsWith(`${a}_s`))]] as [string, Sx])
    );
    if (point !== undefined) {
      const off = next.some(
        (e, i) => !sxIsZero(sxSub(sxSubstitute(e, table), table.get(states[i]) ?? SX_ZERO))
      );
      if (off)
        throw new RangeError(`${caller}: (${p.map(printSx).join(', ')}) is not a fixed point`);
    }
    const M = jacobian.map((row, i) =>
      row.map((e, j) => {
        const v = sxSubstitute(e, table);
        return i === j ? sxSub(s, v) : sxNeg(v);
      })
    );
    const poly = (sxCoefficients(sxExpand(determinant(M)), 's_char_') ?? []).map(sxSimplify);
    const conditions = juryConditions(poly);
    const signs = conditions.map(sxConstantSign);
    const stable = signs.some((v) => v !== null && v <= 0)
      ? false
      : signs.every((v) => v !== null)
        ? true
        : null;
    return {
      point: p.map(printSx),
      conditions: conditions.map((e) => `${printSx(e)} > 0`),
      stable,
    };
  });
}

/**
 * Expressions that are all positive exactly when each root of a monic real polynomial (ascending
 * coefficients) lies inside the unit circle.
 */
function juryConditions(a: readonly Sx[]): Sx[] {
  const n = a.length - 1;
  const at = (x: number): Sx => sxAdd(...a.map((c, k) => (k % 2 === 1 && x < 0 ? sxNeg(c) : c)));
  const out = [at(1), n % 2 === 0 ? at(-1) : sxNeg(at(-1))];
  // The table of Jury: each row a' = a_0*a_k - a_n*a_(n-k) must keep |first| > |last|.
  let row = [...a];
  if (n > 1) {
    // |a_0| < 1
    if (n === 2) out.push(sxSub(SX_ONE, row[0]));
    else out.push(sxSub(SX_ONE, sxPow(row[0], sxNum(2))));
    while (row.length > 3) {
      const m = row.length - 1;
      const next = row
        .slice(0, m)
        .map((_, k) =>
          sxSimplify(sxExpand(sxSub(sxMul(row[0], row[k]), sxMul(row[m], row[m - k]))))
        );
      row = next;
      if (row.length > 2) {
        const [u, v] = [row[0], row[row.length - 1]];
        out.push(sxSub(sxPow(u, sxNum(2)), sxPow(v, sxNum(2))));
      }
    }
  }
  return out.map((e) => positivePart(sxSimplify(sxExpand(e))));
}

/** `p/q > 0` as `p*q > 0` without squares. */
function positivePart(e: Sx): Sx {
  const { num, den } = sxNumerDenom(e);
  if (sxConstantSign(den) === 1) return sxIsZero(num) ? SX_ZERO : num;
  const factors = (den.kind === 'mul' ? den.factors : [den]).flatMap((f) => {
    const [base, exp] = f.kind === 'pow' ? [f.base, sxInteger(f.exp)] : [f, 1];
    return exp !== null && exp % 2 === 0 ? [] : [base];
  });
  return sxSimplify(sxMul(num, ...factors));
}
