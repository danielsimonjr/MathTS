/**
 * Appell hypergeometric functions `F1`, `F2`, `F3`, `F4` of two variables (DLMF chapter 16).
 *
 * Near the origin the double series is summed. Outside, the function is continued along the ray
 * `t (x, y)`, `0 < t <= 1`: there it satisfies a linear differential system
 * `D(t) V'(t) = N(t) V(t)` with polynomial `D` and `N` (from the partial differential equations of
 * DLMF 16.14), which is solved by its Taylor series in steps of a fraction of the distance to the
 * nearest zero of `D`.
 *
 * A singular point of the system on the ray (for example `x > 1` in `F1`) is passed below the real
 * axis. This is the value at `x - i0`, `y - i0`, as for the branch cut of `hyp2f1`.
 *
 * @packageDocumentation
 */
import { Complex } from '@danielsimonjr/mathts-core';
import {
  cxAbs,
  cxAdd,
  cxDiv,
  cxInv,
  cxMul,
  cxScale,
  cxSqrt,
  cxSub,
  type Cx,
} from '@danielsimonjr/mathts-core/special';
import { hyp2f1 } from './hypergeometric.js';
import { realArgument } from '../broadcast-kernel.js';
import { cxArgument, fromCx, isFiniteCx } from '../scalar-or-complex.js';

/** A number or a Complex. */
type Scalar = number | Complex;
/** Ascending coefficients of a polynomial in `t`. */
type Poly = readonly Cx[];

const ZERO: Cx = { re: 0, im: 0 };
const ONE: Cx = { re: 1, im: 0 };
/** Ratio of the terms up to which the double series is summed without a continuation. */
const DIRECT_SIZE = 0.35;
/** Points of the mean over a circle of a quarter of the radius of convergence: error 4^-32. */
const CIRCLE_POINTS = 32;

function polyAdd(...terms: readonly Poly[]): Poly {
  const out: Cx[] = [];
  for (const p of terms) p.forEach((c, i) => (out[i] = cxAdd(out[i] ?? ZERO, c)));
  return out;
}

function polyMul(p: Poly, q: Poly): Poly {
  const out = new Array<Cx>(Math.max(0, p.length + q.length - 1)).fill(ZERO);
  p.forEach((a, i) => q.forEach((b, j) => (out[i + j] = cxAdd(out[i + j], cxMul(a, b)))));
  return out;
}

function polyScale(p: Poly, s: number): Poly {
  return p.map((c) => cxScale(c, s));
}

/** The constant polynomial `v`. */
function constant(v: number): Poly {
  return [{ re: v, im: 0 }];
}

/** The coefficients of `p(at + s)` in `s`. */
function polyShift(p: Poly, at: Cx): Cx[] {
  const out = [...p];
  for (let i = 0; i < out.length; i++) {
    for (let j = out.length - 2; j >= i; j--) out[j] = cxAdd(out[j], cxMul(at, out[j + 1]));
  }
  return out;
}

/** A row of the system: one polynomial for each entry of `V`. */
type Row = readonly Poly[];

function rowAdd(...rows: readonly Row[]): Row {
  return rows[0].map((_, i) => polyAdd(...rows.map((r) => r[i])));
}

function rowMul(row: Row, p: Poly): Row {
  return row.map((q) => polyMul(q, p));
}

function rowScale(row: Row, s: number): Row {
  return row.map((q) => polyScale(q, s));
}

/** The row that selects entry `i` of a vector with 4 entries. */
function unit(i: number): Row {
  return [0, 1, 2, 3].map((j) => (i === j ? constant(1) : []));
}

/** `D(t) t dV/dt = N(t) V`, with the points where the function can be singular. */
interface RaySystem {
  /** `D(t)`, without the factor `t`. */
  denominator: Poly;
  /** The rows of `N(t)`. */
  rows: readonly Row[];
  /** The zeros of `D`. */
  singular: readonly Cx[];
  /** The zeros of `D` where this solution is regular, so any path around them is valid. */
  removable?: readonly Cx[];
  /** `V` at a small `t`, from the double series. */
  start: (t: number) => Cx[];
  /** A `t` where the double series converges fast. */
  t0: number;
}

/** One Taylor step of the system from `at` to `to`. */
function taylorStep(system: RaySystem, value: readonly Cx[], at: Cx, to: Cx): Cx[] {
  const h = cxSub(to, at);
  const d = polyShift(polyMul(system.denominator, [ZERO, ONE]), at);
  const n = system.rows.map((row) => row.map((p) => polyShift(p, at)));
  const inverse = cxInv(d[0]);
  const size = value.length;
  const coefficients: (readonly Cx[])[] = [value];
  const sum = [...value];
  let power: Cx = ONE;
  let small = 0;
  for (let k = 0; k < 400 && small < 2; k++) {
    const next: Cx[] = [];
    for (let i = 0; i < size; i++) {
      let right = ZERO;
      for (let j = 0; j < size; j++) {
        const p = n[i][j];
        for (let m = 0; m < p.length && m <= k; m++) {
          right = cxAdd(right, cxMul(p[m], coefficients[k - m][j]));
        }
      }
      for (let m = 1; m < d.length && m <= k; m++) {
        right = cxSub(right, cxScale(cxMul(d[m], coefficients[k + 1 - m][i]), k + 1 - m));
      }
      next.push(cxScale(cxMul(right, inverse), 1 / (k + 1)));
    }
    coefficients.push(next);
    power = cxMul(power, h);
    let tiny = true;
    for (let i = 0; i < size; i++) {
      const term = cxMul(next[i], power);
      sum[i] = cxAdd(sum[i], term);
      if (cxAbs(term) > 1e-17 * cxAbs(sum[i])) tiny = false;
    }
    small = tiny ? small + 1 : 0;
  }
  return sum;
}

/**
 * The first entry of `V` at `t = 1`, and whether the path left the real axis. A singular point at
 * `t = 1` itself is a RangeError.
 */
function continueRay(name: string, system: RaySystem): { value: Cx; detour: boolean } {
  const { t0, removable = [] } = system;
  const singular = [...system.singular, ...removable];
  let value = system.start(t0);
  let at: Cx = { re: t0, im: 0 };
  if (system.singular.some((s) => cxAbs(cxSub(s, ONE)) < 1e-14)) {
    throw new RangeError(`${name}: the point (x, y) lies on the singular locus of the function`);
  }
  // A regular point where D(1) is nearly 0: the mean over a circle around t = 1 is the value.
  const toEnd = Math.min(1 - t0, ...system.singular.map((s) => cxAbs(cxSub(s, ONE))));
  const mean = removable.some((s) => cxAbs(cxSub(s, ONE)) < 0.05 * toEnd);
  const end: Cx = { re: mean ? 1 - 0.25 * toEnd : 1, im: 0 };
  const onPath = [
    ...system.singular.filter((s) => Math.abs(s.im) < 1e-13 * s.re),
    ...removable.filter((s) => Math.abs(s.im) < 0.05 * s.re),
  ]
    .filter((s) => s.re > 0 && s.re < end.re)
    .map((s) => s.re)
    .sort((a, b) => a - b)
    .filter((s, i, all) => i === 0 || s - all[i - 1] > 1e-13 * s);
  const waypoints: Cx[] = [];
  for (const s of onPath) {
    const others = singular.map((o) => cxAbs({ re: o.re - s, im: o.im })).filter((d) => d > 1e-13);
    const r = 0.5 * Math.min(s, end.re - s, ...others);
    waypoints.push({ re: s - r, im: 0 }, { re: s, im: -r }, { re: s + r, im: 0 });
  }
  waypoints.push(end);
  const advance = (target: Cx): void => {
    for (let guard = 0; guard < 5000; guard++) {
      const rest = cxSub(target, at);
      const distance = cxAbs(rest);
      if (distance === 0) break;
      const from = at;
      const radius = Math.min(cxAbs(at), ...singular.map((s) => cxAbs(cxSub(s, from))));
      const to =
        distance <= 0.45 * radius ? target : cxAdd(at, cxScale(rest, (0.4 * radius) / distance));
      value = taylorStep(system, value, at, to);
      at = to;
    }
  };
  waypoints.forEach(advance);
  const detour = system.singular.some((s) => onPath.includes(s.re));
  if (!mean) return { value: value[0], detour };
  let sum = value[0];
  for (let i = 1; i < CIRCLE_POINTS; i++) {
    const angle = Math.PI + (2 * Math.PI * i) / CIRCLE_POINTS;
    const r = 0.25 * toEnd;
    advance({ re: 1 + r * Math.cos(angle), im: r * Math.sin(angle) });
    sum = cxAdd(sum, value[0]);
  }
  return { value: cxScale(sum, 1 / CIRCLE_POINTS), detour };
}

/** The factors of the double series that depend on `m + n`, on `m` and on `n`. */
interface SeriesFactors {
  /** `c(m + n + 1) / c(m + n)`. */
  total: (N: number) => number;
  /** The same for the factor in `m`, with its `1 / (m + 1)`. */
  first: (m: number) => number;
  /** The same for the factor in `n`. */
  second: (n: number) => number;
}

/** `[F, x F_x, y F_y, x y F_xy]` by the double series, summed over `m + n = N`. */
function doubleSeries(f: SeriesFactors, x: Cx, y: Cx, maxTotal: number): Cx[] {
  const sum = [ONE, ZERO, ZERO, ZERO];
  // The terms with m + n = N, indexed by m.
  let terms: Cx[] = [ONE];
  let small = 0;
  for (let N = 0; N < maxTotal && small < 3; N++) {
    const total = f.total(N);
    const next = terms.map((term, m) => cxScale(cxMul(term, y), total * f.second(N - m)));
    next.push(cxScale(cxMul(terms[N], x), total * f.first(N)));
    terms = next;
    let size = 0;
    for (const [m, term] of terms.entries()) {
      const n = N + 1 - m;
      size += cxAbs(term) * (1 + m * n + N);
      for (const [i, weight] of [1, m, n, m * n].entries()) {
        sum[i] = cxAdd(sum[i], cxScale(term, weight));
      }
    }
    small = size <= 1e-18 * cxAbs(sum[0]) ? small + 1 : 0;
  }
  return sum;
}

/** `m` when `v = -m` is a non-positive integer, else Infinity: the degree of a polynomial. */
function terminates(...values: number[]): number {
  return Math.min(...values.map((v) => (Number.isInteger(v) && v <= 0 ? -v : Infinity)));
}

/**
 * Checked arguments: finite real parameters, `x`, `y`, and the lower parameters. With a NaN
 * parameter the point is NaN, which `direct` turns into a NaN result.
 */
function appellArguments(
  name: string,
  parameters: Readonly<Record<string, unknown>>,
  lower: readonly string[],
  x: unknown,
  y: unknown
): { x: Cx; y: Cx; real: boolean } {
  let undefinedParameter = false;
  for (const [label, value] of Object.entries(parameters)) {
    const v = realArgument(name, label, value);
    if (Number.isNaN(v)) {
      undefinedParameter = true;
      continue;
    }
    if (!Number.isFinite(v)) throw new RangeError(`${name}: ${label} must be finite, got ${v}`);
    if (lower.includes(label) && Number.isInteger(v) && v <= 0) {
      throw new RangeError(`${name}: ${label} must not be a non-positive integer, got ${v}`);
    }
  }
  const point = { x: cxArgument(name, 'x', x), y: cxArgument(name, 'y', y) };
  if (undefinedParameter) point.x = { re: NaN, im: NaN };
  return { ...point, real: typeof x === 'number' && typeof y === 'number' };
}

/** The zeros of `1 - t p` for the given `p`, without the ones at infinity. */
function reciprocals(...values: readonly Cx[]): Cx[] {
  return values.filter((v) => cxAbs(v) > 0).map(cxInv);
}

/**
 * The value when no continuation is necessary: a polynomial of the given `degree`, a point where
 * the series converges fast (`size` is the ratio of its terms), or NaN for an infinite argument.
 */
function direct(
  degree: number,
  factors: SeriesFactors,
  x: Cx,
  y: Cx,
  size: number
): Cx | undefined {
  if (!isFiniteCx(x) || !isFiniteCx(y)) return { re: NaN, im: NaN };
  if (Number.isFinite(degree)) return doubleSeries(factors, x, y, degree)[0];
  return size <= DIRECT_SIZE ? doubleSeries(factors, x, y, 2000)[0] : undefined;
}

/** `F1` on the line `x = 1`: `2F1(a, b1; c; 1) 2F1(a, b2; c - b1; y)`. */
function appellF1AtOne(a: number, b1: number, b2: number, c: number, y: Cx, real: boolean): Scalar {
  if (!(c - a - b1 > 0)) {
    throw new RangeError('AppellF1: at x = 1 or y = 1 the function is infinite for these values');
  }
  const first = cxArgument('AppellF1', 'x', hyp2f1(a, b1, c, 1));
  const second = hyp2f1(a, b2, c - b1, real ? y.re : new Complex(y.re, y.im));
  const value = cxMul(first, cxArgument('AppellF1', 'y', second));
  return fromCx(value, real && typeof second === 'number');
}

/**
 * Appell function `F1(a; b1, b2; c; x, y)
 * = sum (a)_(m+n) (b1)_m (b2)_n / ((c)_(m+n) m! n!) x^m y^n` (Mathematica
 * `AppellF1[a, b1, b2, c, x, y]`, DLMF 16.13.1).
 *
 * The parameters are real. The result is a number for real `x, y` below 1; for a real argument
 * above 1 it is the Complex value at `x - i0`, `y - i0`.
 *
 * @throws RangeError for `c = 0, -1, -2, ...`, and where the function is infinite at `x = 1` or
 *   `y = 1`
 *
 * @example
 * AppellF1(1, 2, 3, 5, 0.25, 0.5) // 1.9...
 */
export function AppellF1(
  a: number,
  b1: number,
  b2: number,
  c: number,
  x: Scalar,
  y: Scalar
): Scalar {
  const point = appellArguments('AppellF1', { a, b1, b2, c }, ['c'], x, y);
  const { x: X, y: Y, real } = point;
  const degree = Math.min(terminates(a), terminates(b1) + terminates(b2));
  if (!Number.isFinite(degree)) {
    if (X.re === 1 && X.im === 0) return appellF1AtOne(a, b1, b2, c, Y, real);
    if (Y.re === 1 && Y.im === 0) return appellF1AtOne(a, b2, b1, c, X, real);
  }
  const factors: SeriesFactors = {
    total: (N) => (a + N) / (c + N),
    first: (m) => (b1 + m) / (m + 1),
    second: (n) => (b2 + n) / (n + 1),
  };
  const size = Math.max(cxAbs(X), cxAbs(Y));
  const simple = direct(degree, factors, X, Y, size);
  if (simple) return fromCx(simple, real);
  // g(t) = F1(t x, t y) satisfies, with T = t d/dt,
  // T (T+c-1)(T+c-2) g = t (T+c-1)(T+a)(s T + p) g - t^2 q (T+a+1)(T+a)(T+b1+b2) g,
  // s = x + y, p = b1 x + b2 y, q = x y. V = [g, T g, T^2 g].
  const s = cxAdd(X, Y);
  const p = cxAdd(cxScale(X, b1), cxScale(Y, b2));
  const q = cxMul(X, Y);
  const e1 = c - 1 + a;
  const e0 = (c - 1) * a;
  const b = b1 + b2;
  const denominator: Poly = [ONE, cxScale(s, -1), q];
  const last: Row = [
    [ZERO, cxScale(p, e0), cxScale(q, -(a + 1) * a * b)],
    [
      { re: -(c - 1) * (c - 2), im: 0 },
      cxAdd(cxScale(s, e0), cxScale(p, e1)),
      cxScale(q, -((a + 1) * a + (2 * a + 1) * b)),
    ],
    [{ re: -(2 * c - 3), im: 0 }, cxAdd(cxScale(s, e1), p), cxScale(q, -(2 * a + 1 + b))],
  ];
  const { value, detour } = continueRay('AppellF1', {
    denominator,
    rows: [[[], denominator, []], [[], [], denominator], last],
    singular: reciprocals(X, Y),
    t0: 0.3 / size,
    start: (t) => {
      // T^2 g: the double series of x F_x + y F_y once more, from the terms of equal degree.
      const u = cxScale(X, t);
      const v = cxScale(Y, t);
      const sums = [ONE, ZERO, ZERO];
      // q_N: the coefficients of (1 - u)^-b1 (1 - v)^-b2
      let previous = ZERO;
      let current = ONE;
      let common = 1;
      for (let N = 0; N < 400; N++) {
        const step = cxAdd(cxScale(cxAdd(u, v), N), cxAdd(cxScale(u, b1), cxScale(v, b2)));
        const lag = cxScale(cxMul(cxMul(u, v), previous), N - 1 + b);
        const next = cxScale(cxSub(cxMul(step, current), lag), 1 / (N + 1));
        previous = current;
        current = next;
        common *= (a + N) / (c + N);
        const term = cxScale(current, common);
        for (let i = 0; i < 3; i++) sums[i] = cxAdd(sums[i], cxScale(term, (N + 1) ** i));
        if (N > 60 && cxAbs(term) * N * N < 1e-18 * cxAbs(sums[0])) break;
      }
      return sums;
    },
  });
  return fromCx(value, real && !detour);
}

/** The rows of the system that `F2` and `F3` share: `T F` and the ones with `x^2 F_xx`. */
function systemRows(denominator: Poly, xx: Row, yy: Row, last: Row): readonly Row[] {
  return [
    rowMul(rowAdd(unit(1), unit(2)), denominator),
    rowAdd(xx, rowMul(unit(3), denominator)),
    rowAdd(yy, rowMul(unit(3), denominator)),
    last,
  ];
}

/**
 * Appell function `F2(a; b1, b2; c1, c2; x, y)
 * = sum (a)_(m+n) (b1)_m (b2)_n / ((c1)_m (c2)_n m! n!) x^m y^n` (Mathematica
 * `AppellF2[a, b1, b2, c1, c2, x, y]`, DLMF 16.13.2).
 *
 * The parameters are real. The series converges for `|x| + |y| < 1`; elsewhere the result is the
 * analytic continuation along the ray from the origin, below the real axis past a singular point.
 *
 * @throws RangeError for `c1` or `c2` in `0, -1, -2, ...`, and on the singular lines `x = 1`,
 *   `y = 1` and `x + y = 1`
 *
 * @example
 * AppellF2(1, 2, 3, 4, 5, 0.25, 0.5)
 */
export function AppellF2(
  a: number,
  b1: number,
  b2: number,
  c1: number,
  c2: number,
  x: Scalar,
  y: Scalar
): Scalar {
  const point = appellArguments('AppellF2', { a, b1, b2, c1, c2 }, ['c1', 'c2'], x, y);
  const { x: X, y: Y, real } = point;
  const factors: SeriesFactors = {
    total: (N) => a + N,
    first: (m) => (b1 + m) / ((c1 + m) * (m + 1)),
    second: (n) => (b2 + n) / ((c2 + n) * (n + 1)),
  };
  const degree = Math.min(terminates(a), terminates(b1) + terminates(b2));
  const size = cxAbs(X) + cxAbs(Y);
  const simple = direct(degree, factors, X, Y, size);
  if (simple) return fromCx(simple, real);
  const tx: Poly = [ZERO, X];
  const ty: Poly = [ZERO, Y];
  const dx: Poly = [ONE, cxScale(X, -1)];
  const dy: Poly = [ONE, cxScale(Y, -1)];
  const dxy: Poly = [ONE, cxScale(cxAdd(X, Y), -1)];
  const denominator = polyMul(polyMul(dx, dy), dxy);
  // (1 - x) x^2 F_xx-type row, for theta_x^2 F and theta_y^2 F
  const second = (i: 1 | 2, t: Poly, b: number, c: number): Row =>
    rowAdd(
      rowScale(unit(i), 1 - c),
      rowMul(
        rowAdd(
          unit(3),
          rowScale(unit(i), a + b),
          rowScale(unit(3 - i), b),
          rowScale(unit(0), a * b)
        ),
        t
      )
    );
  const xx = rowMul(second(1, tx, b1, c1), polyMul(dy, dxy));
  const yy = rowMul(second(2, ty, b2, c2), polyMul(dx, dxy));
  // T theta_x theta_y F = (R1 + R2) / (1 - x - y)
  const r = (i: 1 | 2, t: Poly, b: number, c: number, other: Row): Row =>
    rowAdd(
      rowMul(rowScale(unit(3), 1 - c), polyMul(dx, dy)),
      rowMul(
        rowAdd(rowScale(unit(3), a + b), rowScale(unit(3 - i), a * b)),
        polyMul(t, polyMul(dx, dy))
      ),
      rowScale(rowMul(other, t), b)
    );
  const last = rowAdd(
    r(1, tx, b1, c1, rowMul(second(2, ty, b2, c2), dx)),
    r(2, ty, b2, c2, rowMul(second(1, tx, b1, c1), dy))
  );
  const { value, detour } = continueRay('AppellF2', {
    denominator,
    rows: systemRows(denominator, xx, yy, last),
    singular: reciprocals(X, Y, cxAdd(X, Y)),
    t0: 0.3 / size,
    start: (t) => doubleSeries(factors, cxScale(X, t), cxScale(Y, t), 2000),
  });
  return fromCx(value, real && !detour);
}

/**
 * Appell function `F3(a1, a2; b1, b2; c; x, y)
 * = sum (a1)_m (a2)_n (b1)_m (b2)_n / ((c)_(m+n) m! n!) x^m y^n` (Mathematica
 * `AppellF3[a1, a2, b1, b2, c, x, y]`, DLMF 16.13.3).
 *
 * The parameters are real. The series converges for `|x|, |y| < 1`; elsewhere the result is the
 * analytic continuation along the ray from the origin, below the real axis past a singular point.
 *
 * @throws RangeError for `c = 0, -1, -2, ...`, and on `x = 1`, `y = 1`, and `x + y = x y` for an
 *   argument above 1
 *
 * @example
 * AppellF3(1, 2, 3, 4, 5, 0.25, 0.5)
 */
export function AppellF3(
  a1: number,
  a2: number,
  b1: number,
  b2: number,
  c: number,
  x: Scalar,
  y: Scalar
): Scalar {
  const point = appellArguments('AppellF3', { a1, a2, b1, b2, c }, ['c'], x, y);
  const { x: X, y: Y, real } = point;
  const factors: SeriesFactors = {
    total: (N) => 1 / (c + N),
    first: (m) => ((a1 + m) * (b1 + m)) / (m + 1),
    second: (n) => ((a2 + n) * (b2 + n)) / (n + 1),
  };
  const degree = terminates(a1, b1) + terminates(a2, b2);
  const size = Math.max(cxAbs(X), cxAbs(Y));
  const simple = direct(degree, factors, X, Y, size);
  if (simple) return fromCx(simple, real);
  const tx: Poly = [ZERO, X];
  const ty: Poly = [ZERO, Y];
  const dx: Poly = [ONE, cxScale(X, -1)];
  const dy: Poly = [ONE, cxScale(Y, -1)];
  const s = cxAdd(X, Y);
  const q = cxMul(X, Y);
  // (x + y - x y) / t
  const dxy: Poly = [s, cxScale(q, -1)];
  const denominator = polyMul(polyMul(dx, dy), dxy);
  const second = (i: 1 | 2, t: Poly, a: number, b: number): Row =>
    rowAdd(
      rowScale(unit(3), -1),
      rowScale(unit(i), 1 - c),
      rowMul(rowAdd(rowScale(unit(i), a + b), rowScale(unit(0), a * b)), t)
    );
  const xx = rowMul(second(1, tx, a1, b1), polyMul(dy, dxy));
  const yy = rowMul(second(2, ty, a2, b2), polyMul(dx, dxy));
  // T theta_x theta_y F = (y R1 + x R2) / (x + y - x y)
  const r = (other: 1 | 2, t: Poly, a: number, b: number): Row =>
    rowAdd(
      rowScale(unit(3), 1 - c),
      rowMul(rowAdd(rowScale(unit(3), a + b), rowScale(unit(other), a * b)), t)
    );
  const last = rowMul(
    rowAdd(rowMul(r(2, tx, a1, b1), [Y]), rowMul(r(1, ty, a2, b2), [X])),
    polyMul(dx, dy)
  );
  // F3 is analytic in x and y outside the cuts [1, inf), also on the curve x + y = x y.
  const beyond = [X, Y].some((z) => z.im === 0 && z.re > 1);
  const curve = cxAbs(q) > 0 && cxAbs(s) > 0 ? [cxDiv(s, q)] : [];
  const { value, detour } = continueRay('AppellF3', {
    denominator,
    rows: systemRows(denominator, xx, yy, last),
    singular: [...reciprocals(X, Y), ...(beyond ? curve : [])],
    removable: beyond ? [] : curve,
    t0: 0.3 / size,
    start: (t) => doubleSeries(factors, cxScale(X, t), cxScale(Y, t), 2000),
  });
  return fromCx(value, real && !detour);
}

/**
 * Appell function `F4(a, b; c1, c2; x, y)
 * = sum (a)_(m+n) (b)_(m+n) / ((c1)_m (c2)_n m! n!) x^m y^n` (Mathematica
 * `AppellF4[a, b, c1, c2, x, y]`, DLMF 16.13.4).
 *
 * The parameters are real. The series converges for `sqrt|x| + sqrt|y| < 1`; elsewhere the result
 * is the analytic continuation along the ray from the origin, below the real axis past a singular
 * point.
 *
 * @throws RangeError for `c1` or `c2` in `0, -1, -2, ...`, and on the singular curve
 *   `(1 - x - y)^2 = 4 x y`
 *
 * @example
 * AppellF4(1, 2, 3, 4, 0.1, 0.2)
 */
export function AppellF4(
  a: number,
  b: number,
  c1: number,
  c2: number,
  x: Scalar,
  y: Scalar
): Scalar {
  const point = appellArguments('AppellF4', { a, b, c1, c2 }, ['c1', 'c2'], x, y);
  const { x: X, y: Y, real } = point;
  const factors: SeriesFactors = {
    total: (N) => (a + N) * (b + N),
    first: (m) => 1 / ((c1 + m) * (m + 1)),
    second: (n) => 1 / ((c2 + n) * (n + 1)),
  };
  const size = (Math.sqrt(cxAbs(X)) + Math.sqrt(cxAbs(Y))) ** 2;
  const simple = direct(terminates(a, b), factors, X, Y, size);
  if (simple) return fromCx(simple, real);
  const tx: Poly = [ZERO, X];
  const ty: Poly = [ZERO, Y];
  const w: Poly = [ONE, cxScale(cxAdd(X, Y), -1)];
  const denominator = polyAdd(polyMul(w, w), polyScale(polyMul(tx, ty), -4));
  // V = [F, theta_x F, theta_y F, S] with S = (T + a)(T + b) F
  const s = unit(3);
  const mixed = rowScale(
    rowAdd(
      rowMul(s, w),
      rowScale(unit(1), c1 - 1 - a - b),
      rowScale(unit(2), c2 - 1 - a - b),
      rowScale(unit(0), -a * b)
    ),
    0.5
  );
  const xx = rowAdd(rowMul(s, tx), rowScale(unit(1), 1 - c1));
  const yy = rowAdd(rowMul(s, ty), rowScale(unit(2), 1 - c2));
  const u1 = rowAdd(
    rowScale(mixed, 2 * (c1 - 1) + c2 - 1 - a - b),
    rowScale(rowMul(s, tx), -1),
    rowScale(xx, c1 - 1 - a - b),
    rowScale(unit(1), -a * b)
  );
  const u2 = rowAdd(
    rowScale(mixed, 2 * (c2 - 1) + c1 - 1 - a - b),
    rowScale(rowMul(s, ty), -1),
    rowScale(yy, c2 - 1 - a - b),
    rowScale(unit(2), -a * b)
  );
  const last = rowScale(
    rowAdd(rowMul(u1, polyAdd(w, polyScale(ty, 2))), rowMul(u2, polyAdd(w, polyScale(tx, 2)))),
    -1
  );
  // The zeros of D: t = 1 / (sqrt x +- sqrt y)^2
  const root = cxScale(cxSqrt(cxMul(X, Y)), 2);
  const sum = cxAdd(X, Y);
  const { value, detour } = continueRay('AppellF4', {
    denominator,
    rows: [
      rowMul(rowAdd(unit(1), unit(2)), denominator),
      rowMul(rowAdd(xx, mixed), denominator),
      rowMul(rowAdd(yy, mixed), denominator),
      last,
    ],
    singular: reciprocals(cxAdd(sum, root), cxSub(sum, root)),
    t0: 0.3 / size,
    start: (t) => {
      const [f, fx, fy, fxy] = doubleSeries(factors, cxScale(X, t), cxScale(Y, t), 2000);
      // S from theta_x theta_y F = (S (1 - x - y) + (c1-1-a-b) F_x + (c2-1-a-b) F_y - a b F) / 2
      const w = cxSub(ONE, cxScale(cxAdd(X, Y), t));
      const right = cxAdd(
        cxAdd(cxScale(fxy, 2), cxScale(f, a * b)),
        cxAdd(cxScale(fx, a + b + 1 - c1), cxScale(fy, a + b + 1 - c2))
      );
      return [f, fx, fy, cxDiv(right, w)];
    },
  });
  return fromCx(value, real && !detour);
}
