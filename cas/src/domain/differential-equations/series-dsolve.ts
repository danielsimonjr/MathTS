/**
 * Series solutions of ordinary differential equations (Wolfram `AsymptoticDSolveValue`).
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
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxRational,
  sxReplaceSymbol,
  sxSub,
  sxSubstitute,
  sxSym,
} from '../exact-expression/sx.js';
import {
  differentiateSx,
  printSx,
  sxIsZero,
  sxValueAt,
  toSx,
} from '../exact-expression/sx-text.js';
import { splitParts } from '../exact-expression/sx-polar.js';
import { expandAt } from '../exact-expression/puiseux.js';
import { sxCoefficients, sxNumerDenom, sxSimplify } from '../exact-expression/sx-rational.js';
import { solveSymbolicLinear, solveSystem } from '../equation-solving/exact-system.js';
import { polynomialRadicals } from '../equation-solving/polynomial-radicals.js';
import { plainRoots } from './dsolve.js';
import { derivativeName, type OdeProblem, readOdeProblem } from './ode-text.js';

const CALLER = 'AsymptoticDSolveValue';
const constant = (k: number): Sx => sxSym(`C${k}`);

/** Read `sum c_k*y^(k) = g` with coefficients in x: `[c_0, ..., c_n, g]`, or null. */
function readLinearOde(problem: OdeProblem): { c: Sx[]; g: Sx } | null {
  const [y] = problem.names;
  const n = problem.orders[0];
  const names = Array.from({ length: n + 1 }, (_, k) => derivativeName(y, k));
  let rest = sxNumerDenom(problem.equations[0]).num;
  const c: Sx[] = [];
  for (const d of names) {
    const q = sxCoefficients(rest, d);
    if (q === null || q.length > 2) return null;
    const slope = q[1] ?? SX_ZERO;
    if (names.some((v) => sxHas(slope, v))) return null;
    c.push(slope);
    rest = q[0];
  }
  return { c, g: sxNeg(rest) };
}

/** The Taylor polynomial at an ordinary point, from repeated differentiation of the equations. */
function taylorSolutions(problem: OdeProblem, at: Sx, n: number): Sx[] {
  const { names, orders, variable: x } = problem;
  const tops = names.map((y, j) => derivativeName(y, orders[j]));
  const found = solveSystem(problem.equations, tops);
  if (found.length !== 1 || found[0].size !== tops.length) {
    throw new RangeError(
      `${CALLER}: the equations do not give one value for the highest derivatives`
    );
  }
  // Start values: the conditions at the point, and constants for the rest.
  const start = new Map<string, Sx>();
  for (const q of problem.conditions) {
    if (!sxIsZero(sxSub(q.at, at))) {
      throw new RangeError(`${CALLER}: give the conditions at the expansion point ${printSx(at)}`);
    }
    const name = derivativeName(q.fn, q.order);
    if (q.order >= orders[names.indexOf(q.fn)] || start.has(name)) {
      throw new RangeError(`${CALLER}: the conditions do not fit the order of the equation`);
    }
    start.set(name, q.value);
  }
  let next = 1;
  names.forEach((y, j) => {
    for (let k = 0; k < orders[j]; k++) {
      const name = derivativeName(y, k);
      if (!start.has(name)) start.set(name, constant(next++));
    }
  });
  const slope = new Map<string, Sx>();
  names.forEach((y, j) => {
    for (let k = 0; k + 1 < orders[j]; k++) {
      slope.set(derivativeName(y, k), sxSym(derivativeName(y, k + 1)));
    }
    slope.set(derivativeName(y, orders[j] - 1), found[0].get(tops[j]) ?? SX_ZERO);
  });
  const value = (e: Sx): Sx => {
    const v = sxValueAt(sxSubstitute(e, start), x, at);
    if (v === null) throw new RangeError(`${CALLER}: a coefficient is singular at ${printSx(at)}`);
    return sxExpand(v);
  };
  const t = sxSub(sxSym(x), at);
  return names.map((y, j) => {
    const terms: Sx[] = [];
    let d: Sx = sxSym(derivativeName(y, 0));
    let factorial = 1n;
    for (let k = 0; k <= n; k++) {
      if (k > 0) factorial *= BigInt(k);
      if (k < orders[j]) d = sxSym(derivativeName(y, k));
      terms.push(sxMul(value(d), sxNum(1n, factorial), sxPow(t, sxNum(k))));
      if (k === n) break;
      // The total derivative along the solution.
      const parts = [differentiateSx(d, x)];
      for (const [name, s] of slope) {
        const p = differentiateSx(d, name);
        if (!sxIsZero(p)) parts.push(sxMul(p, s));
      }
      d = sxExpand(sxAdd(...parts));
    }
    return collectConstants(sxAdd(...terms), next - 1);
  });
}

/** Group a sum by the constants `C1, C2, ...` when it is linear in them. */
function collectConstants(e: Sx, count: number): Sx {
  let rest = e;
  const out: Sx[] = [];
  for (let k = 1; k <= count; k++) {
    const c = sxCoefficients(rest, `C${k}`);
    if (c === null || c.length > 2 || (c.length === 2 && /C\d/.test(printSx(c[1])))) return e;
    if (c.length === 2) out.push(sxMul(constant(k), c[1]));
    rest = c[0];
  }
  return sxAdd(...out, rest);
}

// ---------------------------------------------------------------------------
// Frobenius series at a regular singular point
// ---------------------------------------------------------------------------

/** A polynomial in the small shift of the exponent, truncated at a fixed length. */
type Shifted = Sx[];

const shiftedMultiply = (a: Shifted, b: Shifted): Shifted =>
  a.map((_, k) => sxExpand(sxAdd(...a.slice(0, k + 1).map((v, j) => sxMul(v, b[k - j])))));

/** `a/b`, where `b` can start with zeros that `a` has too. */
function shiftedDivide(a: Shifted, b: Shifted): Shifted {
  const v = b.findIndex((c) => !sxIsZero(c));
  if (a.slice(0, v).some((c) => !sxIsZero(c))) {
    throw new RangeError(`${CALLER}: the recurrence of the series breaks down`);
  }
  const q: Shifted = [];
  for (let k = 0; k < a.length; k++) {
    let rest = a[k + v] ?? SX_ZERO;
    for (let j = 0; j < k; j++) rest = sxSub(rest, sxMul(q[j], b[k - j + v] ?? SX_ZERO));
    q.push(sxSimplify(sxDiv(sxExpand(rest), b[v])));
  }
  return q;
}

/** One term `c*t^e*log(t)^k` of a solution. */
interface SeriesTerm {
  readonly c: Sx;
  readonly e: Sx;
  readonly k: number;
}

/** The operator `sum_m t^m*F_m(theta)`, where `F_m` are the columns of `p`. */
class SingularOperator {
  /** `p[k][m]`: the coefficient of `t^(k + m)*D^k`. */
  constructor(readonly p: ReadonlyArray<readonly Sx[]>) {}

  /** `F_m(r + eps)` as a polynomial in `eps`. */
  symbol(m: number, r: Sx, length: number): Shifted {
    const zeros = (): Shifted => Array.from({ length }, () => SX_ZERO);
    let falling = zeros();
    falling[0] = SX_ONE;
    const sum = zeros();
    this.p.forEach((row, k) => {
      for (let j = 0; j < length; j++) {
        sum[j] = sxExpand(sxAdd(sum[j], sxMul(row[m] ?? SX_ZERO, falling[j])));
      }
      const step = zeros();
      step[0] = sxSub(r, sxNum(k));
      if (length > 1) step[1] = SX_ONE;
      falling = shiftedMultiply(falling, step);
    });
    return sum;
  }

  /**
   * The coefficient of `eps^j` of `t^(r + eps)*sum a_k(eps)*t^k`, with `a_0 = eps^s*first`, up to
   * the power `t^(r + count)`.
   */
  series(r: Sx, s: number, j: number, count: number, first?: Shifted): SeriesTerm[] {
    const length = j + s + 1;
    const a: Shifted[] = [];
    const lead = Array.from({ length }, (_, k) => (k === s ? SX_ONE : SX_ZERO));
    a.push(first ?? lead);
    for (let k = 1; k <= count; k++) {
      const sum: Sx[][] = Array.from({ length }, () => []);
      for (let m = 1; m <= k; m++) {
        const F = this.symbol(m, sxAdd(r, sxNum(k - m)), length);
        shiftedMultiply(a[k - m], F).forEach((v, i) => sum[i].push(sxNeg(v)));
      }
      const down = this.symbol(0, sxAdd(r, sxNum(k)), length);
      a.push(
        shiftedDivide(
          sum.map((v) => sxExpand(sxAdd(...v))),
          down
        )
      );
    }
    const out: SeriesTerm[] = [];
    a.forEach((v, k) => {
      let factorial = 1;
      for (let l = 0; l <= j; l++) {
        if (l > 0) factorial *= l;
        const c = v[j - l];
        if (!sxIsZero(c)) {
          out.push({ c: sxDiv(c, sxNum(factorial)), e: sxAdd(r, sxNum(k)), k: l });
        }
      }
    });
    return out;
  }
}

/** Expand a coefficient at `t = 0` with integer powers: `[lowest power, coefficients]`. */
function integerSeries(e: Sx, t: string, order: number): Map<number, Sx> {
  const out = new Map<number, Sx>();
  if (sxIsZero(e)) return out;
  for (const term of expandAt(e, t, { num: BigInt(order), den: 1n }).terms) {
    if (term.e.den !== 1n) throw new RangeError(`${CALLER}: a coefficient has a fractional power`);
    if (sxHas(term.c, t)) throw new RangeError(`${CALLER}: a coefficient has a logarithm`);
    out.set(Number(term.e.num), term.c);
  }
  return out;
}

const integerGap = (a: Sx, b: Sx): number | null => sxInteger(sxSimplify(sxSub(a, b)));

function frobenius(
  c: readonly Sx[],
  g: Sx,
  t: string,
  n: number
): { terms: SeriesTerm[][]; extra: SeriesTerm[] } {
  const order = c.length - 1;
  const width = n + 2 * order + 6;
  const own = c.map((e) => integerSeries(e, t, width));
  // t^shift*c_k has the form t^k*p_k(t).
  let shift = -Infinity;
  own.forEach((s, k) => {
    if (s.size > 0) shift = Math.max(shift, k - Math.min(...s.keys()));
  });
  const p = own.map((s, k) =>
    Array.from({ length: width + 1 }, (_, m) => s.get(k + m - shift) ?? SX_ZERO)
  );
  if (sxIsZero(p[order][0])) {
    throw new RangeError(
      `${CALLER}: the point is an irregular singular point, where no Frobenius series exists`
    );
  }
  const op = new SingularOperator(p);
  // The indicial polynomial.
  const r = sxSym('r_index_');
  let falling: Sx = SX_ONE;
  let indicial: Sx = SX_ZERO;
  p.forEach((row, k) => {
    indicial = sxAdd(indicial, sxMul(row[0], falling));
    falling = sxMul(falling, sxSub(r, sxNum(k)));
  });
  const found = polynomialRadicals(sxCoefficients(sxExpand(indicial), 'r_index_') ?? []);
  if (found.unresolved.length > 0) {
    throw new RangeError(`${CALLER}: the exponents of the series have no radical form`);
  }
  const roots = found.roots.map((v) => ({ value: sxSimplify(plainRoots(v.value)), mult: v.mult }));
  const count = (e: Sx): number => {
    const v = sxRational(e);
    return v === null ? n : Math.max(0, n - Math.floor(Number(v.num) / Number(v.den)));
  };
  const terms: SeriesTerm[][] = [];
  for (const { value, mult } of roots) {
    const above = roots.reduce((s, q) => {
      const gap = integerGap(q.value, value);
      return gap !== null && gap > 0 ? s + q.mult : s;
    }, 0);
    for (let j = above; j < above + mult; j++) terms.push(op.series(value, above, j, count(value)));
  }
  // A particular solution for each power of the right side: L(y) = t^sigma.
  const extra: SeriesTerm[] = [];
  for (const [power, value] of integerSeries(g, t, n + order + 2 - Math.min(shift, 0))) {
    const sigma = sxNum(power + shift);
    const steps = n - (power + shift);
    if (steps < 0) continue;
    const zeros = roots.reduce((s, q) => {
      const gap = integerGap(q.value, sigma);
      return gap !== null && gap >= 0 ? s + q.mult : s;
    }, 0);
    const length = 2 * zeros + 1;
    const top = Array.from({ length }, (_, k) => (k === zeros ? SX_ONE : SX_ZERO));
    const first = shiftedDivide(top, op.symbol(0, sigma, length));
    for (const q of op.series(sigma, zeros, zeros, steps, first)) {
      extra.push({ ...q, c: sxMul(value, q.c) });
    }
  }
  return { terms, extra };
}

const within = (e: Sx, n: number): boolean => {
  const v = sxRational(e);
  return v === null || Number(v.num) <= n * Number(v.den);
};

const sumTerms = (terms: readonly SeriesTerm[], t: Sx): Sx =>
  sxAdd(...terms.map(({ c, e, k }) => sxMul(c, sxPow(t, e), sxPow(sxCall('log', t), sxNum(k)))));

/** Fit the constants at a singular point: every term that is unbounded there must vanish. */
function singularConditions(
  problem: OdeProblem,
  at: Sx,
  terms: readonly SeriesTerm[][],
  extra: readonly SeriesTerm[]
): Sx[] {
  const top = Math.max(...problem.conditions.map((q) => q.order));
  const rows = new Map<string, { row: Sx[]; right: Sx }>();
  const slot = (q: SeriesTerm): { row: Sx[]; right: Sx } => {
    const key = `${printSx(q.e)}|${q.k}`;
    const old = rows.get(key) ?? { row: terms.map(() => SX_ZERO), right: SX_ZERO };
    rows.set(key, old);
    return old;
  };
  for (const { order, at: place, value } of problem.conditions) {
    if (!sxIsZero(sxSub(place, at))) {
      throw new RangeError(`${CALLER}: give the conditions at the expansion point ${printSx(at)}`);
    }
    let factorial = 1;
    for (let k = 2; k <= order; k++) factorial *= k;
    slot({ c: SX_ONE, e: sxNum(order), k: 0 }).right = sxDiv(value, sxNum(factorial));
  }
  const fixed = new Set(problem.conditions.map((q) => `${q.order}|0`));
  const skip = (q: SeriesTerm): boolean => {
    const e = sxRational(q.e);
    if (e === null) throw new RangeError(`${CALLER}: the conditions do not fit complex exponents`);
    if (Number(e.num) > top * Number(e.den)) return true;
    // A free Taylor coefficient of lower order has no condition.
    return q.k === 0 && e.den === 1n && e.num >= 0n && !fixed.has(`${e.num}|0`);
  };
  terms.forEach((list, j) => {
    for (const q of list) if (!skip(q)) slot(q).row[j] = sxAdd(slot(q).row[j], q.c);
  });
  for (const q of extra) if (!skip(q)) slot(q).right = sxSub(slot(q).right, q.c);
  const all = [...rows.values()];
  const names = terms.map((_, k) => `C${k + 1}`);
  const { values } = solveSymbolicLinear(
    all.map((q) => q.row),
    all.map((q) => q.right),
    names
  );
  if (values === null) {
    throw new RangeError(`${CALLER}: no solution at the singular point meets the conditions`);
  }
  return values;
}

/** Split `t^(a + b*i)` series into two real ones. */
function realTerms(terms: readonly SeriesTerm[], t: Sx, part: 're' | 'im'): Sx {
  const log = sxCall('log', t);
  return sxAdd(
    ...terms.map(({ c, e, k }) => {
      const [u, v] = splitParts(c);
      const [a, b] = splitParts(e);
      const cos = sxCall('cos', sxMul(b, log));
      const sin = sxCall('sin', sxMul(b, log));
      const wave =
        part === 're' ? sxSub(sxMul(u, cos), sxMul(v, sin)) : sxAdd(sxMul(u, sin), sxMul(v, cos));
      return sxMul(wave, sxPow(t, a), sxPow(log, sxNum(k)));
    })
  );
}

/**
 * Series solutions of ordinary differential equations (Wolfram `AsymptoticDSolveValue`).
 *
 * At an ordinary point the result is the Taylor polynomial of the solution; the equations can be
 * nonlinear or a system, and `C1, C2, ...` are the values of `y, y', ...` at the point. At a
 * regular singular point of a linear equation the result is the sum of the Frobenius series, with
 * their logarithms. For `x0 = Infinity` the series is in powers of `1/x`.
 *
 * @param equations - Equation, or list of equations and conditions at `x0`, as in `DSolve`
 * @param functions - The unknown function, or a list for a system
 * @param range - `[variable, x0, n]`: the expansion point and the highest power
 * @returns The expression as text; a list for a list of functions
 * @throws RangeError at an irregular singular point (such as `x^2*y' = y` at 0)
 *
 * @example
 * AsymptoticDSolveValue("y' = y", 'y', ['x', 0, 3])
 * // => 'C1*(x^3/6 + x^2/2 + x + 1)'
 */
export function AsymptoticDSolveValue(
  equations: string | readonly string[],
  functions: string,
  range: readonly [string, number | string, number]
): string;
export function AsymptoticDSolveValue(
  equations: string | readonly string[],
  functions: readonly string[],
  range: readonly [string, number | string, number]
): string[];
export function AsymptoticDSolveValue(
  equations: string | readonly string[],
  functions: string | readonly string[],
  range: readonly [string, number | string, number]
): string | string[] {
  if (!Array.isArray(range) || range.length !== 3) {
    throw new TypeError(`${CALLER}: the range must be [variable, x0, n]`);
  }
  const [name, place, n] = range as [string, number | string, number];
  if (!Number.isInteger(n) || n < 0 || n > 200) {
    throw new RangeError(`${CALLER}: the order must be an integer from 0 to 200`);
  }
  const problem = readOdeProblem(equations, functions, name, CALLER);
  const x = problem.variable;
  const far = place === Infinity || place === 'Infinity' || place === 'oo';
  const at = far ? SX_ZERO : toSx(place, CALLER, 'expansion point');
  const show = (e: Sx): string => printSx(e);
  if (problem.names.length === 1 && problem.equations.length !== 1) {
    throw new RangeError(`${CALLER}: one function needs one equation`);
  }
  const linear = problem.names.length === 1 ? readLinearOde(problem) : null;
  const singular = ((): boolean => {
    if (far) return true;
    if (linear === null) return false;
    const { c } = linear;
    const top = c[c.length - 1];
    return [...c, linear.g].some((e) => {
      const v = sxIsZero(e) ? SX_ZERO : sxValueAt(sxSimplify(sxDiv(e, top)), x, at);
      return v === null;
    });
  })();
  if (!singular) {
    const out = taylorSolutions(problem, at, n).map(show);
    return typeof functions === 'string' ? out[0] : out;
  }
  if (linear === null) {
    throw new RangeError(`${CALLER}: a singular point needs one linear equation`);
  }
  const t = 't_local_';
  const T = sxSym(t);
  let { c, g } = linear;
  if (far) {
    // With x = 1/t, d/dx = -t^2*d/dt.
    const back = (e: Sx): Sx => sxReplaceSymbol(e, x, sxPow(T, sxNum(-1)));
    const power: Sx[][] = [[SX_ONE]];
    for (let k = 1; k < c.length; k++) {
      // D_k = -t^2*(d/dt D_(k-1) + D_(k-1)*d/dt)
      const old = power[k - 1];
      power.push(
        Array.from({ length: k + 1 }, (_, j) =>
          sxExpand(
            sxMul(
              sxNum(-1),
              sxPow(T, sxNum(2)),
              sxAdd(
                old[j] === undefined ? SX_ZERO : differentiateSx(old[j], t),
                old[j - 1] ?? SX_ZERO
              )
            )
          )
        )
      );
    }
    const old = c.map(back);
    c = c.map((_, j) => sxSimplify(sxAdd(...old.map((v, k) => sxMul(v, power[k][j] ?? SX_ZERO)))));
    g = sxSimplify(back(g));
  } else {
    const move = (e: Sx): Sx => sxReplaceSymbol(e, x, sxAdd(T, at));
    c = c.map(move);
    g = move(g);
  }
  const { terms, extra } = frobenius(c, g, t, n);
  const shown = terms.map((list) => list.filter((q) => within(q.e, n)));
  const local = far ? sxPow(sxSym(x), sxNum(-1)) : sxSub(sxSym(x), at);
  const rest = extra.filter((q) => within(q.e, n));
  if (problem.conditions.length > 0) {
    const values = singularConditions(problem, at, terms, extra);
    return show(
      sxSimplify(
        sxExpand(
          sxAdd(...shown.map((q, k) => sxMul(values[k], sumTerms(q, local))), sumTerms(rest, local))
        )
      )
    );
  }
  const complex = shown.map((q) => q.some((v) => sxHas(v.e, 'i')));
  let seen = 0;
  const parts = shown.map((q, k) => {
    if (!complex[k]) return sxMul(constant(k + 1), sumTerms(q, local));
    // The two members of a conjugate pair give the real and the imaginary part.
    const part = seen++ % 2 === 0 ? 're' : 'im';
    return sxMul(constant(k + 1), realTerms(part === 're' ? q : shown[k - 1], local, part));
  });
  const text = show(sxAdd(...parts, sumTerms(rest, local)));
  return typeof functions === 'string' ? text : [text];
}
