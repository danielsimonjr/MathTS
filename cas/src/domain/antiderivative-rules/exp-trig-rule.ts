/**
 * Integration of products `P(x) * exp(q(x)) * trig(r(x))` (#1619): a polynomial or a rational
 * function `P`, exponents and angles of degree 1 or 2. The results use elementary functions and
 * `erf`, `erfi`, `fresnelC`, `fresnelS`, `expIntegralEi`, `sinIntegral` and `cosIntegral`.
 *
 * @packageDocumentation
 */
import {
  exCancel,
  exCompleteSquare,
  exDiff,
  exExpand,
  exFromCoeffs,
  exNumDen,
  exPolyCoeffs,
  exSubst,
} from '../calculus-kernel/ex-calculus.js';
import { exSolveLinear } from '../calculus-kernel/ex-linear.js';
import {
  EX_HALF,
  EX_NEG_ONE,
  EX_ONE,
  EX_PI,
  EX_TWO,
  EX_ZERO,
  exAdd,
  exDiv,
  exExp,
  exFactors,
  exFn,
  exHas,
  exInt,
  exIs,
  exLog,
  exMul,
  exNeg,
  exPow,
  exRat,
  exSqrt,
  exSub,
  exSym,
  type Ex,
} from '../calculus-kernel/ex.js';
import {
  addPoly,
  degPoly,
  diffPolyEx,
  divPolyEx,
  fieldNormal,
  mulPolyEx,
  partialFractionsEx,
  powPolyEx,
  scalePolyEx,
  trimExPoly,
  type ExPoly,
} from './poly-field.js';
import {
  branchSign,
  denominatorFactors,
  evenRoot,
  structuredDenominator,
} from './rational-rule.js';

/** One harmonic: `coef * cos(angle)` or `coef * sin(angle)`. */
interface Harmonic {
  readonly coef: Ex;
  readonly fn: 'sin' | 'cos';
  readonly angle: Ex;
}

/** A product of trigonometric factors has at most this total power for the product-to-sum rules. */
const MAX_TRIG_DEGREE = 24;

/** `Π sin(u)^m cos(v)^n` as a sum of harmonics. */
function toHarmonics(
  factors: readonly { fn: 'sin' | 'cos'; angle: Ex; power: number }[]
): Harmonic[] {
  let sum: Harmonic[] = [{ coef: EX_ONE, fn: 'cos', angle: EX_ZERO }];
  for (const f of factors) {
    for (let i = 0; i < f.power; i++) {
      const next = new Map<string, Harmonic>();
      const push = (h: Harmonic): void => {
        const key = `${h.fn}${h.angle.key}`;
        const old = next.get(key);
        next.set(key, old ? { ...h, coef: exAdd(old.coef, h.coef) } : h);
      };
      for (const h of sum) {
        const half = exMul(EX_HALF, h.coef);
        const plus = exExpand(exAdd(h.angle, f.angle));
        const minus = exExpand(exSub(h.angle, f.angle));
        if (h.fn === f.fn) {
          // cos*cos = (cos(-) + cos(+))/2, sin*sin = (cos(-) - cos(+))/2
          push(harmonic(half, 'cos', minus));
          push(harmonic(f.fn === 'cos' ? half : exNeg(half), 'cos', plus));
        } else {
          // sin(a)cos(b) = (sin(a+b) + sin(a-b))/2
          push(harmonic(half, 'sin', plus));
          push(harmonic(h.fn === 'sin' ? half : exNeg(half), 'sin', minus));
        }
      }
      sum = [...next.values()].filter((h) => !exIs(h.coef, 0));
    }
  }
  return sum.filter((h) => !(h.fn === 'sin' && exIs(h.angle, 0)));
}

/** A harmonic with the sign of the angle normalised. */
function harmonic(coef: Ex, fn: 'sin' | 'cos', angle: Ex): Harmonic {
  const value = exFn(fn, angle);
  if (value.k === 'mul' && exIs(value.args[0], -1) && value.args.length === 2) {
    const call = value.args[1];
    if (call.k === 'fn' && call.name === fn) return { coef: exNeg(coef), fn, angle: call.args[0] };
  }
  return value.k === 'fn' && value.name === fn
    ? { coef, fn, angle: value.args[0] }
    : { coef, fn, angle };
}

/** The parts of `P(x) * exp(q) * Π trig`. */
interface Parts {
  /** The factors that are neither exponential nor trigonometric. */
  readonly rest: Ex;
  /** The exponent, 0 without an exponential. */
  readonly exponent: Ex;
  readonly harmonics: Harmonic[];
}

/** Read `f` as `rest * exp(exponent) * trig`, or null when `f` has neither exp nor sin nor cos. */
function split(f: Ex, x: string): Parts | null {
  const rest: Ex[] = [];
  const exponents: Ex[] = [];
  const trig: { fn: 'sin' | 'cos'; angle: Ex; power: number }[] = [];
  for (const g of exFactors(f)) {
    const base = g.k === 'pow' ? g.base : g;
    const power = g.k === 'pow' ? exInt(g.exp) : 1;
    if (g.k === 'fn' && g.name === 'exp' && exHas(g, x)) exponents.push(g.args[0]);
    else if (g.k === 'pow' && !exHas(g.base, x) && exHas(g.exp, x)) {
      exponents.push(exMul(g.exp, exLog(g.base)));
    } else if (
      base.k === 'fn' &&
      (base.name === 'sin' || base.name === 'cos') &&
      exHas(base, x) &&
      power !== null &&
      power > 0
    ) {
      trig.push({ fn: base.name, angle: base.args[0], power });
    } else rest.push(g);
  }
  if (exponents.length === 0 && trig.length === 0) return null;
  if (trig.reduce((s, t) => s + t.power, 0) > MAX_TRIG_DEGREE) return null;
  return {
    rest: exMul(...rest),
    exponent: exExpand(exAdd(...exponents)),
    harmonics: toHarmonics(trig),
  };
}

/**
 * The antiderivative of `f = R(x) * exp(q) * Π sin/cos`, or null when the shape does not fit.
 * `remaining` integrates what an identity leaves over (a rational function).
 */
export function integrateExpTrig(f: Ex, x: string, remaining: (g: Ex) => Ex | null): Ex | null {
  const parts = split(f, x);
  if (parts === null) return null;
  const q = exPolyCoeffs(parts.exponent, x, 2);
  if (q === null) return null;
  const poly = exPolyCoeffs(parts.rest, x);
  const out: Ex[] = [];
  for (const h of parts.harmonics) {
    const r = exPolyCoeffs(h.angle, x, 2);
    if (r === null) return null;
    const plain = r.length === 1;
    const scale = plain ? exMul(h.coef, exFn(h.fn, h.angle)) : h.coef;
    let F: Ex | null;
    if (plain && q.length === 1) {
      F = remaining(exMul(parts.rest, exExp(parts.exponent)));
    } else if (poly !== null) {
      F = plain ? polyExp(poly, q, x) : polyExpHarmonic(poly, q, h, r, x);
    } else {
      F = plain
        ? rationalExp(parts.rest, q, x, remaining)
        : rationalTrig(parts.rest, q, h, r, x, remaining);
    }
    if (F === null) return null;
    out.push(exMul(scale, F));
  }
  return exAdd(...out);
}

/** `∫ P(x) * exp(a*x + b) dx` or `∫ P(x) * exp(a*x^2 + b*x + c) dx`. */
function polyExp(p: ExPoly, q: ExPoly, x: string): Ex | null {
  if (q.length === 2) return polyExpHarmonic(p, q, null, [EX_ZERO], x);
  const e = exExp(exFromCoeffs(q, x));
  const dq = diffPolyEx(q);
  // P = R' + R*q' + constant
  let rest = trimExPoly(p);
  let R: Ex[] = [];
  while (degPoly(rest) > 0) {
    const term = monomial(fieldNormal(exDiv(rest[rest.length - 1], dq[1])), rest.length - 2);
    R = addPoly(R, term);
    rest = addPoly(rest, scalePolyEx(addPoly(diffPolyEx(term), mulPolyEx(term, dq)), EX_NEG_ONE));
  }
  const head = exMul(exFromCoeffs(R, x), e);
  return rest.length === 0 ? head : exAdd(head, exMul(rest[0], gaussian(q, x)));
}

function monomial(c: Ex, n: number): Ex[] {
  return [...new Array<Ex>(n).fill(EX_ZERO), c];
}

/** `∫ exp(a*x^2 + b*x + c) dx`. */
function gaussian(q: ExPoly, x: string): Ex {
  const [c, b, a] = q;
  const { h, k } = exCompleteSquare(a, b, c);
  const negative = branchSign(a) < 0;
  const root = evenRoot(negative ? exNeg(a) : a);
  return exMul(
    exExp(k),
    exSqrt(EX_PI),
    exPow(exMul(EX_TWO, root), EX_NEG_ONE),
    exFn(negative ? 'erf' : 'erfi', exExpand(exMul(root, exAdd(exSym(x), h))))
  );
}

/** `∫ P(x) * exp(q) * h dx` for linear `q` and a linear angle, or a quadratic angle and no exponential. */
function polyExpHarmonic(
  p: ExPoly,
  q: ExPoly,
  h: Harmonic | null,
  angle: ExPoly,
  x: string
): Ex | null {
  if (q.length === 3) return null;
  if (angle.length === 3) return q.length === 1 && h ? polyFresnel(p, h, angle, x, q[0]) : null;
  const a = q[1] ?? EX_ZERO;
  const c = angle[1] ?? EX_ZERO;
  const theta = exFromCoeffs(angle, x);
  const e = exExp(exFromCoeffs(q, x));
  // ∫ P e^(λx) = Σ (-1)^k P^(k) e^(λx) / λ^(k+1), λ = a + i*c
  const norm = exExpand(exAdd(exPow(a, EX_TWO), exPow(c, EX_TWO)));
  const inv: [Ex, Ex] = [exDiv(a, norm), exNeg(exDiv(c, norm))];
  let power: [Ex, Ex] = inv;
  let d = trimExPoly(p);
  let re: Ex[] = [];
  let im: Ex[] = [];
  for (let k = 0; d.length > 0; k++) {
    const s = exRat(k % 2 === 0 ? 1 : -1);
    re = addPoly(re, scalePolyEx(d, exMul(s, power[0])));
    im = addPoly(im, scalePolyEx(d, exMul(s, power[1])));
    power = [
      exSub(exMul(power[0], inv[0]), exMul(power[1], inv[1])),
      exAdd(exMul(power[0], inv[1]), exMul(power[1], inv[0])),
    ];
    d = diffPolyEx(d);
  }
  const R = exFromCoeffs(re, x);
  const I = exFromCoeffs(im, x);
  if (h === null) return exMul(e, R);
  const [cos, sin] = [exFn('cos', theta), exFn('sin', theta)];
  return exMul(
    e,
    h.fn === 'cos' ? exSub(exMul(R, cos), exMul(I, sin)) : exAdd(exMul(R, sin), exMul(I, cos))
  );
}

/** `∫ P(x) * sin/cos(a*x^2 + b*x + c) dx` with Fresnel integrals. */
function polyFresnel(p: ExPoly, h: Harmonic, r: ExPoly, x: string, k0: Ex): Ex {
  const dr = diffPolyEx(r);
  // The integrand is C*cos(r) + S*sin(r); d(R sin r) = R' sin r + R r' cos r and so on.
  let C = h.fn === 'cos' ? trimExPoly(p) : [];
  let S = h.fn === 'sin' ? trimExPoly(p) : [];
  const angle = exFromCoeffs(r, x);
  const [cos, sin] = [exFn('cos', angle), exFn('sin', angle)];
  const out: Ex[] = [];
  const minus = (a: Ex[], b: Ex[]): Ex[] => addPoly(a, scalePolyEx(b, EX_NEG_ONE));
  while (degPoly(C) > 0 || degPoly(S) > 0) {
    if (degPoly(C) >= degPoly(S)) {
      const term = monomial(fieldNormal(exDiv(C[C.length - 1], dr[1])), C.length - 2);
      out.push(exMul(exFromCoeffs(term, x), sin));
      C = minus(C, mulPolyEx(term, dr));
      S = minus(S, diffPolyEx(term));
    } else {
      const term = monomial(fieldNormal(exNeg(exDiv(S[S.length - 1], dr[1]))), S.length - 2);
      out.push(exMul(exFromCoeffs(term, x), cos));
      S = addPoly(S, mulPolyEx(term, dr));
      C = minus(C, diffPolyEx(term));
    }
  }
  const { h: shift, k } = exCompleteSquare(r[2], r[1], r[0]);
  const s = branchSign(r[2]);
  const a = s < 0 ? exNeg(r[2]) : r[2];
  // ∫cos(a t^2) = sqrt(pi/(2a)) C(sqrt(2a/pi) t); cos is even and sin is odd in the sign of a
  const root = evenRoot(exDiv(exMul(EX_TWO, a), EX_PI));
  const at = exMul(root, exAdd(exSym(x), shift));
  const FC = exDiv(exFn('fresnelC', at), root);
  const FS = exMul(exRat(s < 0 ? -1 : 1), exDiv(exFn('fresnelS', at), root));
  const c0 = C[0] ?? EX_ZERO;
  const s0 = S[0] ?? EX_ZERO;
  const [ck, sk] = [exFn('cos', k), exFn('sin', k)];
  out.push(exMul(c0, exSub(exMul(ck, FC), exMul(sk, FS))));
  out.push(exMul(s0, exAdd(exMul(sk, FC), exMul(ck, FS))));
  return exMul(exExp(k0), exAdd(...out));
}

/** A pole term `c / (x - at)^power`. */
interface Pole {
  readonly c: Ex;
  readonly at: Ex;
  readonly power: number;
}

/** Partial fractions of `R` when its denominator has linear factors only, else null. */
function linearPoles(R: Ex, x: string): { quotient: Ex[]; poles: Pole[] } | null {
  const [n, d] = exNumDen(R);
  if (exPolyCoeffs(n, x) === null) return null;
  const factors = denominatorFactors(structuredDenominator(R, d, x), x);
  if (factors === null || factors.some((f) => degPoly(f.factor) !== 1)) return null;
  let den: Ex[] = [EX_ONE];
  for (const f of factors) den = mulPolyEx(den, powPolyEx(f.factor, f.power));
  const numer = exPolyCoeffs(exCancel(exMul(R, exFromCoeffs(den, x))), x);
  if (numer === null) return null;
  const { quotient, remainder } = divPolyEx(numer, den);
  const poles = partialFractionsEx(remainder, factors).map((t) => ({
    // c/(m*x + b)^k = (c/m^k)/(x - at)^k
    c: exDiv(t.numer[0], exPow(t.factor[1], exRat(t.power))),
    at: fieldNormal(exNeg(exDiv(t.factor[0], t.factor[1]))),
    power: t.power,
  }));
  return { quotient, poles };
}

/** `∫ R(x) * exp(a*x + b) dx` for a rational `R` with real linear poles. */
function rationalExp(R: Ex, q: ExPoly, x: string, remaining: (g: Ex) => Ex | null): Ex | null {
  if (q.length === 3) return rationalGaussian(R, q, x) ?? reducedPoles(R, q, x);
  const split = linearPoles(R, x);
  if (split === null) return reducedPoles(R, q, x);
  const [b, a] = q;
  const e = exExp(exFromCoeffs(q, x));
  const out: Ex[] = [];
  if (split.quotient.length > 0) {
    const F = remaining(exMul(exFromCoeffs(split.quotient, x), e));
    if (F === null) return null;
    out.push(F);
  }
  for (const { c, at, power } of split.poles) {
    // ∫ e^(at)/t^n = -e^(at)/((n-1) t^(n-1)) + a/(n-1) ∫ e^(at)/t^(n-1), t = x - at
    const t = exSub(exSym(x), at);
    let scale = c;
    for (let n = power; n > 1; n--) {
      out.push(exMul(exRat(-1, n - 1), scale, e, exPow(t, exRat(1 - n))));
      scale = exMul(scale, a, exRat(1, n - 1));
    }
    const shift = exExp(exExpand(exAdd(b, exMul(a, at))));
    out.push(exMul(scale, shift, exFn('expIntegralEi', exExpand(exMul(a, t)))));
  }
  return exAdd(...out);
}

/** `∫ x^(-n) * exp(a*x^2 + c) dx`, by parts down to `erf` or `Ei`. */
function rationalGaussian(R: Ex, q: ExPoly, x: string): Ex | null {
  if (!exIs(q[1], 0)) return null;
  const split = linearPoles(R, x);
  if (split === null || split.poles.some((p) => !exIs(p.at, 0))) return null;
  const X = exSym(x);
  const [c0, , a] = q;
  const e = exExp(exFromCoeffs(q, x));
  const out: Ex[] = [];
  let constant: Ex = EX_ZERO;
  for (const pole of split.poles) {
    let scale = pole.c;
    let n = pole.power;
    while (n > 1) {
      // ∫ e^(ax²)/x^n = -e^(ax²)/((n-1)x^(n-1)) + 2a/(n-1) ∫ e^(ax²)/x^(n-2)
      out.push(exMul(exRat(-1, n - 1), scale, e, exPow(X, exRat(1 - n))));
      scale = exMul(scale, EX_TWO, a, exRat(1, n - 1));
      n -= 2;
    }
    if (n === 1) {
      const u = exMul(a, exPow(X, EX_TWO));
      out.push(exMul(EX_HALF, scale, exExp(c0), exFn('expIntegralEi', u)));
    } else constant = exAdd(constant, scale);
  }
  const p = addPoly(split.quotient, [constant]);
  const tail = p.length === 0 ? EX_ZERO : polyExp(p, q, x);
  return tail === null ? null : exAdd(...out, tail);
}

/**
 * `∫ (N/D) exp(q) dx = S exp(q) + c ∫ exp(q)` with a rational `S`: its denominator has every
 * factor of `D` once less, and its numerator follows from linear equations. Null when the integral
 * needs another function.
 */
function reducedPoles(R: Ex, q: ExPoly, x: string): Ex | null {
  const [n, d] = exNumDen(R);
  const numer = exPolyCoeffs(n, x);
  const factors = denominatorFactors(d, x);
  if (numer === null || factors === null || factors.every((f) => f.power === 1)) return null;
  const below = exMul(...factors.map((f) => exPow(exFromCoeffs(f.factor, x), exRat(f.power - 1))));
  const size = factors.reduce((s, f) => s + degPoly(f.factor) * (f.power - 1), 0);
  const all = factors.reduce((s, f) => s + degPoly(f.factor) * f.power, 0);
  const names = Array.from(
    { length: size + Math.max(0, degPoly(numer) - all) + 1 },
    (_, i) => `~s${i}`
  );
  const S = exDiv(
    exFromCoeffs(
      names.map((s) => exSym(s)),
      x
    ),
    below
  );
  const slope = exDiff(exFromCoeffs(q, x), x);
  const unknowns = q.length === 3 ? [...names, '~s'] : names;
  const c = q.length === 3 ? exSym('~s') : EX_ZERO;
  const gap = exNumDen(exSub(exAdd(exDiff(S, x), exMul(slope, S), c), R))[0];
  const equations = exPolyCoeffs(exExpand(gap), x);
  const values = equations && exSolveLinear(equations, unknowns);
  if (!values) return null;
  const table = Object.fromEntries(unknowns.map((s, i) => [s, values[i]]));
  const head = exMul(exSubst(S, table), exExp(exFromCoeffs(q, x)));
  return q.length === 3 ? exAdd(head, exMul(values[values.length - 1], gaussian(q, x))) : head;
}

/** `∫ R(x) * sin/cos(c*x + d) dx` for a rational `R` with real linear poles. */
function rationalTrig(
  R: Ex,
  q: ExPoly,
  h: Harmonic,
  r: ExPoly,
  x: string,
  remaining: (g: Ex) => Ex | null
): Ex | null {
  if (q.length !== 1 || r.length !== 2) return null;
  const split = linearPoles(R, x);
  if (split === null) return null;
  const c = r[1];
  const theta = exFromCoeffs(r, x);
  const trig = { cos: exFn('cos', theta), sin: exFn('sin', theta) };
  const out: Ex[] = [];
  if (split.quotient.length > 0) {
    const F = remaining(exMul(exFromCoeffs(split.quotient, x), trig[h.fn]));
    if (F === null) return null;
    out.push(F);
  }
  for (const pole of split.poles) {
    const t = exSub(exSym(x), pole.at);
    let scale = pole.c;
    let fn = h.fn;
    for (let n = pole.power; n > 1; n--) {
      out.push(exMul(exRat(-1, n - 1), scale, trig[fn], exPow(t, exRat(1 - n))));
      // the derivative of the numerator: cos -> -c*sin, sin -> c*cos
      scale = exMul(scale, c, exRat(fn === 'cos' ? -1 : 1, n - 1));
      fn = fn === 'cos' ? 'sin' : 'cos';
    }
    const phase = exExpand(exAdd(exMul(c, pole.at), r[0]));
    const [cp, sp] = [exFn('cos', phase), exFn('sin', phase)];
    const at = exExpand(exMul(c, t));
    // Ci(c*t) of a negative argument is complex: Ci(|c*t|) has the same derivative.
    const Ci = exFn('cosIntegral', exIs(pole.at, 0) ? at : exFn('abs', at));
    const Si = exFn('sinIntegral', at);
    out.push(
      exMul(
        scale,
        fn === 'cos' ? exSub(exMul(cp, Ci), exMul(sp, Si)) : exAdd(exMul(sp, Ci), exMul(cp, Si))
      )
    );
  }
  return exMul(exExp(q[0]), exAdd(...out));
}
