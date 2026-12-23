/**
 * Rules of the Mellin transform and its inverse (#1622).
 *
 * @packageDocumentation
 */

import { NoClosedFormError } from '../symbolic-core/no-closed-form.js';
import { factorialBig } from '../symbolic-kernel/bigint-helpers.js';
import {
  type Kx,
  SX_HALF as HALF,
  SX_ONE as ONE,
  SX_PI as PI,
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
  kxSqrt as sqrt,
  kxSub as sub,
  kxSym as sym,
} from '../symbolic-kernel/nodes.js';
import {
  linearParts,
  powerOf,
  kxSubstitute,
  kxDerivative,
  kxExpand,
} from '../symbolic-kernel/ops.js';
import { decideSign, partialFractionsOf } from '../symbolic-kernel/partial-fractions.js';
import { kxSimplify } from '../symbolic-kernel/ratio.js';
import { toText } from '../symbolic-kernel/text.js';
import { type Piece, pieceNode, readPieces } from './pieces.js';

/** An image with its strip `lo < Re(s) < hi`; null is an infinite end. */
export interface MellinImage {
  readonly image: Kx;
  readonly lo: Kx | null;
  readonly hi: Kx | null;
}

/** An image in `z` and the strip of `z`. */
interface Rule {
  readonly image: Kx;
  readonly lo: Kx | null;
  readonly hi: Kx | null;
}

/** `a + b*t^m` with `m > 0`, or null. */
function binomialIn(x: Kx, t: string): { a: Kx; b: Kx; m: Kx } | null {
  if (x.kind !== 'add') return null;
  const a: Kx[] = [];
  let top: { rest: Kx; e: Kx } | null = null;
  for (const term of x.args) {
    if (!containsSym(term, t)) {
      a.push(term);
      continue;
    }
    if (top !== null) return null;
    top = powerOf(term, t);
    if (top === null) return null;
  }
  if (top === null || a.length === 0 || decideSign(top.e) !== 1) return null;
  return { a: add(...a), b: top.rest, m: top.e };
}

/** `integral of rest(t) * t^(z - 1) dt` over the window of the piece. */
function restRule(p: Piece, t: string, z: Kx): Rule | null {
  const { rest, lo, hi } = p;
  const whole = hi === null && (lo === null || isZeroNode(lo));
  if (rest.kind === 'fn' && whole) {
    const power = powerOf(rest.args[rest.args.length - 1], t);
    if (rest.name === 'exp' && power !== null && decideSign(power.rest) === -1) {
      const m = power.e;
      const up = decideSign(m);
      if (up === null || up === 0) return null;
      const u = div(z, m);
      const image = mul(
        fn('gamma', u),
        pow(neg(power.rest), neg(u)),
        powi(up > 0 ? m : neg(m), -1)
      );
      return up > 0 ? { image, lo: ZERO, hi: null } : { image, lo: null, hi: ZERO };
    }
    if (rest.name === 'log') {
      // log(1 + b t^m) gives pi/(z sin(pi z/m)) b^(-z/m) for -m < z < 0.
      const b = binomialIn(rest.args[0], t);
      if (b === null || b.a.key !== '1' || decideSign(b.b) !== 1) return null;
      const u = div(z, b.m);
      return {
        image: mul(PI, powi(z, -1), powi(fn('sin', mul(PI, u)), -1), pow(b.b, neg(u))),
        lo: neg(b.m),
        hi: ZERO,
      };
    }
    if (power === null || decideSign(power.rest) !== 1 || decideSign(power.e) !== 1) return null;
    const u = div(z, power.e);
    const scale = mul(pow(power.rest, neg(u)), powi(power.e, -1));
    return namedRule(rest.name, rest.args, u, scale, power.e);
  }
  if (rest.kind !== 'pow' || containsSym(rest.exp, t)) return null;
  if (whole && rest.base.kind === 'add' && intValue(rest.exp) === -1) {
    const planck = planckRule(rest.base, t, z);
    if (planck !== null) return planck;
  }
  const b = binomialIn(rest.base, t);
  if (b === null) return null;
  const q = rest.exp;
  const u = div(z, b.m);
  const sa = decideSign(b.a);
  const sb = decideSign(b.b);
  if (sa === null || sb === null || sa === 0 || sb === 0) return null;
  const size = div(sa > 0 ? b.a : neg(b.a), sb > 0 ? b.b : neg(b.b));
  const scale = mul(pow(sa > 0 ? b.a : neg(b.a), q), pow(size, u), powi(b.m, -1));
  if (sa === 1 && sb === 1 && whole && decideSign(q) === -1) {
    const r = neg(q);
    const image = mul(scale, fn('gamma', u), fn('gamma', sub(r, u)), powi(fn('gamma', r), -1));
    return { image, lo: ZERO, hi: mul(r, b.m) };
  }
  const edge = kxSimplify(pow(size, powi(b.m, -1)));
  const at = (e: Kx | null): boolean => e !== null && isZeroNode(kxSimplify(sub(e, edge)));
  const q1 = add(q, ONE);
  if (decideSign(q1) !== 1) {
    if (whole && intValue(q) === -1) {
      // 1/(1 - t): a principal value.
      return {
        image: mul(num(sa), scale, PI, fn('cos', mul(PI, u)), powi(fn('sin', mul(PI, u)), -1)),
        lo: ZERO,
        hi: b.m,
      };
    }
    return null;
  }
  if (sa === 1 && sb === -1 && at(hi) && (lo === null || isZeroNode(lo))) {
    const image = mul(scale, fn('gamma', u), fn('gamma', q1), powi(fn('gamma', add(u, q1)), -1));
    return { image, lo: ZERO, hi: null };
  }
  if (sa === -1 && sb === 1 && at(lo) && hi === null) {
    const image = mul(
      scale,
      fn('gamma', q1),
      fn('gamma', neg(add(q, u))),
      powi(fn('gamma', sub(ONE, u)), -1)
    );
    return { image, lo: null, hi: neg(mul(q, b.m)) };
  }
  return null;
}

/** `1/(exp(a t) - 1)` and `1/(exp(a t) + 1)`. */
function planckRule(base: Kx, t: string, z: Kx): Rule | null {
  if (base.kind !== 'add' || base.args.length !== 2) return null;
  const constant = base.args.find((x) => !containsSym(x, t));
  const wave = base.args.find((x) => x.kind === 'fn' && x.name === 'exp');
  if (constant === undefined || wave === undefined || wave.kind !== 'fn') return null;
  const l = linearParts(wave.args[0], t);
  if (l === null || !isZeroNode(l.b) || decideSign(l.a) !== 1) return null;
  const image = mul(fn('gamma', z), fn('zeta', z), pow(l.a, neg(z)));
  if (constant.key === '-1') return { image, lo: ONE, hi: null };
  if (constant.key !== '1') return null;
  return { image: mul(sub(ONE, pow(TWO, sub(ONE, z))), image), lo: ZERO, hi: null };
}

/** Images of named functions of `t`, at `u`, times a scale factor. */
function namedRule(name: string, args: readonly Kx[], u: Kx, scale: Kx, m: Kx): Rule | null {
  const rule = (image: Kx, lo: Kx, hi: Kx | null): Rule => ({
    image: mul(scale, image),
    lo: mul(lo, m),
    hi: hi === null ? null : mul(hi, m),
  });
  const half = mul(HALF, u);
  if (args.length === 1) {
    switch (name) {
      case 'sin':
        return rule(mul(fn('gamma', u), fn('sin', mul(half, PI))), num(-1), ONE);
      case 'cos':
        return rule(mul(fn('gamma', u), fn('cos', mul(half, PI))), ZERO, ONE);
      case 'erfc':
        return rule(
          mul(fn('gamma', mul(HALF, add(u, ONE))), pow(PI, num(-1, 2)), powi(u, -1)),
          ZERO,
          null
        );
      case 'erf':
        return rule(
          neg(mul(fn('gamma', mul(HALF, add(u, ONE))), pow(PI, num(-1, 2)), powi(u, -1))),
          num(-1),
          ZERO
        );
      case 'expIntegralE1':
        return rule(mul(fn('gamma', u), powi(u, -1)), ZERO, null);
      case 'atan':
        return rule(
          mul(num(-1, 2), PI, powi(u, -1), powi(fn('cos', mul(half, PI)), -1)),
          num(-1),
          ZERO
        );
      default:
        return null;
    }
  }
  const nu = args[0];
  if (args.length !== 2) return null;
  if (name === 'besselJ') {
    const image = mul(
      pow(TWO, sub(u, ONE)),
      fn('gamma', mul(HALF, add(nu, u))),
      powi(fn('gamma', add(ONE, mul(HALF, sub(nu, u)))), -1)
    );
    return rule(image, neg(nu), num(3, 2));
  }
  if (name === 'besselK') {
    const image = mul(
      pow(TWO, sub(u, TWO)),
      fn('gamma', mul(HALF, sub(u, nu))),
      fn('gamma', mul(HALF, add(u, nu)))
    );
    return rule(image, fn('abs', nu), null);
  }
  return null;
}

/** The image of a piece on `[0, infinity)` or a part of it. */
function pieceRule(p: Piece, t: string, z: Kx): Rule {
  const fail = (): NoClosedFormError =>
    new NoClosedFormError(`no rule for ${toText(pieceNode(p, t))}`);
  const plain = isZeroNode(p.alpha) && isZeroNode(p.quad) && p.trig === null;
  if (p.rest.key !== '1') {
    const r = plain ? restRule(p, t, z) : null;
    if (r === null) throw fail();
    return r;
  }
  const lo = p.lo === null || isZeroNode(p.lo) ? null : p.lo;
  if (plain) {
    const at = (x: Kx): Kx => mul(pow(x, z), powi(z, -1));
    if (lo === null && p.hi !== null) return { image: at(p.hi), lo: ZERO, hi: null };
    if (lo !== null && p.hi === null) return { image: neg(at(lo)), lo: null, hi: ZERO };
    if (lo !== null && p.hi !== null) return { image: sub(at(p.hi), at(lo)), lo: null, hi: null };
    throw new NoClosedFormError(`the integral of ${toText(pieceNode(p, t))} does not converge`);
  }
  if (lo !== null || p.hi !== null) throw fail();
  if (!isZeroNode(p.quad)) {
    if (!isZeroNode(p.alpha) || p.trig !== null || decideSign(p.quad) !== -1) throw fail();
    const u = mul(HALF, z);
    return { image: mul(HALF, fn('gamma', u), pow(neg(p.quad), neg(u))), lo: ZERO, hi: null };
  }
  const a = neg(p.alpha);
  const sign = isZeroNode(a) ? 0 : decideSign(a);
  if (sign === null || sign < 0) throw fail();
  if (p.trig === null) return { image: mul(fn('gamma', z), pow(a, neg(z))), lo: ZERO, hi: null };
  if (decideSign(p.trig.b) !== 1) throw fail();
  const start = p.trig.fn === 'sin' ? num(-1) : ZERO;
  if (sign === 0) {
    const image = mul(fn('gamma', z), fn(p.trig.fn, mul(HALF, PI, z)), pow(p.trig.b, neg(z)));
    return { image, lo: start, hi: ONE };
  }
  const size = add(powi(a, 2), powi(p.trig.b, 2));
  const angle = mul(z, fn('atan', div(p.trig.b, a)));
  const image = mul(fn('gamma', z), pow(size, mul(num(-1, 2), z)), fn(p.trig.fn, angle));
  return { image, lo: start, hi: null };
}

/** `integral from 0 to infinity of f(t) t^(s - 1) dt` as a sum of images with strips. */
export function mellinCore(f: Kx, t: string, s: string): MellinImage[] {
  const { pieces, impulses } = readPieces(mul(f, fn('heaviside', sym(t))), t, 'real');
  const S = sym(s);
  const out: MellinImage[] = [];
  for (const p of pieces) {
    const z = add(S, p.p);
    const { image, lo, hi } = pieceRule({ ...p, logs: 0 }, t, z);
    let value = image;
    // d/ds puts a factor log(t) under the integral.
    for (let k = 0; k < p.logs; k++) value = kxDerivative(value, s);
    out.push({
      image: mul(p.c, value),
      lo: lo === null ? null : sub(lo, p.p),
      hi: hi === null ? null : sub(hi, p.p),
    });
  }
  for (const { c, order, at } of impulses) {
    if (decideSign(at) !== 1) throw new NoClosedFormError('an impulse must lie at t > 0');
    let value = pow(at, sub(S, ONE));
    // integral of dirac^(k)(t - a) g(t) is (-1)^k g^(k)(a).
    for (let k = 1; k <= order; k++) value = mul(neg(sub(S, num(k))), value, powi(at, -1));
    out.push({ image: mul(c, value), lo: null, hi: null });
  }
  return out;
}

/** The common strip of images, or a NoClosedFormError when it is empty. */
export function commonStrip(images: readonly MellinImage[]): { lo: Kx | null; hi: Kx | null } {
  let lo: Kx | null = null;
  let hi: Kx | null = null;
  const pick = (a: Kx | null, b: Kx | null, larger: boolean): Kx | null => {
    if (a === null || b === null) return a ?? b;
    const s = decideSign(sub(a, b));
    if (s === null) return a;
    return s > 0 === larger ? a : b;
  };
  for (const m of images) {
    lo = pick(lo, m.lo, true);
    hi = pick(hi, m.hi, false);
  }
  if (lo !== null && hi !== null) {
    const s = decideSign(sub(hi, lo));
    if (s === 0 || s === -1) {
      throw new NoClosedFormError('the integral does not converge for any value of the variable');
    }
  }
  return { lo, hi };
}

// ---------------------------------------------------------------------------
// Inverse
// ---------------------------------------------------------------------------

/** A factor `gamma(a*s + b)` of an image. */
interface GammaFactor {
  readonly a: Kx;
  readonly b: Kx;
}

interface ImageFactors {
  c: Kx;
  /** The image has the factor `base^s`. */
  base: Kx;
  up: GammaFactor[];
  down: GammaFactor[];
  trig: { name: 'sin' | 'cos'; a: Kx; b: Kx } | null;
  zeta: boolean;
  rational: Kx;
}

function readImage(x: Kx, s: string): ImageFactors | null {
  const out: ImageFactors = {
    c: ONE,
    base: ONE,
    up: [],
    down: [],
    trig: null,
    zeta: false,
    rational: ONE,
  };
  for (const f of x.kind === 'mul' ? x.args : [x]) {
    if (!containsSym(f, s)) {
      out.c = mul(out.c, f);
      continue;
    }
    const base = f.kind === 'pow' ? f.base : f;
    if (f.kind === 'fn' && f.name === 'exp') {
      const l = linearParts(f.args[0], s);
      if (l === null) return null;
      out.c = mul(out.c, exp(l.b));
      out.base = mul(out.base, exp(l.a));
      continue;
    }
    if (f.kind === 'pow' && containsSym(f.exp, s)) {
      const l = linearParts(f.exp, s);
      if (l === null || containsSym(f.base, s)) return null;
      out.c = mul(out.c, pow(f.base, l.b));
      out.base = mul(out.base, pow(f.base, l.a));
      continue;
    }
    const k = f.kind === 'pow' ? intValue(f.exp) : 1;
    if (k === null) return null;
    if (base.kind !== 'fn') {
      out.rational = mul(out.rational, f);
      continue;
    }
    const l = linearParts(base.args[base.args.length - 1], s);
    if (l === null) return null;
    if (base.name === 'gamma') {
      for (let i = 0; i < Math.abs(k); i++) (k > 0 ? out.up : out.down).push({ a: l.a, b: l.b });
    } else if ((base.name === 'sin' || base.name === 'cos') && k === -1) {
      // 1/sin(pi z) = gamma(z) gamma(1 - z)/pi and cos(pi z) = sin(pi (z + 1/2)).
      const a = div(l.a, PI);
      const b = add(div(l.b, PI), base.name === 'cos' ? HALF : ZERO);
      out.up.push({ a, b }, { a: neg(a), b: sub(ONE, b) });
      out.c = div(out.c, PI);
    } else if ((base.name === 'sin' || base.name === 'cos') && k === 1 && out.trig === null) {
      out.trig = { name: base.name, a: l.a, b: l.b };
    } else if (base.name === 'zeta' && k === 1 && l.a.key === '1' && isZeroNode(l.b) && !out.zeta) {
      out.zeta = true;
    } else return null;
  }
  return out;
}

/** `s*gamma(s) = gamma(s + 1)`: cancel gamma factors that differ by an integer. */
function reduceGammas(f: ImageFactors, s: string): void {
  for (let i = 0; i < f.up.length; i++) {
    for (let j = 0; j < f.down.length; j++) {
      const [u, d] = [f.up[i], f.down[j]];
      if (u.a.key !== d.a.key) continue;
      const gap = intValue(kxExpand(sub(u.b, d.b)));
      if (gap === null || Math.abs(gap) > 30) continue;
      const z = (g: GammaFactor, k: number): Kx => add(mul(g.a, sym(s)), g.b, num(k));
      for (let k = 0; k < gap; k++) f.rational = mul(f.rational, z(d, k));
      for (let k = 0; k < -gap; k++) f.rational = mul(f.rational, powi(z(u, k), -1));
      f.up.splice(i, 1);
      f.down.splice(j, 1);
      i = -1;
      break;
    }
  }
}

/** The function whose image is the gamma part, at the argument `x`, or null. */
function gammaInverse(f: ImageFactors, x: Kx): Kx | null {
  const { up, down, trig } = f;
  if (f.zeta) {
    return up.length === 1 &&
      down.length === 0 &&
      trig === null &&
      up[0].a.key === '1' &&
      isZeroNode(up[0].b)
      ? powi(sub(exp(x), ONE), -1)
      : null;
  }
  if (trig !== null) {
    // gamma(z) cos(phi z) with z = s + b is the image of x^b exp(-x cos(phi)) cos(x sin(phi)).
    if (up.length !== 1 || down.length > 0 || up[0].a.key !== '1') return null;
    const phi = trig.a;
    if (!isZeroNode(kxSimplify(sub(mul(phi, up[0].b), trig.b)))) return null;
    return mul(
      pow(x, up[0].b),
      exp(neg(mul(x, fn('cos', phi)))),
      fn(trig.name, mul(x, fn('sin', phi)))
    );
  }
  if (up.length === 1 && down.length === 0) {
    const { a, b } = up[0];
    const sign = decideSign(a);
    if (sign === null || sign === 0) return null;
    return mul(powi(sign > 0 ? a : neg(a), -1), pow(x, div(b, a)), exp(neg(pow(x, powi(a, -1)))));
  }
  if (up.length === 2 && down.length === 0) {
    const plus = up.find((g) => decideSign(g.a) === 1);
    const minus = up.find((g) => decideSign(g.a) === -1);
    if (plus && minus && isZeroNode(kxExpand(add(plus.a, minus.a)))) {
      const total = add(plus.b, minus.b);
      return mul(
        fn('gamma', total),
        powi(plus.a, -1),
        pow(x, div(plus.b, plus.a)),
        pow(add(ONE, pow(x, powi(plus.a, -1))), neg(total))
      );
    }
    if (plus && up[0].a.key === up[1].a.key) {
      const a = plus.a;
      const root = pow(x, powi(mul(TWO, a), -1));
      const order = kxExpand(sub(up[0].b, up[1].b));
      return mul(
        TWO,
        powi(a, -1),
        pow(x, div(add(up[0].b, up[1].b), mul(TWO, a))),
        fn('besselK', decideSign(order) === -1 ? neg(order) : order, mul(TWO, root))
      );
    }
    return null;
  }
  if (up.length === 1 && down.length === 1) {
    const { a, b } = up[0];
    const other = down[0];
    if (decideSign(a) !== 1) return null;
    if (a.key === other.a.key) {
      const q = kxExpand(sub(other.b, b));
      if (decideSign(q) !== 1) return null;
      const y = pow(x, powi(a, -1));
      return mul(
        powi(a, -1),
        powi(fn('gamma', q), -1),
        pow(x, div(b, a)),
        pow(sub(ONE, y), sub(q, ONE)),
        fn('heaviside', sub(ONE, x))
      );
    }
    if (isZeroNode(kxExpand(add(a, other.a)))) {
      const nu = sub(add(b, other.b), ONE);
      const c = div(add(sub(b, other.b), ONE), mul(TWO, a));
      const root = pow(x, powi(mul(TWO, a), -1));
      return mul(powi(a, -1), pow(x, c), fn('besselJ', nu, mul(TWO, root)));
    }
  }
  return null;
}

/** Inverse of `gamma/s` images: the functions with an integral at the front. */
function dividedInverse(f: ImageFactors, x: Kx): Kx | null {
  if (f.up.length !== 1 || f.down.length > 0 || f.trig !== null || f.zeta) return null;
  const { a, b } = f.up[0];
  if (a.key === '1' && isZeroNode(b)) return fn('expIntegralE1', x);
  if (a.key === '1/2' && b.key === '1/2') return mul(sqrt(PI), fn('erfc', x));
  return null;
}

/** The inverse Mellin transform of a sum of terms, each with a rational or a gamma form. */
export function inverseMellinCore(
  image: Kx,
  s: string,
  x: Kx,
  strip: { readonly lo: Kx | null; readonly hi: Kx | null } | null
): Kx {
  const terms = kxExpand(image);
  const rational = new Map<string, { base: Kx; terms: Kx[] }>();
  const out: Kx[] = [];
  for (const term of terms.kind === 'add' ? terms.args : [terms]) {
    const f = readImage(term, s);
    if (f === null) throw new NoClosedFormError(`no rule for ${toText(term)}`);
    reduceGammas(f, s);
    if (f.up.length === 0 && f.down.length === 0 && f.trig === null && !f.zeta) {
      const g = rational.get(f.base.key) ?? { base: f.base, terms: [] };
      g.terms.push(mul(f.c, f.rational));
      rational.set(f.base.key, g);
      continue;
    }
    // base^s F(s) is the image of f(x/base).
    const name = '__x';
    const at = sym(name);
    const parts = partialFractionsOf(f.rational, s);
    if (parts === null) throw new NoClosedFormError(`no rule for ${toText(term)}`);
    let value: Kx = ZERO;
    if (parts.parts.length > 0) {
      const only = parts.parts.length === 1 ? parts.parts[0] : null;
      const inside = dividedInverse(f, at);
      if (
        only === null ||
        inside === null ||
        only.coefficients.length !== 1 ||
        !isZeroNode(only.pole.re) ||
        !isZeroNode(only.pole.im)
      ) {
        throw new NoClosedFormError(`no rule for ${toText(term)}`);
      }
      value = mul(only.coefficients[0], inside);
    }
    if (parts.polynomial.length > 0) {
      let g = gammaInverse(f, at);
      if (g === null) throw new NoClosedFormError(`no rule for ${toText(term)}`);
      for (const c of parts.polynomial) {
        value = add(value, mul(c, g));
        // s F(s) is the image of -x f'(x).
        g = kxSimplify(neg(mul(at, kxDerivative(g, name))));
      }
    }
    const scaled = kxSubstitute(value, name, div(x, f.base));
    out.push(mul(f.c, kxSimplify(scaled)));
  }
  for (const { base, terms: group } of rational.values()) {
    out.push(rationalInverse(add(...group), base, s, x, strip));
  }
  return add(...out);
}

/** The inverse of `base^s R(s)`: a pole left of the strip gives the part on `x < base`. */
function rationalInverse(
  R: Kx,
  base: Kx,
  s: string,
  x: Kx,
  strip: { readonly lo: Kx | null; readonly hi: Kx | null } | null
): Kx {
  const form = partialFractionsOf(R, s);
  if (form === null) throw new NoClosedFormError(`no rule for ${toText(R)}`);
  const y = div(x, base);
  const inside: Kx[] = [];
  const outside: Kx[] = [];
  for (const { pole, coefficients } of form.parts) {
    if (!isZeroNode(pole.im)) throw new NoClosedFormError('no rule for complex poles');
    let left = true;
    if (strip !== null) {
      const low = strip.lo === null ? null : decideSign(sub(pole.re, strip.lo));
      const high = strip.hi === null ? null : decideSign(sub(pole.re, strip.hi));
      if (strip.lo !== null && low !== null && low <= 0) left = true;
      else if (strip.hi !== null && high !== null && high >= 0) left = false;
      else throw new NoClosedFormError(`the side of the pole ${toText(pole.re)} is unknown`);
    }
    coefficients.forEach((c, k) => {
      const size = mul(c, num(1n, factorialBig(k)), pow(y, neg(pole.re)));
      const log = powi(neg(fn('log', y)), k);
      if (left) inside.push(mul(size, log));
      else outside.push(neg(mul(size, log)));
    });
  }
  const out: Kx[] = [];
  const edge = sub(base, x);
  if (inside.length > 0) out.push(mul(kxSimplify(add(...inside)), fn('heaviside', edge)));
  if (outside.length > 0) out.push(mul(kxSimplify(add(...outside)), fn('heaviside', neg(edge))));
  // base^s is the image of base * dirac(x - base), and s F(s) of -x f'(x).
  let spike: Kx = mul(base, fn('dirac', sub(x, base)));
  const name = x.kind === 'sym' ? x.name : null;
  form.polynomial.forEach((c, k) => {
    if (k > 0) {
      if (name === null) throw new NoClosedFormError('no rule for a derivative of an impulse');
      spike = neg(mul(x, kxDerivative(spike, name)));
    }
    out.push(mul(c, spike));
  });
  return add(...out);
}
