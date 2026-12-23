/**
 * Unions of real intervals with exact end points, and the solution set of one inequality in one
 * variable (#1619).
 *
 * @packageDocumentation
 */
import {
  exCommonFactor,
  exCompile,
  exPolyCoeffs,
  exSimplify,
  exValue,
} from '../calculus-kernel/ex-calculus.js';
import { exSolve } from '../calculus-kernel/ex-invert.js';
import { exText } from '../calculus-kernel/ex-text.js';
import {
  EX_PI,
  exAdd,
  exHas,
  exMul,
  exRat,
  exSym,
  exWalk,
  type Ex,
} from '../calculus-kernel/ex.js';

/** A real number with its exact form, or with the text of its double value. */
export interface RealPoint {
  readonly v: number;
  readonly at: Ex | null;
}

/** An interval; `null` stands for an infinite end. */
export interface SetInterval {
  readonly lo: RealPoint | null;
  readonly hi: RealPoint | null;
  readonly loClosed: boolean;
  readonly hiClosed: boolean;
}

/** A relation of an expression to 0. */
export type ZeroRelation = '>' | '>=' | '!=' | '<' | '<=' | '==';

/** `g REL 0`. */
export interface Condition {
  readonly g: Ex;
  readonly rel: ZeroRelation;
}

/** The range of `x` that is searched for roots. */
export interface SearchWindow {
  readonly lo: number;
  readonly hi: number;
  /** The period of the functions, when the window is one period. */
  readonly period: Ex | null;
}

/** The whole line. */
export const REAL_LINE: SearchWindow = { lo: -Infinity, hi: Infinity, period: null };

const TOL = 1e-9;

/** True when two doubles agree to rounding. */
export function close(a: number, b: number): boolean {
  return Math.abs(a - b) <= TOL * Math.max(1, Math.abs(a), Math.abs(b));
}

/** The text of a point: exact, or the shortest decimal of its double value. */
export function pointText(p: RealPoint): string {
  return p.at ? exText(p.at) : String(p.v);
}

/** The relation as a test of a double. */
export function holds(v: number, rel: ZeroRelation): boolean {
  switch (rel) {
    case '>':
      return v > 0;
    case '>=':
      return v >= 0;
    case '<':
      return v < 0;
    case '<=':
      return v <= 0;
    case '==':
      return v === 0;
    case '!=':
      return v !== 0 && !Number.isNaN(v);
  }
}

/** True when `e` has a call of one of `names` with `x` in it. */
export function hasCall(e: Ex, names: readonly string[], x: string): boolean {
  let found = false;
  exWalk(e, (n) => {
    if (n.k === 'fn' && names.includes(n.name) && exHas(n, x)) found = true;
  });
  return found;
}

/** True when `e` has `sin`, `cos` or `tan` of something with `x`. */
export function hasWave(e: Ex, x: string): boolean {
  return hasCall(e, ['sin', 'cos', 'tan'], x);
}

/** Sample points of a window: dense in the middle, and out to 1e6 on the line. */
export function gridOf(w: SearchWindow): number[] {
  const out: number[] = [];
  if (Number.isFinite(w.lo) && Number.isFinite(w.hi)) {
    for (let i = 0; i <= 4000; i++) out.push(w.lo + ((w.hi - w.lo) * i) / 4000);
    return out;
  }
  for (let i = -3000; i <= 3000; i++) {
    // Off the integers and the simple fractions, where functions have their zeros
    const t = (i + 0.137) / 3000;
    const v = 12 * t + 1e6 * t ** 15;
    if (v > w.lo && v < w.hi) out.push(v);
  }
  return out;
}

/**
 * The real zeros of `g` in a window, in increasing order; null when their number is not finite
 * there or `g` cannot be evaluated.
 */
export function zerosInWindow(g: Ex, x: string, w: SearchWindow): RealPoint[] | null {
  if (!exHas(g, x)) return [];
  if (!Number.isFinite(w.hi - w.lo) && hasWave(g, x)) return null;
  let f: (v: readonly number[]) => number;
  try {
    f = exCompile(g, [x]);
  } catch {
    return null;
  }
  const found: RealPoint[] = [];
  const add = (p: RealPoint): void => {
    if (p.v < w.lo - TOL || p.v > w.hi + TOL || found.some((q) => close(p.v, q.v))) return;
    found.push(p);
  };
  const forms = new Map([g, exCommonFactor(g), exSimplify(g)].map((e) => [e.key, e]));
  for (const r of [...forms.values()].flatMap((e) => exSolve(e, x))) {
    const v = exValue(r);
    if (v === null || !Number.isFinite(v)) continue;
    const size = Math.max(Math.abs(f([v * (1 + 1e-4) + 1e-4])), 1e-12);
    const at0 = f([v]);
    if (!(Math.abs(at0) <= 1e-6 * size || Math.abs(at0) < 1e-13)) continue;
    if (w.period === null) add({ v, at: r });
    else shifts(r, v, w, add);
  }
  // Zeros that the closed forms miss: sign changes on the grid
  const grid = gridOf(w);
  const values = grid.map((t) => f([t]));
  let [t0, v0] = [grid[0], values[0]];
  for (let i = 1; i < grid.length; i++) {
    const [t, v] = [grid[i], values[i]];
    // A stretch of zeros is underflow, as for exp(-x^2) far out.
    if (v === 0 && v0 !== 0 && values[i + 1] !== 0) add({ v: t, at: null });
    else if (v * v0 < 0 && Number.isFinite(v) && Number.isFinite(v0)) {
      const r = bisect(f, t0, t);
      if (r !== null) add({ v: r, at: null });
    }
    [t0, v0] = [t, v];
  }
  // An even zero of a polynomial has no sign change: its derivative shows it
  const c = exPolyCoeffs(g, x);
  if (c !== null && c.length > 3) {
    const d = exAdd(...c.slice(1).map((k, i) => exMul(k, exRat(i + 1), powerOf(x, i))));
    for (const r of zerosInWindow(d, x, w) ?? []) {
      const scale = c.reduce((s, k, i) => s + Math.abs((exValue(k) ?? NaN) * r.v ** i), 0);
      if (Math.abs(f([r.v])) <= 1e-12 * scale) add(r);
    }
  }
  return found.sort((p, q) => p.v - q.v);
}

function powerOf(x: string, n: number): Ex {
  return exMul(...Array.from({ length: n }, () => exSym(x)));
}

/** `r + k*period` inside the window. */
function shifts(r: Ex, v: number, w: SearchWindow, add: (p: RealPoint) => void): void {
  const period = w.period;
  if (period === null) return;
  // Fractions of the period: sin(3x) has zeros at multiples of pi/3 inside 2*pi.
  const P = exValue(period) ?? NaN;
  const first = Math.ceil((w.lo - TOL - v) / P);
  for (let k = first; v + k * P <= w.hi + TOL; k++) {
    add({ v: v + k * P, at: exSimplify(exAdd(r, exMul(exRat(k), period))) });
  }
}

function bisect(f: (v: readonly number[]) => number, a: number, b: number): number | null {
  let [lo, hi] = [a, b];
  const s = Math.sign(f([lo]));
  const start = Math.max(Math.abs(f([lo])), Math.abs(f([hi])));
  for (let i = 0; i < 200 && hi - lo > 0; i++) {
    const m = (lo + hi) / 2;
    if (m === lo || m === hi) break;
    const v = f([m]);
    if (v === 0) return m;
    if (Math.sign(v) === s) lo = m;
    else hi = m;
  }
  // A pole changes the sign as well, but the values grow there.
  return Math.abs(f([lo])) <= start ? (lo + hi) / 2 : null;
}

/** The points where `g` can jump or is not defined: zeros of divisors, logarithms, and so on. */
export function breakExpressions(g: Ex, x: string): Ex[] {
  const out = new Map<string, Ex>();
  exWalk(g, (n) => {
    if (!exHas(n, x)) return;
    if (n.k === 'pow' && !(n.exp.k === 'num' && n.exp.d === 1n && n.exp.n > 0n)) {
      out.set(n.base.key, n.base);
    } else if (n.k === 'fn') {
      const u = n.args[n.args.length - 1];
      if (n.name === 'tan')
        out.set(`cos${u.key}`, { k: 'fn', name: 'cos', args: [u], key: `cos[${u.key}]` });
      else if (n.name !== 'sin' && n.name !== 'cos' && n.name !== 'exp') out.set(u.key, u);
    }
  });
  return [...out.values()].filter((e) => exHas(e, x));
}

/** The part of the window where `g REL 0` holds, or null when the zeros are not a finite list. */
export function solveCondition(c: Condition, x: string, w: SearchWindow): SetInterval[] | null {
  // 1/gamma has infinitely many zeros
  if (hasCall(c.g, ['gamma'], x)) return null;
  const points: RealPoint[] = [];
  for (const g of [c.g, ...breakExpressions(c.g, x)]) {
    const zeros = zerosInWindow(g, x, w);
    if (zeros === null) return null;
    for (const z of zeros) if (!points.some((p) => close(p.v, z.v))) points.push(z);
  }
  points.sort((p, q) => p.v - q.v);
  let f: (v: readonly number[]) => number;
  try {
    f = exCompile(c.g, [x]);
  } catch {
    return null;
  }
  const zeros = zerosInWindow(c.g, x, w) ?? [];
  const pointHolds = (p: RealPoint): boolean => {
    if (zeros.some((z) => close(z.v, p.v))) return holds(0, c.rel);
    return holds(f([p.v]), c.rel);
  };
  return fromCells(points, w, (v) => holds(f([v]), c.rel), pointHolds);
}

/** The union of the open cells between `points` and of the points where the tests hold. */
export function fromCells(
  points: readonly RealPoint[],
  w: SearchWindow,
  cell: (v: number) => boolean,
  point: (p: RealPoint) => boolean
): SetInterval[] {
  const ends: (RealPoint | null)[] = [
    Number.isFinite(w.lo) ? { v: w.lo, at: null } : null,
    ...points.filter((p) => p.v > w.lo && p.v < w.hi),
    Number.isFinite(w.hi) ? { v: w.hi, at: null } : null,
  ];
  const out: SetInterval[] = [];
  let open: { lo: RealPoint | null; loClosed: boolean } | null = null;
  for (let i = 0; i + 1 < ends.length; i++) {
    const [lo, hi] = [ends[i], ends[i + 1]];
    const inside = cell(sampleBetween(lo, hi));
    const loIn = lo !== null && (i === 0 ? inside : point(lo));
    if (open !== null && !(loIn && inside)) {
      out.push({ ...open, hi: lo, hiClosed: loIn });
      open = null;
      if (inside) open = { lo, loClosed: false };
    } else if (open === null) {
      if (inside) open = { lo, loClosed: loIn };
      else if (loIn && i > 0 && lo) out.push({ lo, hi: lo, loClosed: true, hiClosed: true });
    }
  }
  const last = ends[ends.length - 1];
  if (open !== null) out.push({ ...open, hi: last, hiClosed: last !== null });
  return out;
}

/** A point strictly between two ends. */
export function sampleBetween(lo: RealPoint | null, hi: RealPoint | null): number {
  if (lo && hi) return lo.v + 0.4871 * (hi.v - lo.v);
  if (lo) return lo.v + 1.137;
  if (hi) return hi.v - 1.137;
  return 0.137;
}

/** The intersection of two unions. */
export function intersectSets(a: readonly SetInterval[], b: readonly SetInterval[]): SetInterval[] {
  const out: SetInterval[] = [];
  for (const p of a) {
    for (const q of b) {
      const [lo, loClosed] = later(p, q);
      const [hi, hiClosed] = earlier(p, q);
      if (lo && hi) {
        if (close(lo.v, hi.v)) {
          if (loClosed && hiClosed) out.push({ lo, hi: lo, loClosed, hiClosed });
          continue;
        }
        if (lo.v > hi.v) continue;
      }
      out.push({ lo, hi, loClosed, hiClosed });
    }
  }
  return out.sort((p, q) => (p.lo?.v ?? -Infinity) - (q.lo?.v ?? -Infinity));
}

function later(p: SetInterval, q: SetInterval): [RealPoint | null, boolean] {
  if (!p.lo) return [q.lo, q.loClosed];
  if (!q.lo) return [p.lo, p.loClosed];
  if (close(p.lo.v, q.lo.v)) return [p.lo.at ? p.lo : q.lo, p.loClosed && q.loClosed];
  return p.lo.v > q.lo.v ? [p.lo, p.loClosed] : [q.lo, q.loClosed];
}

function earlier(p: SetInterval, q: SetInterval): [RealPoint | null, boolean] {
  if (!p.hi) return [q.hi, q.hiClosed];
  if (!q.hi) return [p.hi, p.hiClosed];
  if (close(p.hi.v, q.hi.v)) return [p.hi.at ? p.hi : q.hi, p.hiClosed && q.hiClosed];
  return p.hi.v < q.hi.v ? [p.hi, p.hiClosed] : [q.hi, q.hiClosed];
}

/** Join intervals that overlap or touch. */
export function mergeSets(set: readonly SetInterval[]): SetInterval[] {
  const sorted = [...set].sort((p, q) => (p.lo?.v ?? -Infinity) - (q.lo?.v ?? -Infinity));
  const out: SetInterval[] = [];
  for (const s of sorted) {
    const last = out[out.length - 1];
    const touches =
      last &&
      (!last.hi ||
        !s.lo ||
        (close(s.lo.v, last.hi.v) ? last.hiClosed || s.loClosed : s.lo.v < last.hi.v));
    if (!touches) {
      out.push(s);
      continue;
    }
    const sameLo = last.lo && s.lo && close(last.lo.v, s.lo.v);
    const base = { ...last, loClosed: sameLo ? last.loClosed || s.loClosed : last.loClosed };
    if (!base.hi || !s.hi) out[out.length - 1] = { ...base, hi: null, hiClosed: false };
    else if (close(base.hi.v, s.hi.v)) {
      out[out.length - 1] = { ...base, hiClosed: base.hiClosed || s.hiClosed };
    } else if (s.hi.v > base.hi.v) {
      out[out.length - 1] = { ...base, hi: s.hi, hiClosed: s.hiClosed };
    } else out[out.length - 1] = base;
  }
  return out;
}

/** The set as a condition on `name`: `'x >= 1'`, `'x < 0 || x > 2'`, `'true'`, `'false'`. */
export function setText(set: readonly SetInterval[], name: string): string {
  if (set.length === 0) return 'false';
  // The line without a few points
  const [first, last] = [set[0], set[set.length - 1]];
  const gaps = set.slice(1).map((s, i) => {
    const before = set[i];
    return before.hi && s.lo && close(before.hi.v, s.lo.v) ? before.hi : null;
  });
  if (!first.lo && !last.hi && gaps.every((g) => g !== null)) {
    if (set.length === 1) return 'true';
    return gaps.map((g) => `${name} != ${g ? pointText(g) : ''}`).join(' && ');
  }
  const parts = set.map((s) => {
    if (s.lo && s.hi && s.lo.v === s.hi.v) return `${name} == ${pointText(s.lo)}`;
    if (!s.lo && !s.hi) return 'true';
    if (!s.lo && s.hi) return `${name} ${s.hiClosed ? '<=' : '<'} ${pointText(s.hi)}`;
    if (s.lo && !s.hi) return `${name} ${s.loClosed ? '>=' : '>'} ${pointText(s.lo)}`;
    const lo = s.lo ? pointText(s.lo) : '';
    const hi = s.hi ? pointText(s.hi) : '';
    return `${lo} ${s.loClosed ? '<=' : '<'} ${name} && ${name} ${s.hiClosed ? '<=' : '<'} ${hi}`;
  });
  if (parts.length === 1) return parts[0];
  return parts.map((p) => (p.includes('&&') ? `(${p})` : p)).join(' || ');
}

/** One period of `sin`. */
export const FULL_TURN: Ex = /* @__PURE__ */ exMul(/* @__PURE__ */ exRat(2), EX_PI);
