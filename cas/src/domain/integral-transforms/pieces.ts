/**
 * The time-domain normal form of the integral transforms (#1622).
 *
 * A function of `t` is read as a sum of pieces
 * `c * |t|^p * log(t)^k * exp(alpha*t + quad*t^2) * trig(b*t) * rest(t)` on a window `[lo, hi]`,
 * plus impulses `c * dirac^(k)(t - at)`. Steps, pulses, `abs`, `sign`, hyperbolic functions and
 * products of sines are rewritten into this form.
 *
 * @packageDocumentation
 */

import { NoClosedFormError } from '../symbolic-core/no-closed-form.js';
import { binomialBig } from '../symbolic-kernel/bigint-helpers.js';
import {
  type Kx,
  SX_HALF as HALF,
  SX_I as I,
  SX_ONE as ONE,
  SX_TWO as TWO,
  SX_ZERO as ZERO,
  containsSym,
  intValue,
  isZeroNode,
  kxAdd as add,
  kxDiv as div,
  kxExp as exp,
  kxFn as fn,
  kxMul as mul,
  kxNeg as neg,
  kxNum as num,
  kxPow as pow,
  kxPowi as powi,
  kxSub as sub,
  kxSym as sym,
} from '../symbolic-kernel/nodes.js';
import {
  complexParts,
  linearParts,
  mapChildren,
  replaceNode,
  signPower,
  kxSubstitute,
  kxDerivative,
  kxExpand,
  kxPolynomial,
} from '../symbolic-kernel/ops.js';
import { decideSign } from '../symbolic-kernel/partial-fractions.js';
import { kxSimplify } from '../symbolic-kernel/ratio.js';
import { toText } from '../symbolic-kernel/text.js';

/** A sine or cosine factor `fn(b*t)`. */
export interface TrigFactor {
  readonly fn: 'sin' | 'cos';
  readonly b: Kx;
}

/** One term of the normal form. `lo` and `hi` are null for an infinite end. */
export interface Piece {
  readonly c: Kx;
  readonly p: Kx;
  readonly logs: number;
  readonly alpha: Kx;
  readonly quad: Kx;
  readonly trig: TrigFactor | null;
  readonly lo: Kx | null;
  readonly hi: Kx | null;
  /** Factors with `t` that fit no other field; 1 when there are none. */
  readonly rest: Kx;
}

/** An impulse `c * dirac^(order)(t - at)`. */
export interface Impulse {
  readonly c: Kx;
  readonly order: number;
  readonly at: Kx;
}

/** A function of `t` in the normal form. */
export interface Pieces {
  readonly pieces: readonly Piece[];
  readonly impulses: readonly Impulse[];
}

/** How {@link readPieces} treats sines and cosines: one real factor, or complex exponentials. */
export type TrigMode = 'real' | 'complex';

const heaviside = (u: Kx): Kx => fn('heaviside', u);

/** Rewrite steps, `abs`, `sign`, hyperbolic functions and phase-shifted sines. */
function rewrite(x: Kx, t: string, mode: TrigMode): Kx {
  if (!containsSym(x, t)) return x;
  if (x.kind === 'pow' && x.base.kind === 'fn' && x.base.name === 'abs') {
    // |u|^e with u = a*t + b: a power on each side of the zero of u.
    const u = rewrite(x.base.args[0], t, mode);
    const e = x.exp;
    const k = intValue(e);
    if (k !== null && k % 2 === 0) return pow(u, e);
    if (linearParts(u, t) !== null) {
      return add(mul(heaviside(u), pow(u, e)), mul(heaviside(neg(u)), rawNegPower(u, e)));
    }
  }
  if ((x.kind === 'fn' && x.name !== 'abs' && x.name !== 'sign') || x.kind === 'pow') {
    // f(|u|) is f(u) where u > 0 and f(-u) where u < 0.
    const inner = findAbs(x, t);
    if (inner !== null && (x.kind === 'fn' || intValue(x.exp) === null)) {
      const u = inner.args[0];
      const side = (v: Kx): Kx => rewrite(replaceNode(x, inner.key, v), t, mode);
      return add(mul(heaviside(u), side(u)), mul(heaviside(neg(u)), side(neg(u))));
    }
  }
  const y = mapChildren(x, (c) => rewrite(c, t, mode));
  if (y.kind !== 'fn' || y.args.length !== 1) return y;
  const u = y.args[0];
  switch (y.name) {
    case 'unitStep':
      return heaviside(u);
    case 'sinh':
      return mul(HALF, sub(exp(u), exp(neg(u))));
    case 'cosh':
      return mul(HALF, add(exp(u), exp(neg(u))));
    case 'abs':
      return linearParts(u, t) === null
        ? y
        : add(mul(heaviside(u), u), mul(heaviside(neg(u)), neg(u)));
    case 'sign':
      return linearParts(u, t) === null ? y : sub(mul(TWO, heaviside(u)), ONE);
    case 'log': {
      const l = linearParts(u, t);
      if (l !== null && isZeroNode(l.b) && l.a.key !== '1' && decideSign(l.a) === 1) {
        return add(fn('log', l.a), fn('log', sym(t)));
      }
      return y;
    }
    case 'sin':
    case 'cos': {
      const l = linearParts(u, t);
      if (l === null) return y;
      if (mode === 'complex') {
        const plus = exp(mul(I, u));
        const minus = exp(neg(mul(I, u)));
        return y.name === 'cos'
          ? mul(HALF, add(plus, minus))
          : mul(num(-1n, 2n), I, sub(plus, minus));
      }
      if (isZeroNode(l.b)) return y;
      const s = fn('sin', mul(l.a, sym(t)));
      const c = fn('cos', mul(l.a, sym(t)));
      return y.name === 'sin'
        ? add(mul(s, fn('cos', l.b)), mul(c, fn('sin', l.b)))
        : sub(mul(c, fn('cos', l.b)), mul(s, fn('sin', l.b)));
    }
    default:
      return y;
  }
}

/** The first `abs(a*t + b)` inside a node. */
function findAbs(x: Kx, t: string): Extract<Kx, { kind: 'fn' }> | null {
  if (x.kind === 'num' || x.kind === 'sym') return null;
  if (x.kind === 'fn' && x.name === 'abs' && containsSym(x, t)) {
    return linearParts(x.args[0], t) === null ? null : x;
  }
  for (const c of x.kind === 'pow' ? [x.base, x.exp] : x.args) {
    const found = findAbs(c, t);
    if (found !== null) return found;
  }
  return null;
}

/** `(-u)^e`, kept away from the rule that would take the sign out of an odd integer power. */
function rawNegPower(u: Kx, e: Kx): Kx {
  return pow(neg(u), e);
}

/** The larger (`up`) or smaller of two window ends; an undecided order has no closed form. */
function tighter(a: Kx | null, b: Kx, up: boolean): Kx {
  if (a === null) return b;
  const s = decideSign(sub(a, b));
  if (s === null) {
    throw new NoClosedFormError(`the order of ${toText(a)} and ${toText(b)} is unknown`);
  }
  return s > 0 === up ? a : b;
}

/** Combine products of sines and cosines into sums with one factor each. */
function singleTrig(factors: readonly TrigFactor[]): Array<{ c: Kx; trig: TrigFactor | null }> {
  let terms: Array<{ c: Kx; trig: TrigFactor | null }> = [{ c: ONE, trig: null }];
  const make = (name: 'sin' | 'cos', b: Kx, c: Kx): { c: Kx; trig: TrigFactor | null } => {
    if (isZeroNode(b)) return { c: name === 'cos' ? c : ZERO, trig: null };
    // Keep the frequency positive where its sign is known.
    if (decideSign(b) === -1) {
      return { c: name === 'sin' ? neg(c) : c, trig: { fn: name, b: neg(b) } };
    }
    return { c, trig: { fn: name, b } };
  };
  for (const f of factors) {
    const next: typeof terms = [];
    for (const { c, trig } of terms) {
      if (trig === null) {
        next.push(make(f.fn, f.b, c));
        continue;
      }
      const half = mul(HALF, c);
      const plus = add(trig.b, f.b);
      const minus = sub(trig.b, f.b);
      if (trig.fn === 'cos' && f.fn === 'cos') {
        next.push(make('cos', minus, half), make('cos', plus, half));
      } else if (trig.fn === 'sin' && f.fn === 'sin') {
        next.push(make('cos', minus, half), make('cos', plus, neg(half)));
      } else if (trig.fn === 'sin') {
        next.push(make('sin', plus, half), make('sin', minus, half));
      } else {
        next.push(make('sin', plus, half), make('sin', minus, neg(half)));
      }
    }
    terms = next.filter((x) => !isZeroNode(x.c));
  }
  return terms;
}

/** `g(t) * dirac^(k)(t - at)` as impulses with constant coefficients. */
function sampled(g: Kx, t: string, k: number, at: Kx, scale: Kx): Impulse[] {
  const out: Impulse[] = [];
  const derivatives: Kx[] = [g];
  for (let j = 1; j <= k; j++) derivatives.push(kxDerivative(derivatives[j - 1], t));
  for (let j = 0; j <= k; j++) {
    const value = kxSimplify(kxSubstitute(derivatives[k - j], t, at));
    if (containsSym(value, 'Infinity'))
      throw new NoClosedFormError('an impulse at a singular point');
    const c = mul(scale, num(binomialBig(k, j)), signPower(k - j), value);
    if (!isZeroNode(c)) out.push({ c, order: j, at });
  }
  return out;
}

/** Read one product. */
function readTerm(
  term: Kx,
  t: string,
  mode: TrigMode,
  out: { pieces: Piece[]; impulses: Impulse[] }
) {
  const factors = term.kind === 'mul' ? term.args : [term];
  const at = factors.findIndex((f) => f.kind === 'fn' && f.name === 'dirac' && containsSym(f, t));
  if (at >= 0) {
    const f = factors[at];
    if (f.kind !== 'fn') return;
    const u = f.args[f.args.length - 1];
    const k = f.args.length === 2 ? intValue(f.args[0]) : 0;
    const l = linearParts(u, t);
    const s = l === null ? null : decideSign(l.a);
    if (l === null || k === null || k < 0 || s === null || s === 0) {
      throw new NoClosedFormError(`unsupported impulse ${toText(f)}`);
    }
    const others = mul(...factors.filter((_, i) => i !== at));
    if (hasImpulse(others, t)) {
      throw new NoClosedFormError('a product of impulses is not defined');
    }
    const scale = mul(powi(l.a, -k), powi(s > 0 ? l.a : neg(l.a), -1));
    out.impulses.push(...sampled(others, t, k, kxSimplify(neg(div(l.b, l.a))), scale));
    return;
  }
  let c: Kx = ONE;
  let p: Kx = ZERO;
  let logs = 0;
  let alpha: Kx = ZERO;
  let quad: Kx = ZERO;
  let lo: Kx | null = null;
  let hi: Kx | null = null;
  const trig: TrigFactor[] = [];
  const rest: Kx[] = [];
  for (const f of factors) {
    if (!containsSym(f, t)) {
      c = mul(c, f);
      continue;
    }
    const base = f.kind === 'pow' ? f.base : f;
    const k = f.kind === 'pow' ? intValue(f.exp) : 1;
    if (base.key === t && f.kind === 'pow') {
      if (containsSym(f.exp, t)) rest.push(f);
      else p = add(p, f.exp);
      continue;
    }
    if (base.key === t) {
      p = add(p, ONE);
      continue;
    }
    if (f.kind === 'pow' && !containsSym(f.exp, t)) {
      // (a*t)^e with an unknown sign stays |t|^e; the window decides the side.
      const l = linearParts(base, t);
      if (l !== null && isZeroNode(l.b)) {
        const s = decideSign(l.a);
        if (s === 1 || s === -1) {
          c = mul(c, pow(s > 0 ? l.a : neg(l.a), f.exp));
          if (s < 0 && k !== null && k % 2 !== 0) c = neg(c);
          p = add(p, f.exp);
          continue;
        }
      }
    }
    if (base.kind === 'fn' && k !== null && k > 0) {
      const l = linearParts(base.args[base.args.length - 1], t);
      if (base.name === 'heaviside' && l !== null) {
        const edge = kxSimplify(neg(div(l.b, l.a)));
        const s = decideSign(l.a);
        if (s === 1) lo = tighter(lo, edge, true);
        else if (s === -1) hi = tighter(hi, edge, false);
        else throw new NoClosedFormError(`the sign of ${toText(l.a)} is unknown`);
        continue;
      }
      if ((base.name === 'sin' || base.name === 'cos') && l !== null && isZeroNode(l.b)) {
        for (let i = 0; i < k; i++) trig.push({ fn: base.name, b: l.a });
        continue;
      }
      if (base.name === 'log' && base.args[0].key === t) {
        logs += k;
        continue;
      }
      if (base.name === 'exp') {
        const poly = kxPolynomial(base.args[0], t);
        if (poly !== null && poly.length <= 3) {
          c = mul(c, exp(poly[0]));
          alpha = add(alpha, poly[1] ?? ZERO);
          quad = add(quad, poly[2] ?? ZERO);
          continue;
        }
        // Keep the linear part apart: exp(-a*t - b/t) has a rule after the shift.
        const kept: Kx[] = [];
        const arg = kxExpand(base.args[0]);
        for (const a of arg.kind === 'add' ? arg.args : [arg]) {
          const line = linearParts(a, t);
          if (line === null) kept.push(a);
          else {
            c = mul(c, exp(line.b));
            alpha = add(alpha, line.a);
          }
        }
        rest.push(exp(add(...kept)));
        continue;
      }
    }
    rest.push(f);
  }
  if (lo !== null && hi !== null) {
    const s = decideSign(sub(hi, lo));
    if (s === -1 || s === 0) return;
  }
  if (mode === 'complex' && trig.length > 0) throw new NoClosedFormError('unexpected sine');
  for (const part of singleTrig(trig)) {
    out.pieces.push({
      c: mul(c, part.c),
      p,
      logs,
      alpha: kxExpand(alpha),
      quad,
      trig: part.trig,
      lo,
      hi,
      rest: mul(...rest),
    });
  }
}

/** Read `x` as a sum of pieces and impulses in `t`. */
export function readPieces(x: Kx, t: string, mode: TrigMode): Pieces {
  const out: { pieces: Piece[]; impulses: Impulse[] } = { pieces: [], impulses: [] };
  const expanded = kxExpand(rewrite(x, t, mode));
  for (const term of expanded.kind === 'add' ? expanded.args : [expanded]) {
    if (!isZeroNode(term)) readTerm(term, t, mode, out);
  }
  return { pieces: mergePieces(out.pieces), impulses: out.impulses };
}

/** Everything of a piece except its coefficient and window, as a key. */
function shapeKey(p: Piece): string {
  return [
    p.p.key,
    p.logs,
    p.alpha.key,
    p.quad.key,
    p.trig ? `${p.trig.fn}${p.trig.b.key}` : '',
    p.rest.key,
  ].join('#');
}

/** Join the pieces of each shape: add equal windows, and cut overlapping ones into intervals. */
function mergePieces(pieces: readonly Piece[]): Piece[] {
  const groups = new Map<string, Piece[]>();
  for (const p of pieces) {
    const key = shapeKey(p);
    groups.set(key, [...(groups.get(key) ?? []), p]);
  }
  return [...groups.values()].flatMap((g) => intervals(g) ?? equalWindows(g));
}

function equalWindows(group: readonly Piece[]): Piece[] {
  const out = new Map<string, Piece>();
  for (const p of group) {
    const key = `${p.lo?.key}|${p.hi?.key}`;
    const known = out.get(key);
    out.set(key, known ? { ...known, c: add(known.c, p.c) } : p);
  }
  return [...out.values()].map((p) => ({ ...p, c: kxExpand(p.c) })).filter((p) => !isZeroNode(p.c));
}

/** The group as disjoint windows, or null when the order of two window ends is unknown. */
function intervals(group: readonly Piece[]): Piece[] | null {
  const edges: Kx[] = [];
  const insert = (e: Kx): boolean => {
    for (let i = 0; i < edges.length; i++) {
      const s = decideSign(sub(edges[i], e));
      if (s === null) return false;
      if (s === 0) return true;
      if (s > 0) {
        edges.splice(i, 0, e);
        return true;
      }
    }
    edges.push(e);
    return true;
  };
  for (const p of group) {
    if (p.lo !== null && !insert(p.lo)) return null;
    if (p.hi !== null && !insert(p.hi)) return null;
  }
  // |t|^p with a fractional p is another function on each side of 0.
  const split = intValue(group[0].p) === null;
  if (split && !insert(ZERO)) return null;
  const place = (e: Kx): number => edges.findIndex((x) => decideSign(sub(x, e)) === 0);
  const values: Kx[][] = Array.from({ length: edges.length + 1 }, () => []);
  for (const p of group) {
    const from = p.lo === null ? 0 : place(p.lo) + 1;
    const to = p.hi === null ? edges.length : place(p.hi);
    for (let i = from; i <= to; i++) values[i].push(p.c);
  }
  const zero = split ? place(ZERO) : -1;
  const out: Piece[] = [];
  values.forEach((v, i) => {
    const c = kxExpand(add(...v));
    if (isZeroNode(c)) return;
    const last = out[out.length - 1];
    const hi = edges[i] ?? null;
    if (
      last &&
      last.hi !== null &&
      last.hi === edges[i - 1] &&
      last.c.key === c.key &&
      zero !== i - 1
    ) {
      out[out.length - 1] = { ...last, hi };
    } else out.push({ ...group[0], c, lo: edges[i - 1] ?? null, hi });
  });
  return out;
}

/** The function of `t` of a piece without its window. */
export function pieceNode(p: Piece, t: string): Kx {
  const x = sym(t);
  return mul(
    p.c,
    pow(x, p.p),
    powi(fn('log', x), p.logs),
    exp(add(mul(p.alpha, x), mul(p.quad, powi(x, 2)))),
    p.trig ? fn(p.trig.fn, mul(p.trig.b, x)) : ONE,
    p.rest
  );
}

/** The shorter of the complex and the split form `re + i*im`, and the real form when `im` is 0. */
export function shortestForm(x: Kx): Kx {
  const a = kxSimplify(x);
  if (!containsSym(a, 'i')) return a;
  const parts = complexParts(a);
  if (parts === null) return a;
  const im = kxSimplify(parts.im);
  const b = add(kxSimplify(parts.re), mul(I, im));
  return isZeroNode(im) || toText(b).length < toText(a).length ? b : a;
}

/** Simplify an image in `w`: each impulse sampled and apart, the rest as one expression. */
export function tidyImage(x: Kx, w: string): Kx {
  const impulses: Kx[] = [];
  const rest: Kx[] = [];
  const terms = (y: Kx): readonly Kx[] => (y.kind === 'add' ? y.args : [y]);
  for (const term of terms(x)) {
    if (!hasImpulse(term, w)) rest.push(term);
    else
      for (const part of terms(kxExpand(term))) (hasImpulse(part, w) ? impulses : rest).push(part);
  }
  const smooth = shortestForm(add(...rest));
  if (impulses.length === 0) return smooth;
  const groups = new Map<string, { order: number; at: Kx; c: Kx[] }>();
  for (const { c, order, at } of readPieces(add(...impulses), w, 'real').impulses) {
    const key = `${order}|${at.key}`;
    const g = groups.get(key) ?? { order, at, c: [] };
    g.c.push(c);
    groups.set(key, g);
  }
  return add(
    smooth,
    ...[...groups.values()].map(({ order, at, c }) => {
      const u = sub(sym(w), at);
      return mul(
        shortestForm(add(...c)),
        order === 0 ? fn('dirac', u) : fn('dirac', num(order), u)
      );
    })
  );
}

/** True when the node holds an impulse in the variable `t`. */
function hasImpulse(x: Kx, t: string): boolean {
  if (x.kind === 'num' || x.kind === 'sym' || !containsSym(x, t)) return false;
  if (x.kind === 'pow') return hasImpulse(x.base, t);
  return (x.kind === 'fn' && x.name === 'dirac') || x.args.some((a) => hasImpulse(a, t));
}
