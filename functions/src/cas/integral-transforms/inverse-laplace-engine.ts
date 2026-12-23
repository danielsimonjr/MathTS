/**
 * Rules of the inverse Laplace transform (#1622).
 *
 * An image is split into terms `exp(-a*s) * R(s)` with `R` rational, which go through exact partial
 * fractions, and into the algebraic and transcendental images of a table.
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
  complexParts,
  linearParts,
  powerOf,
  replaceNode,
  kxSubstitute,
  kxDerivative,
  kxExpand,
  kxPolynomial,
} from '../symbolic-kernel/ops.js';
import {
  type PartialFractionForm,
  decideSign,
  partialFractionsOf,
} from '../symbolic-kernel/partial-fractions.js';
import { kxSimplify } from '../symbolic-kernel/ratio.js';
import { toText } from '../symbolic-kernel/text.js';
import { tidyByExponential } from './laplace-engine.js';
import { shortestForm } from './pieces.js';

/** A value of `t`, plus impulses, that a term of an image gives. */
interface TimeTerm {
  /** The function for `t > 0`, before a delay. */
  readonly f: Kx;
  /** Coefficients of `dirac^(k)(t)`. */
  readonly impulses: readonly Kx[];
}

/**
 * The time function of a partial-fraction form: `c/(s - p)^k` gives
 * `c t^(k-1) e^(p t) / (k-1)!`. Conjugate poles join into one real term.
 */
export function timeFunction(form: PartialFractionForm, t: Kx): Kx {
  const out: Kx[] = [];
  for (const { pole, coefficients } of form.parts) {
    const partner = isZeroNode(pole.im)
      ? null
      : form.parts.find(
          (q) => q.pole.re.key === pole.re.key && isZeroNode(kxExpand(add(q.pole.im, pole.im)))
        );
    if (partner && form.parts.indexOf(partner) < form.parts.findIndex((q) => q.pole === pole)) {
      continue;
    }
    // The poles with a negative imaginary part come second, so `im` is the positive one.
    const angle = mul(pole.im, t);
    const cosine: Kx[] = [];
    const sine: Kx[] = [];
    const plain: Kx[] = [];
    coefficients.forEach((c, j) => {
      const weight = mul(powi(t, j), num(1n, factorialBig(j)));
      if (isZeroNode(pole.im)) {
        plain.push(mul(c, weight));
        return;
      }
      const parts = complexParts(c);
      if (partner && parts !== null) {
        cosine.push(mul(TWO, parts.re, weight));
        sine.push(mul(num(-2), parts.im, weight));
      } else {
        plain.push(mul(c, weight, exp(mul(sym('i'), angle))));
      }
    });
    const envelope = exp(mul(pole.re, t));
    out.push(
      mul(envelope, kxSimplify(add(...plain))),
      mul(envelope, kxSimplify(add(...cosine)), fn('cos', angle)),
      mul(envelope, kxSimplify(add(...sine)), fn('sin', angle))
    );
  }
  return t.kind === 'sym' ? tidyByExponential(add(...out), t.name) : kxSimplify(add(...out));
}

/** Split `x` into factors free of `s` and the others. */
export function splitConstant(x: Kx, s: string): { c: Kx; rest: Kx[] } {
  const c: Kx[] = [];
  const rest: Kx[] = [];
  for (const f of x.kind === 'mul' ? x.args : [x]) (containsSym(f, s) ? rest : c).push(f);
  return { c: mul(...c), rest };
}

/** The known time functions of images that are not rational. */
function tableInverse(rest: readonly Kx[], s: string, t: Kx): Kx | null {
  const S = sym(s);
  const x = mul(...rest);
  // Powers c*(s + a)^(-q).
  if (x.kind === 'pow' && !containsSym(x.exp, s)) {
    const l = linearParts(x.base, s);
    const q = neg(x.exp);
    if (l !== null && decideSign(q) === 1) {
      return mul(
        pow(l.a, x.exp),
        pow(t, sub(q, ONE)),
        exp(neg(mul(div(l.b, l.a), t))),
        powi(fn('gamma', q), -1)
      );
    }
    // (s^2 + b*s + c)^(-1/2) is a Bessel function, and half-integer powers follow.
    const c = kxPolynomial(x.base, s);
    if (c !== null && c.length === 3 && decideSign(q) === 1) {
      const shift = div(c[1], mul(TWO, c[2]));
      const w = kxSimplify(sub(div(c[0], c[2]), powi(shift, 2)));
      const sign = decideSign(w);
      if (sign !== null && sign !== 0) {
        const b = sqrt(sign > 0 ? w : neg(w));
        const nu = sub(q, HALF);
        return mul(
          pow(c[2], x.exp),
          exp(neg(mul(shift, t))),
          sqrt(PI),
          powi(fn('gamma', q), -1),
          pow(div(t, mul(TWO, b)), nu),
          fn(sign > 0 ? 'besselJ' : 'besselI', nu, mul(b, t))
        );
      }
    }
  }
  // exp(-a*sqrt(s)) * s^m, and exp(a/s) * s^m.
  let e: Kx | null = null;
  let m: Kx | null = ZERO;
  const other: Kx[] = [];
  for (const f of rest) {
    if (f.kind === 'fn' && f.name === 'exp') e = f.args[0];
    else {
      const p = powerOf(f, s);
      if (p !== null && m !== null) m = add(m, p.e);
      else other.push(f);
    }
  }
  if (e !== null && other.length === 0 && m !== null) {
    const p = powerOf(e, s);
    if (p !== null && p.e.key === '1/2') {
      const a = neg(p.rest);
      if (decideSign(a) !== 1) return null;
      const gauss = exp(neg(div(powi(a, 2), mul(num(4), t))));
      const erfc = fn('erfc', div(a, mul(TWO, sqrt(t))));
      switch (m.key) {
        case '0':
          return mul(a, gauss, HALF, pow(PI, num(-1, 2)), pow(t, num(-3, 2)));
        case '-1/2':
          return mul(gauss, pow(mul(PI, t), num(-1, 2)));
        case '-1':
          return erfc;
        case '-3/2':
          return sub(mul(TWO, sqrt(div(t, PI)), gauss), mul(a, erfc));
        case '-2':
          return sub(mul(add(t, mul(HALF, powi(a, 2))), erfc), mul(a, sqrt(div(t, PI)), gauss));
        default:
          return null;
      }
    }
    if (p !== null && p.e.key === '-1') {
      // s^(-nu-1) exp(-a/s) is (t/a)^(nu/2) J_nu(2 sqrt(a t)).
      const nu = sub(neg(m), ONE);
      const sign = decideSign(p.rest);
      if (sign === null || sign === 0 || decideSign(add(nu, ONE)) !== 1) return null;
      const a = sign < 0 ? neg(p.rest) : p.rest;
      return mul(
        pow(div(t, a), mul(HALF, nu)),
        fn(sign < 0 ? 'besselJ' : 'besselI', nu, mul(TWO, sqrt(mul(a, t))))
      );
    }
  }
  if (rest.length === 1 && x.kind === 'fn' && x.name === 'atan') {
    // atan(b/(s + a)) is exp(-a t) sin(b t)/t.
    const inverse = kxSimplify(powi(x.args[0], -1));
    const l = linearParts(inverse, s);
    if (l !== null && !isZeroNode(l.a)) {
      return mul(exp(neg(mul(div(l.b, l.a), t))), fn('sin', div(t, l.a)), powi(t, -1));
    }
  }
  // log(s)/s^n for a positive integer n.
  const log = rest.find((f) => f.kind === 'fn' && f.name === 'log' && f.args[0].key === S.key);
  if (log) {
    const p = powerOf(mul(...rest.filter((f) => f !== log)), s);
    const n = p === null ? null : intValue(neg(p.e));
    if (n !== null && n >= 1) {
      return mul(
        powi(t, n - 1),
        num(1n, factorialBig(n - 1)),
        sub(fn('digamma', num(n)), fn('log', t))
      );
    }
  }
  return null;
}

/** `sum c_k log(p_k(s))` whose image tends to 0: `-1/t` times the inverse of its derivative. */
function logarithmInverse(x: Kx, s: string, t: Kx): Kx | null {
  let derivative: Kx;
  try {
    derivative = kxSimplify(kxDerivative(x, s));
  } catch {
    return null;
  }
  const form = partialFractionsOf(derivative, s);
  if (form === null || form.polynomial.length > 0) return null;
  // The image must vanish at infinity, or it holds an impulse that the derivative loses.
  const residues = form.parts.map((p) => p.coefficients[0]);
  if (!isZeroNode(kxSimplify(add(...residues)))) return null;
  return shortestForm(neg(div(timeFunction(form, t), t)));
}

/** The exponent rate `a` of `exp(-a*s)` in a product, and the rest. */
export function splitDelay(x: Kx, s: string): { delay: Kx; rest: Kx } {
  let delay: Kx = ZERO;
  const rest: Kx[] = [];
  for (const f of x.kind === 'mul' ? x.args : [x]) {
    if (f.kind === 'fn' && f.name === 'exp') {
      const arg = kxExpand(f.args[0]);
      const kept: Kx[] = [];
      for (const a of arg.kind === 'add' ? arg.args : [arg]) {
        const l = linearParts(a, s);
        if (l !== null && !isZeroNode(l.a)) {
          delay = sub(delay, l.a);
          rest.push(exp(l.b));
        } else kept.push(a);
      }
      rest.push(exp(add(...kept)));
    } else rest.push(f);
  }
  return { delay: kxSimplify(delay), rest: mul(...rest) };
}

/** Terms of an image, with the products of exponentials multiplied out. */
export function imageTerms(x: Kx, s: string): Kx[] {
  if (x.kind === 'add') return x.args.flatMap((a) => imageTerms(a, s));
  if (x.kind === 'mul') {
    const at = x.args.findIndex((f) => {
      if (f.kind === 'pow') {
        const k = intValue(f.exp);
        return k !== null && k > 1 && f.base.kind === 'add' && holdsTranscendental(f.base, s);
      }
      return f.kind === 'add' && holdsTranscendental(f, s);
    });
    if (at >= 0) {
      const sum = kxExpand(x.args[at]);
      const others = mul(...x.args.filter((_, i) => i !== at));
      if (sum.kind === 'add') return sum.args.flatMap((a) => imageTerms(mul(a, others), s));
    }
  }
  return [x];
}

function holdsTranscendental(x: Kx, s: string): boolean {
  if (x.kind === 'num' || x.kind === 'sym') return false;
  if (x.kind === 'fn') return containsSym(x, s);
  if (x.kind === 'pow') {
    return (intValue(x.exp) === null && containsSym(x, s)) || holdsTranscendental(x.base, s);
  }
  return x.args.some((a) => holdsTranscendental(a, s));
}

/** Inverse of an image without a delay factor. */
function inverseTerm(x: Kx, s: string, t: Kx): TimeTerm {
  const { c, rest } = splitConstant(x, s);
  if (rest.length === 1 && rest[0].kind === 'fn' && rest[0].name === 'laplace') {
    // laplace(y(t), t, s) is the image of an unknown function.
    const [y, from, to] = rest[0].args;
    if (to?.key === s && from?.kind === 'sym') {
      return { f: mul(c, kxSubstitute(y, from.name, t)), impulses: [] };
    }
  }
  if (!rest.some((f) => holdsTranscendental(f, s))) {
    const form = partialFractionsOf(mul(...rest), s);
    if (form !== null) {
      return {
        f: mul(c, timeFunction(form, t)),
        impulses: form.polynomial.map((a) => kxSimplify(mul(c, a))),
      };
    }
  } else {
    const known = tableInverse(rest, s, t);
    if (known !== null) return { f: mul(c, known), impulses: [] };
    const shifted = shiftRule(rest, s, t);
    if (shifted !== null) return { f: mul(c, shifted), impulses: [] };
  }
  throw new NoClosedFormError(`no rule for ${toText(x)}`);
}

/**
 * Images in `sqrt(s + a)`: `F(s + a)` gives `exp(-a t) f(t)`, and `1/(s sqrt(s + a))` and
 * `1/(sqrt(s) (s - a))` give error functions.
 */
function shiftRule(rest: readonly Kx[], s: string, t: Kx): Kx | null {
  const root = rest.find((f) => f.kind === 'pow' && f.exp.key === '-1/2');
  if (root === undefined || root.kind !== 'pow' || rest.length !== 2) return null;
  const other = rest.find((f) => f !== root)!;
  if (other.kind !== 'pow' || intValue(other.exp) !== -1) return null;
  const a = linearParts(root.base, s);
  const b = linearParts(other.base, s);
  if (a === null || b === null || isZeroNode(a.a) || isZeroNode(b.a)) return null;
  // Shift s so that the pole of the simple factor is at 0: 1/(s sqrt(s + q)).
  const pole = neg(div(b.b, b.a));
  const q = kxSimplify(add(div(a.b, a.a), pole));
  const sign = decideSign(q);
  if (sign === null || sign === 0) return null;
  const scale = mul(pow(a.a, num(-1, 2)), powi(b.a, -1), exp(mul(pole, t)));
  const w = sqrt(sign > 0 ? q : neg(q));
  // For q < 0 the image is 1/(s sqrt(s - w^2)): erfi of the same argument.
  return mul(scale, powi(w, -1), fn(sign > 0 ? 'erf' : 'erfi', mul(w, sqrt(t))));
}

/** `x(t)` with `L[x] = X(s)`: the value for `t > 0`, with steps for delayed terms. */
export function inverseLaplaceCore(x: Kx, s: string, t: Kx): Kx {
  const groups = new Map<string, { delay: Kx; rational: Kx[]; other: Kx[]; logs: Kx[] }>();
  for (const term of imageTerms(x, s)) {
    const { delay, rest } = splitDelay(term, s);
    const g = groups.get(delay.key) ?? { delay, rational: [], other: [], logs: [] };
    groups.set(delay.key, g);
    const factors = rest.kind === 'mul' ? rest.args : [rest];
    const isLog =
      factors.filter((f) => containsSym(f, s)).length === 1 &&
      factors.some((f) => f.kind === 'fn' && f.name === 'log' && containsSym(f, s));
    if (isLog) g.logs.push(rest);
    else (holdsTranscendental(rest, s) ? g.other : g.rational).push(rest);
  }
  const out: Kx[] = [];
  for (const { delay, rational, other, logs } of groups.values()) {
    const sign = isZeroNode(delay) ? 0 : decideSign(delay);
    if (sign === null || sign < 0) {
      throw new NoClosedFormError(`the delay ${toText(delay)} is not known to be positive`);
    }
    const parts: TimeTerm[] = [];
    if (rational.length > 0) parts.push(inverseTerm(singleQuotient(rational), s, t));
    for (const r of other) parts.push(inverseTerm(r, s, t));
    if (logs.length > 0) {
      const f = logarithmInverse(add(...logs), s, t);
      if (f === null) throw new NoClosedFormError(`no rule for ${toText(add(...logs))}`);
      parts.push({ f, impulses: [] });
    }
    const late = sub(t, delay);
    const f = add(...parts.map((p) => p.f));
    out.push(isZeroNode(delay) ? f : mul(fn('heaviside', late), replaceNode(f, t.key, late)));
    for (const p of parts) {
      p.impulses.forEach((c, k) => {
        if (isZeroNode(c)) return;
        out.push(mul(c, k === 0 ? fn('dirac', late) : fn('dirac', num(k), late)));
      });
    }
  }
  return add(...out);
}

function singleQuotient(terms: readonly Kx[]): Kx {
  return terms.length === 1 ? terms[0] : add(...terms);
}
