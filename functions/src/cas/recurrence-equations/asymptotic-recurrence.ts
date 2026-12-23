/**
 * Asymptotic solutions of linear recurrences (Wolfram `AsymptoticRSolveValue`), from the formal
 * series of Birkhoff and Trjitzinsky.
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
  sxMul,
  sxNum,
  sxPow,
  sxSub,
  sxReplaceSymbol,
  sxSym,
} from '../exact-expression/sx.js';
import { printSx, sxIsZero } from '../exact-expression/sx-text.js';
import { sxCoefficients, sxNumerDenom, sxSimplify } from '../exact-expression/sx-rational.js';
import { polynomialRadicals } from '../equation-solving/polynomial-radicals.js';
import { readRecurrence, shiftName } from './recurrence-text.js';

const CALLER = 'AsymptoticRSolveValue';

/** A series in `t = n^(-1/p)`: `c[k]*t^k`, truncated. */
type Series = Sx[];

const multiply = (a: Series, b: Series): Series =>
  a.map((_, k) => sxExpand(sxAdd(...a.slice(0, k + 1).map((v, j) => sxMul(v, b[k - j])))));

const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** `(1 + i/n)^s` as a series in `t`. */
function shiftSeries(i: number, s: Sx, p: number, length: number): Series {
  const out: Series = Array.from({ length }, () => SX_ZERO);
  let c: Sx = SX_ONE;
  for (let m = 0; m * p < length; m++) {
    out[m * p] = c;
    c = sxMul(c, sxNum(i), sxSub(s, sxNum(m)), sxNum(1, m + 1));
  }
  return out;
}

/** The ratio `a(n+1)/a(n) = n^slope*sum r[k]*n^(-k/p)`. */
interface Ratio {
  readonly slope: { num: number; den: number };
  readonly p: number;
  readonly r: Series;
}

/** `sum p_j(n)*rho(n)*...*rho(n + j - 1)` divided by its largest power, as a series in `t`. */
function residual(
  coefficients: ReadonlyArray<readonly Sx[]>,
  slope: Ratio['slope'],
  p: number,
  r: Series
): Series {
  const length = r.length;
  const s = sxNum(slope.num, slope.den);
  // The power of n of term j, in units of 1/p.
  const tops = coefficients.map((c, j) =>
    c.length === 0 ? -Infinity : (c.length - 1) * p + (j * slope.num * p) / slope.den
  );
  const top = Math.max(...tops);
  const sum: Series = Array.from({ length }, () => SX_ZERO);
  let product: Series = Array.from({ length }, (_, k) => (k === 0 ? SX_ONE : SX_ZERO));
  coefficients.forEach((c, j) => {
    if (j > 0) {
      // rho(n + j - 1)/n^slope
      const moved: Series = Array.from({ length }, () => SX_ZERO);
      r.forEach((v, k) => {
        if (sxIsZero(v)) return;
        shiftSeries(j - 1, sxSub(s, sxNum(k, p)), p, length).forEach((w, m) => {
          if (k + m < length) moved[k + m] = sxAdd(moved[k + m], sxMul(v, w));
        });
      });
      product = multiply(product, moved.map(sxExpand));
    }
    c.forEach((v, m) => {
      const offset = top - (m * p + (j * slope.num * p) / slope.den);
      product.forEach((w, k) => {
        if (offset + k < length) sum[offset + k] = sxAdd(sum[offset + k], sxMul(v, w));
      });
    });
  });
  return sum.map(sxExpand);
}

const rootsOf = (poly: readonly Sx[], what: string): Array<{ value: Sx; mult: number }> => {
  const found = polynomialRadicals(poly);
  if (found.unresolved.length > 0) {
    throw new RangeError(`${CALLER}: ${what} has roots without a radical form`);
  }
  return found.roots.map((q) => ({ value: sxSimplify(q.value), mult: q.mult }));
};

/**
 * Extend a ratio with the known coefficients `head` to `length` coefficients. Each new coefficient
 * is a root of the first part of the residual that holds it; several roots make branches.
 * Null means that no series in this power of `n` exists.
 */
function extend(
  coefficients: ReadonlyArray<readonly Sx[]>,
  slope: Ratio['slope'],
  p: number,
  head: Series,
  length: number,
  mult: number
): Series[] | null {
  if (head.length === length) return [head];
  const k = head.length;
  const u = 'r_next_';
  const width = length + mult * p + 2;
  const r: Series = Array.from({ length: width }, (_, m) =>
    m < k ? head[m] : m === k ? sxSym(u) : SX_ZERO
  );
  for (const e of residual(coefficients, slope, p, r)) {
    const v = sxSimplify(e);
    if (sxIsZero(v)) continue;
    if (!sxHas(v, u)) return null;
    const poly = sxCoefficients(sxNumerDenom(v).num, u);
    if (poly === null) return null;
    const out: Series[] = [];
    for (const q of rootsOf(poly, 'a coefficient equation')) {
      const more = extend(coefficients, slope, p, [...head, q.value], length, mult);
      if (more === null) return null;
      out.push(...more);
    }
    return out;
  }
  return extend(coefficients, slope, p, [...head, SX_ZERO], length, mult);
}

const B2 = [
  /* @__PURE__ */ sxNum(1, 12),
  /* @__PURE__ */ sxNum(-1, 720),
  /* @__PURE__ */ sxNum(1, 30240),
  /* @__PURE__ */ sxNum(-1, 1209600),
  /* @__PURE__ */ sxNum(1, 47900160),
];

/**
 * The sequence with a given ratio: `gamma(n)^slope*L^n*exp(...)*n^theta*(1 + ...)`, with terms to
 * `n^(-order)`.
 */
function sequenceOf({ slope, p, r }: Ratio, n: Sx, order: number): Sx {
  const length = r.length;
  // log(rho/(n^slope*r0)) = sum l[k]*t^k
  const u = r.map((v, k) => (k === 0 ? SX_ZERO : sxSimplify(sxDiv(v, r[0]))));
  const l: Series = Array.from({ length }, () => SX_ZERO);
  for (let k = 1; k < length; k++) {
    // k*u_k = sum_(j=1..k) j*l_j*u_(k-j), with u_0 = 1
    let v = sxMul(sxNum(k), u[k]);
    for (let j = 1; j < k; j++) v = sxSub(v, sxMul(sxNum(j), l[j], u[k - j]));
    l[k] = sxSimplify(sxExpand(sxDiv(v, sxNum(k))));
  }
  // The antidifference of n^(-s): n^(1-s)/(1-s) - n^(-s)/2 + sum B_2m/(2m)!*D^(2m-1) n^(-s).
  const powers: Sx[] = [];
  const small: Series = Array.from({ length }, () => SX_ZERO);
  let theta: Sx = SX_ZERO;
  const put = (k: number, c: Sx): void => {
    // c*n^(-k/p)
    if (k < 0) powers.push(sxMul(c, sxPow(n, sxNum(-k, p))));
    else if (k > 0 && k < length) small[k] = sxAdd(small[k], c);
  };
  l.forEach((c, k) => {
    if (k === 0 || sxIsZero(c)) return;
    if (k === p) theta = c;
    else put(k - p, sxDiv(c, sxNum(p - k, p)));
    put(k, sxMul(sxNum(-1, 2), c));
    let falling: Sx = sxMul(c, sxNum(-k, p));
    B2.forEach((b, m) => {
      const d = 2 * m + 1;
      put(k + d * p, sxMul(b, falling));
      falling = sxMul(falling, sxSub(sxNum(-k, p), sxNum(d)), sxSub(sxNum(-k, p), sxNum(d + 1)));
    });
  });
  // exp(sum small_k*t^k)
  const keep = Math.min(order * p + 1, length);
  const e: Series = [SX_ONE];
  for (let k = 1; k < keep; k++) {
    let v: Sx = SX_ZERO;
    for (let j = 1; j <= k; j++) v = sxAdd(v, sxMul(sxNum(j, k), small[j], e[k - j]));
    e.push(sxSimplify(sxExpand(v)));
  }
  return sxMul(
    sxPow(sxCall('gamma', n), sxNum(slope.num, slope.den)),
    sxPow(r[0], n),
    powers.length === 0 ? SX_ONE : sxCall('exp', sxAdd(...powers.map(sxSimplify))),
    sxPow(n, sxSimplify(theta)),
    sxAdd(...e.map((c, k) => sxMul(c, sxPow(n, sxNum(-k, p)))))
  );
}

/**
 * Asymptotic expansions for large `n` of the solutions of a linear homogeneous recurrence with
 * polynomial coefficients (Wolfram `AsymptoticRSolveValue`).
 *
 * Each solution has the form `gamma(n)^m*L^n*exp(...)*n^t*(1 + c1/n + ...)`. The constants
 * `C1, C2, ...` belong to one solution each; start values cannot fix them, because the values of
 * a sequence for small `n` do not give the constants of its expansion in closed form.
 *
 * @param equation - The recurrence, such as `a(n+2) = a(n+1) + a(n)/n`
 * @param func - The sequence name
 * @param range - `[index, Infinity, order]`: the relative expansions stop at `index^(-order)`
 * @returns The sum of the expansions as text
 * @throws RangeError for a nonlinear or inhomogeneous equation, and when two solutions differ
 *   only by a factor `log(n)`
 *
 * @example
 * AsymptoticRSolveValue('(n+1)*a(n+1) = (4*n+2)*a(n)', 'a', ['n', Infinity, 2]);
 * // => 'C1*(-1/(8*n) + 1/(128*n^2) + 1)*2^(2*n)/sqrt(n)'
 */
export function AsymptoticRSolveValue(
  equation: string,
  func: string,
  range: readonly [string, number, number]
): string {
  if (!Array.isArray(range) || range.length !== 3) {
    throw new TypeError(`${CALLER}: the range must be [index, Infinity, order]`);
  }
  const [index, place, order] = range as [string, number, number];
  if (place !== Infinity) throw new RangeError(`${CALLER}: the expansion point must be Infinity`);
  if (!Number.isInteger(order) || order < 0 || order > 12) {
    throw new RangeError(`${CALLER}: the order must be an integer from 0 to 12`);
  }
  const problem = readRecurrence(equation, func, index, CALLER);
  if (problem.start.length > 0) {
    throw new RangeError(`${CALLER}: start values do not fix the constants of an expansion`);
  }
  const [a] = problem.names;
  const top = problem.orders[0];
  let rest = sxNumerDenom(problem.equations[0]).num;
  const c: Sx[][] = [];
  for (let j = 0; j <= top; j++) {
    const q = sxCoefficients(rest, shiftName(a, j));
    if (q === null || q.length > 2) throw new RangeError(`${CALLER}: the recurrence is not linear`);
    const slope = sxIsZero(q[1] ?? SX_ZERO) ? [] : sxCoefficients(q[1], problem.variable);
    if (slope === null || slope.some((v) => /_s\d+_/.test(printSx(v)))) {
      throw new RangeError(`${CALLER}: the coefficients must be polynomials in ${index}`);
    }
    c.push(slope);
    rest = q[0];
  }
  if (!sxIsZero(rest)) throw new RangeError(`${CALLER}: the recurrence must be homogeneous`);
  if (top === 0) throw new RangeError(`${CALLER}: the equation holds one shift only`);
  // The upper hull of the points (j, degree of coefficient j) gives the growth rates.
  const points = c.flatMap((v, j) => (v.length === 0 ? [] : [{ j, d: v.length - 1 }]));
  if (points[0].j !== 0) throw new RangeError(`${CALLER}: the coefficient of ${a}(n) is zero`);
  const n = sxSym(problem.variable, true);
  const out: Sx[] = [];
  for (let at = 0; at < points.length - 1;) {
    let best = at + 1;
    const slopeOf = (k: number): number =>
      (points[at].d - points[k].d) / (points[k].j - points[at].j);
    for (let k = at + 2; k < points.length; k++) if (slopeOf(k) <= slopeOf(best)) best = k;
    const run = points[best].j - points[at].j;
    const rise = points[at].d - points[best].d;
    const g = gcd(rise, run) || 1;
    const slope = { num: rise / g, den: run / g };
    const poly = Array.from({ length: run + 1 }, (_, k) => {
      const j = points[at].j + k;
      const d = points[at].d - (k * rise) / run;
      return Number.isInteger(d) ? (c[j][d] ?? SX_ZERO) : SX_ZERO;
    });
    for (const { value, mult } of rootsOf(poly, 'the characteristic polynomial')) {
      let found: Series[] | null = null;
      let p = slope.den;
      for (const extra of mult === 1 ? [1] : [1, mult]) {
        p = slope.den * extra;
        found = extend(c, slope, p, [value], (order + 1) * p + 1, mult);
        if (found !== null) break;
      }
      const distinct = new Map((found ?? []).map((s) => [s.map((v) => v.key).join('|'), s]));
      if (distinct.size !== mult) {
        throw new RangeError(
          `${CALLER}: two solutions differ by a factor log(${index}), which is not supported`
        );
      }
      for (const r of distinct.values()) out.push(sequenceOf({ slope, p, r }, n, order));
    }
    at = best;
  }
  const plain = out.map((e) => sxReplaceSymbol(e, problem.variable, sxSym(problem.variable)));
  return printSx(sxAdd(...plain.map((e, k) => sxMul(sxSym(`C${k + 1}`), e))));
}
