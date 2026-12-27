/**
 * Sequences as sums of polynomials times powers on ranges of the index.
 *
 * @packageDocumentation
 */

import {
  SX_HALF,
  SX_I,
  SX_ONE,
  SX_ZERO,
  type Sx,
  sxAdd,
  sxCall,
  sxExpand,
  sxFreeSymbols,
  sxHas,
  sxInteger,
  sxMapChildren,
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxReplaceKeys,
  sxSub,
  sxSym,
  sxDiv,
} from '../exact-expression/sx.js';
import { evaluateSx, printSx, sxIsZero, sxValueAt } from '../exact-expression/sx-text.js';
import {
  POLAR_ONE,
  polarPower,
  type PolarSx,
  polarSx,
  splitParts,
} from '../exact-expression/sx-polar.js';
import { sxCancel, sxCoefficients, sxSimplify } from '../exact-expression/sx-rational.js';

/** A complex number `[re, im]`. */
export type Pair = readonly [Sx, Sx];

const PAIR_ZERO: Pair = [SX_ZERO, SX_ZERO];
const add = (a: Pair, b: Pair): Pair => [sxAdd(a[0], b[0]), sxAdd(a[1], b[1])];
const mul = (a: Pair, b: Pair): Pair => [
  sxSub(sxMul(a[0], b[0]), sxMul(a[1], b[1])),
  sxAdd(sxMul(a[0], b[1]), sxMul(a[1], b[0])),
];
const scale = (a: Pair, k: Sx): Pair => [sxMul(a[0], k), sxMul(a[1], k)];
const inverse = (a: Pair): Pair => {
  if (sxIsZero(a[1])) return [sxPow(a[0], sxNum(-1)), SX_ZERO];
  const size = sxAdd(sxPow(a[0], sxNum(2)), sxPow(a[1], sxNum(2)));
  return [sxDiv(a[0], size), sxNeg(sxDiv(a[1], size))];
};
const tidy = (a: Pair): Pair => [sxCancel(a[0]), sxCancel(a[1])];
const real = (e: Sx): Pair => [e, SX_ZERO];

/** `P(n)*b^n` for `lo <= n <= hi`; a null end is infinite. */
export interface SequencePiece {
  /** Ascending coefficients. */
  readonly poly: readonly Pair[];
  readonly base: PolarSx;
  readonly lo: number | null;
  readonly hi: number | null;
}

/** One value of a sequence at a fixed index. */
export interface SequencePoint {
  readonly at: number;
  readonly value: Pair;
}

/** A sequence on all integers. */
export interface SequenceForm {
  readonly pieces: SequencePiece[];
  readonly points: SequencePoint[];
}

const STEP = new Set(['UnitStep', 'unitStep']);
const DELTA = new Set(['DiscreteDelta', 'discreteDelta', 'kroneckerDelta']);

/** Read `slope*n + offset`, or null. */
function line(e: Sx, n: string): { slope: Sx; offset: Sx } | null {
  const c = sxCoefficients(e, n);
  if (c === null || c.length > 2) return null;
  return { slope: c[1] ?? SX_ZERO, offset: c[0] };
}

/** The first call of `abs` that holds `n`. */
function findAbs(e: Sx, n: string): Sx | null {
  if (!sxHas(e, n)) return null;
  if (e.kind === 'call' && e.fn === 'abs') return e;
  let found: Sx | null = null;
  sxMapChildren(e, (c) => {
    found ??= findAbs(c, n);
    return c;
  });
  return found;
}

/** Read a sequence in `n`. Trigonometric factors become powers with an angle. */
export function readSequence(e: Sx, n: string, caller: string): SequenceForm {
  const cannot = (what: string): RangeError =>
    new RangeError(`${caller}: ${what} is not a polynomial times powers of the index ${n}`);
  const modulus = findAbs(e, n);
  if (modulus !== null && modulus.kind === 'call') {
    const u = modulus.args[0];
    const at = line(u, n);
    const slope = at === null ? null : sxInteger(at.slope);
    const offset = at === null ? null : sxInteger(at.offset);
    if (slope === null || offset === null || Math.abs(slope) !== 1) throw cannot(printSx(modulus));
    const up = slope === 1 ? u : sxNeg(u);
    const swap = (v: Sx): Sx => sxReplaceKeys(e, new Map([[modulus.key, v]]));
    const right = readSequence(sxMul(swap(up), sxCall('UnitStep', up)), n, caller);
    const left = readSequence(
      sxMul(swap(sxNeg(up)), sxCall('UnitStep', sxSub(sxNeg(up), SX_ONE))),
      n,
      caller
    );
    return { pieces: [...right.pieces, ...left.pieces], points: [...right.points, ...left.points] };
  }
  const pieces: SequencePiece[] = [];
  const points: SequencePoint[] = [];
  const wide = sxExpand(e);
  for (const term of wide.kind === 'add' ? wide.terms : [wide]) {
    if (sxIsZero(term)) continue;
    let lo: number | null = null;
    let hi: number | null = null;
    let at: number | null = null;
    let empty = false;
    let rest: Sx = SX_ONE;
    // Products of cosines and sines become sums of powers.
    let waves: Array<{ c: Pair; base: PolarSx }> = [{ c: real(SX_ONE), base: POLAR_ONE }];
    const times = (list: Array<{ c: Pair; base: PolarSx }>): void => {
      waves = waves.flatMap((a) =>
        list.map((b) => ({
          c: mul(a.c, b.c),
          base: { size: sxMul(a.base.size, b.base.size), angle: sxAdd(a.base.angle, b.base.angle) },
        }))
      );
    };
    const factor = (f: Sx): void => {
      if (!sxHas(f, n)) {
        rest = sxMul(rest, f);
        return;
      }
      if (f.kind === 'call' && STEP.has(f.fn) && f.args.length === 1) {
        const l = line(f.args[0], n);
        const slope = l === null || sxFreeSymbols(l.slope).size > 0 ? 0 : evaluateSx(l.slope).re;
        if (l === null || slope === 0 || sxFreeSymbols(l.offset).size > 0) throw cannot(printSx(f));
        const edge = -evaluateSx(l.offset).re / slope;
        if (slope > 0) lo = Math.max(lo ?? -Infinity, Math.ceil(edge - 1e-12));
        else hi = Math.min(hi ?? Infinity, Math.floor(edge + 1e-12));
        return;
      }
      if (f.kind === 'call' && DELTA.has(f.fn)) {
        const u = f.args.length === 2 ? sxSub(f.args[0], f.args[1]) : f.args[0];
        const l = line(u, n);
        const p =
          l === null || sxIsZero(l.slope) ? null : sxInteger(sxNeg(sxDiv(l.offset, l.slope)));
        if (p === null) throw cannot(printSx(f));
        if (at !== null && at !== p) empty = true;
        at = p;
        return;
      }
      if (f.kind === 'pow' && sxHas(f.exp, n) && !sxHas(f.base, n)) {
        const l = line(f.exp, n);
        if (l === null) throw cannot(printSx(f));
        rest = sxMul(rest, sxPow(f.base, l.offset));
        times([{ c: real(SX_ONE), base: polarSx(sxPow(f.base, l.slope)) }]);
        return;
      }
      if (f.kind === 'pow' && sxInteger(f.exp) !== null && f.base.kind === 'call') {
        const k = sxInteger(f.exp) ?? 0;
        if (k > 0) {
          for (let j = 0; j < k; j++) factor(f.base);
          return;
        }
      }
      if (f.kind === 'call' && f.fn === 'exp') {
        const l = line(f.args[0], n);
        if (l === null) throw cannot(printSx(f));
        const [re, im] = splitParts(l.slope);
        rest = sxMul(rest, sxCall('exp', l.offset));
        times([{ c: real(SX_ONE), base: { size: sxCall('exp', re), angle: im } }]);
        return;
      }
      if (f.kind === 'call' && (f.fn === 'sin' || f.fn === 'cos')) {
        const l = line(f.args[0], n);
        if (l === null) throw cannot(printSx(f));
        const c = sxCall('cos', l.offset);
        const s = sxCall('sin', l.offset);
        // cos(u) = (e^(iu) + e^(-iu))/2, sin(u) = (e^(iu) - e^(-iu))/(2i)
        const up: Pair = f.fn === 'cos' ? [c, s] : [s, sxNeg(c)];
        const down: Pair = f.fn === 'cos' ? [c, sxNeg(s)] : [s, c];
        times([
          { c: scale(up, SX_HALF), base: { size: SX_ONE, angle: l.slope } },
          { c: scale(down, SX_HALF), base: { size: SX_ONE, angle: sxNeg(l.slope) } },
        ]);
        return;
      }
      rest = sxMul(rest, f);
    };
    for (const f of term.kind === 'mul' ? term.factors : [term]) factor(f);
    if (at !== null) {
      const p: number = at;
      if (empty || (lo !== null && p < lo) || (hi !== null && p > hi)) continue;
      const plain = sxValueAt(rest, n, sxNum(p));
      if (plain === null) throw cannot(printSx(term));
      let value: Pair = PAIR_ZERO;
      for (const w of waves) {
        value = add(value, mul(w.c, powerAt(w.base, p)));
      }
      points.push({ at: p, value: mul(value, splitParts(plain)) });
      continue;
    }
    const poly = sxCoefficients(rest, n);
    if (poly === null) throw cannot(printSx(term));
    if (lo !== null && hi !== null && hi < lo) continue;
    for (const w of waves) {
      pieces.push({ poly: poly.map((v) => mul(w.c, splitParts(v))), base: w.base, lo, hi });
    }
  }
  return { pieces, points };
}

const powerAt = (base: PolarSx, k: number): Pair => polarPower(base, sxNum(k));

const isUnit = (b: PolarSx): boolean =>
  sxIsZero(sxSub(b.size, SX_ONE)) && sxIsZero(sxSub(sxCall('cos', b.angle), SX_ONE));

/**
 * The polynomial `Q` with `b*Q(k + 1) - Q(k) = P(k)`, so that `Q(k)*b^k` is the antidifference of
 * `P(k)*b^k`.
 */
export function antidifference(poly: readonly Pair[], b: Pair, unit: boolean): Pair[] {
  const d = poly.length - 1 + (unit ? 1 : 0);
  const q: Pair[] = Array.from({ length: d + 1 }, () => PAIR_ZERO);
  const binomial = (n: number, k: number): number => {
    let c = 1;
    for (let j = 1; j <= k; j++) c = (c * (n - j + 1)) / j;
    return c;
  };
  for (let j = poly.length - 1; j >= 0; j--) {
    let rest = poly[j];
    for (let i = j + (unit ? 2 : 1); i <= d; i++) {
      const v = scale(q[i], sxNum(-binomial(i, j)));
      rest = add(rest, unit ? v : mul(b, v));
    }
    if (unit) q[j + 1] = tidy(scale(rest, sxNum(1, j + 1)));
    else q[j] = tidy(mul(rest, inverse(tidy(add(b, real(sxNum(-1)))))));
  }
  return q;
}

export const polyAt = (poly: readonly Pair[], x: Sx): Pair =>
  poly.reduceRight<Pair>((s, c) => add(scale(s, x), c), PAIR_ZERO);

/** Split at 0 when both ends are infinite, so that each piece has a finite end. */
const halves = (p: SequencePiece): SequencePiece[] =>
  p.lo === null && p.hi === null
    ? [
        { ...p, lo: 0 },
        { ...p, hi: -1 },
      ]
    : [p];

/** One part of a result: an expression in `m` for `lo <= m <= hi`. */
interface ResultPart {
  readonly lo: number | null;
  readonly hi: number | null;
  readonly e: Sx;
}

const sizeOf = (b: PolarSx): number | null =>
  sxFreeSymbols(b.size).size > 0 ? null : Math.abs(evaluateSx(b.size).re);

/** `sum_k f(k)*g(m - k)`; the parts cover ranges of `m`. */
function convolvePieces(f: SequencePiece, g: SequencePiece, m: Sx, caller: string): ResultPart[] {
  if (f.lo === null && g.lo !== null) return convolvePieces(g, f, m, caller);
  if (f.lo !== null && f.hi !== null) {
    // Write a finite range as a difference of two ranges that end on the same side as g.
    const whole = { ...f, ...(g.lo === null ? { lo: null } : { hi: null }) };
    const extra =
      g.lo === null ? { ...f, lo: null, hi: f.lo - 1 } : { ...f, lo: f.hi + 1, hi: null };
    return [
      ...convolvePieces(whole, g, m, caller),
      ...convolvePieces(extra, g, m, caller).map((p) => ({ ...p, e: sxNeg(p.e) })),
    ];
  }
  if (g.lo !== null && g.hi !== null) return convolvePieces(g, f, m, caller);
  // P1(k)*P2(m - k) as a polynomial in k.
  const shifted: Pair[] = Array.from({ length: g.poly.length }, () => PAIR_ZERO);
  g.poly.forEach((c, j) => {
    let binomial = 1;
    for (let i = 0; i <= j; i++) {
      const v = sxMul(sxNum(i % 2 === 0 ? binomial : -binomial), sxPow(m, sxNum(j - i)));
      shifted[i] = add(shifted[i], scale(c, v));
      binomial = (binomial * (j - i)) / (i + 1);
    }
  });
  const poly: Pair[] = Array.from({ length: f.poly.length + g.poly.length - 1 }, () => PAIR_ZERO);
  f.poly.forEach((a, i) =>
    shifted.forEach((b, j) => {
      poly[i + j] = add(poly[i + j], mul(a, b));
    })
  );
  const ratio: PolarSx = {
    size: sxCancel(sxDiv(f.base.size, g.base.size)),
    angle: sxSimplify(sxSub(f.base.angle, g.base.angle)),
  };
  const unit = isUnit(ratio);
  const q = antidifference(poly, powerAt(ratio, 1), unit);
  // T(k) = Q(k)*ratio^k, times g.base^m. Powers are joined to keep f.base^m and g.base^m apart.
  const own = polarPower(g.base, m);
  const fixed = (k: number): Pair => mul(mul(polyAt(q, sxNum(k)), powerAt(ratio, k)), own);
  const moving = (shift: number): Pair => {
    // k = m + shift: ratio^(m + shift)*g.base^m = f.base^m*ratio^shift
    const at = polyAt(q, sxAdd(m, sxNum(shift)));
    return mul(mul(at, powerAt(ratio, shift)), polarPower(unit ? g.base : f.base, m));
  };
  const size = sizeOf(ratio);
  if (f.lo !== null && g.lo !== null) {
    const e = sxSub(moving(1 - g.lo)[0], fixed(f.lo)[0]);
    return [{ lo: f.lo + g.lo, hi: null, e }];
  }
  if (f.lo === null && g.lo === null) {
    const [top, last] = [f.hi ?? 0, g.hi ?? 0];
    return [{ lo: null, hi: top + last, e: sxSub(fixed(top + 1)[0], moving(-last)[0]) }];
  }
  // f from f.lo up, g up to g.hi: k from max(f.lo, m - g.hi) to infinity.
  if (unit || (size !== null && size >= 1)) {
    throw new RangeError(`${caller}: the sum diverges`);
  }
  const lo = f.lo ?? 0;
  const top = g.hi ?? 0;
  return [
    { lo: null, hi: lo + top, e: sxNeg(fixed(lo)[0]) },
    { lo: lo + top + 1, hi: null, e: sxNeg(moving(-top)[0]) },
  ];
}

const stepText = (m: Sx, { lo, hi }: { lo: number | null; hi: number | null }): Sx =>
  sxMul(
    lo === null ? SX_ONE : sxCall('UnitStep', sxSub(m, sxNum(lo))),
    hi === null ? SX_ONE : sxCall('UnitStep', sxSub(sxNum(hi), m))
  );

/** Add parts with the same range and multiply each sum by its unit step. */
function joinParts(parts: readonly ResultPart[], m: Sx, start: number | null): Sx {
  const groups = new Map<string, { lo: number | null; hi: number | null; e: Sx[] }>();
  for (const p of parts) {
    const lo = start !== null && (p.lo === null || p.lo <= start) ? null : p.lo;
    if (start !== null && p.hi !== null && p.hi < start) continue;
    const key = `${lo}|${p.hi}`;
    const old = groups.get(key) ?? { lo, hi: p.hi, e: [] };
    old.e.push(p.e);
    groups.set(key, old);
  }
  const sums = [...groups.values()].map((p) => ({ ...p, e: sxSimplify(sxAdd(...p.e)) }));
  // u(m - a)*f + u(a - 1 - m)*f = f
  const left = sums.find((p) => p.lo === null && p.hi !== null);
  const right = sums.find((p) => p.hi === null && p.lo === (left?.hi ?? NaN) + 1);
  if (sums.length === 2 && left && right && sxIsZero(sxSub(left.e, right.e))) return left.e;
  return sxAdd(...sums.map((p) => sxMul(p.e, stepText(m, p))));
}

/** The convolution of two sequences as an expression in `m`. */
export function convolveSequences(
  f: SequenceForm,
  g: SequenceForm,
  m: Sx,
  unilateral: boolean,
  caller: string
): Sx {
  const cut = (s: SequenceForm): SequenceForm =>
    unilateral
      ? {
          pieces: s.pieces
            .filter((p) => p.hi === null || p.hi >= 0)
            .map((p) => ({ ...p, lo: Math.max(p.lo ?? 0, 0) })),
          points: s.points.filter((p) => p.at >= 0),
        }
      : s;
  const [a, b] = [cut(f), cut(g)];
  const parts: ResultPart[] = [];
  for (const p of a.pieces.flatMap(halves)) {
    for (const q of b.pieces.flatMap(halves)) parts.push(...convolvePieces(p, q, m, caller));
  }
  const shift = (points: readonly SequencePoint[], pieces: readonly SequencePiece[]): void => {
    for (const d of points) {
      for (const p of pieces) {
        const u = sxSub(m, sxNum(d.at));
        const v = mul(mul(polyAt(p.poly, u), polarPower(p.base, u)), d.value);
        parts.push({
          lo: p.lo === null ? null : p.lo + d.at,
          hi: p.hi === null ? null : p.hi + d.at,
          e: v[0],
        });
      }
    }
  };
  shift(a.points, b.pieces);
  shift(b.points, a.pieces);
  const deltas = new Map<number, Sx>();
  for (const p of a.points) {
    for (const q of b.points) {
      const at = p.at + q.at;
      deltas.set(at, sxAdd(deltas.get(at) ?? SX_ZERO, mul(p.value, q.value)[0]));
    }
  }
  return sxAdd(
    joinParts(parts, m, unilateral ? 0 : null),
    ...[...deltas].map(([at, v]) =>
      sxMul(sxSimplify(v), sxCall('DiscreteDelta', sxSub(m, sxNum(at))))
    )
  );
}

/** A z-transform with the ring `inner < |z| < outer` where the sum converges. */
export interface ZForm {
  readonly e: Sx;
  readonly inner: Sx;
  /** Null for infinity. */
  readonly outer: Sx | null;
}

/** `sum f(n)*z^(-n)` over all integers. */
export function transformSequence(f: SequenceForm, z: string, caller: string): ZForm {
  const Z = sxSym(z);
  const sum: Sx[] = f.points.map((p) =>
    sxMul(sxAdd(p.value[0], sxMul(SX_I, p.value[1])), sxPow(Z, sxNum(-p.at)))
  );
  const inner: Sx[] = [];
  const outer: Sx[] = [];
  const over = sxPow(Z, sxNum(-1));
  for (const p of f.pieces.flatMap(halves)) {
    const [c, s] = powerAt(p.base, 1);
    const x: Pair = [sxMul(c, over), sxMul(s, over)];
    const q = antidifference(p.poly, x, false);
    const T = (k: number): Pair =>
      mul(mul(polyAt(q, sxNum(k)), powerAt(p.base, k)), real(sxPow(over, sxNum(k))));
    const size = sxCall('abs', p.base.size);
    if (p.hi === null) {
      sum.push(sxNeg(T(p.lo ?? 0)[0]));
      inner.push(size);
    } else if (p.lo === null) {
      sum.push(T(p.hi + 1)[0]);
      outer.push(size);
    } else {
      sum.push(sxSub(T(p.hi + 1)[0], T(p.lo)[0]));
    }
  }
  const extreme = (list: readonly Sx[], fn: 'max' | 'min'): Sx | null => {
    const distinct = [...new Map(list.map((e) => [e.key, e])).values()];
    if (distinct.length === 0) return null;
    if (distinct.every((e) => sxFreeSymbols(e).size === 0)) {
      const values = distinct.map((e) => evaluateSx(e).re);
      return distinct[values.indexOf(Math[fn](...values))];
    }
    return distinct.length === 1 ? distinct[0] : sxCall(fn, ...distinct);
  };
  const low = extreme(inner, 'max') ?? SX_ZERO;
  const high = extreme(outer, 'min');
  if (high !== null && [low, high].every((e) => sxFreeSymbols(e).size === 0)) {
    if (!(evaluateSx(low).re < evaluateSx(high).re)) {
      throw new RangeError(`${caller}: the sum converges for no z`);
    }
  }
  return { e: sxSimplify(sxAdd(...sum)), inner: low, outer: high };
}
