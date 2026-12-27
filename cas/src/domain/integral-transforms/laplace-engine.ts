/**
 * Rules of the one-sided and two-sided Laplace transform on the time-domain normal form (#1622).
 *
 * @packageDocumentation
 */

import { NoClosedFormError } from '../symbolic-core/no-closed-form.js';
import { binomialBig, factorialBig } from '../symbolic-kernel/bigint-helpers.js';
import {
  type Kx,
  SX_HALF as HALF,
  SX_I as I,
  SX_ONE as ONE,
  SX_PI as PI,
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
  signPower,
  kxSubstitute,
  kxDerivative,
  kxExpand,
} from '../symbolic-kernel/ops.js';
import { decideSign } from '../symbolic-kernel/partial-fractions.js';
import { isZeroKx, kxSimplify } from '../symbolic-kernel/ratio.js';
import { toText } from '../symbolic-kernel/text.js';
import { type Piece, pieceNode, readPieces, shortestForm } from './pieces.js';

/** Real and imaginary part of `(x + i*y)^m` as polynomials in the nodes. */
export function complexPower(x: Kx, y: Kx, m: number): { re: Kx; im: Kx } {
  const re: Kx[] = [];
  const im: Kx[] = [];
  for (let j = 0; j <= m; j++) {
    const term = mul(
      num(binomialBig(m, j)),
      powi(x, m - j),
      powi(y, j),
      signPower(Math.floor(j / 2))
    );
    (j % 2 === 0 ? re : im).push(term);
  }
  return { re: add(...re), im: add(...im) };
}

/** `integral from 0 to infinity of t^p * trig(b*t) * exp(-u*t) dt` without the coefficient. */
function basicIntegral(p: Kx, trig: Piece['trig'], u: Kx): Kx {
  const n = intValue(p);
  if (n !== null && n >= 0) {
    if (trig === null) return mul(num(factorialBig(n)), powi(u, -(n + 1)));
    const { re, im } = complexPower(u, trig.b, n + 1);
    const size = add(powi(u, 2), powi(trig.b, 2));
    const top = trig.fn === 'cos' ? re : im;
    return mul(num(factorialBig(n)), top, powi(size, -(n + 1)));
  }
  const q = add(p, ONE);
  if (n !== null || decideSign(q) !== 1) {
    throw new NoClosedFormError(`the integral of t^(${toText(p)}) does not converge at 0`);
  }
  if (trig === null) return mul(fn('gamma', q), pow(u, neg(q)));
  const size = add(powi(u, 2), powi(trig.b, 2));
  const angle = mul(q, fn('atan', div(trig.b, u)));
  return mul(fn('gamma', q), pow(size, neg(mul(HALF, q))), fn(trig.fn, angle));
}

/** Transforms of a special factor `f(b*t^m)`; each entry gets `b` and `s`. */
const SPECIAL: ReadonlyArray<{
  readonly name: string;
  readonly power: '1' | '1/2' | '-1/2' | '-1';
  readonly rule: (b: Kx, s: Kx) => Kx;
}> = [
  {
    name: 'erf',
    power: '1',
    rule: (b, s) =>
      mul(
        exp(div(powi(s, 2), mul(num(4), powi(b, 2)))),
        fn('erfc', div(s, mul(num(2), b))),
        powi(s, -1)
      ),
  },
  {
    name: 'erfc',
    power: '1',
    rule: (b, s) =>
      mul(
        sub(
          ONE,
          mul(exp(div(powi(s, 2), mul(num(4), powi(b, 2)))), fn('erfc', div(s, mul(num(2), b))))
        ),
        powi(s, -1)
      ),
  },
  { name: 'erf', power: '1/2', rule: (b, s) => div(b, mul(s, sqrt(add(s, powi(b, 2))))) },
  {
    name: 'erfc',
    power: '1/2',
    rule: (b, s) => sub(powi(s, -1), div(b, mul(s, sqrt(add(s, powi(b, 2)))))),
  },
  { name: 'erfc', power: '-1/2', rule: (b, s) => mul(exp(mul(num(-2), b, sqrt(s))), powi(s, -1)) },
  {
    name: 'erf',
    power: '-1/2',
    rule: (b, s) => mul(sub(ONE, exp(mul(num(-2), b, sqrt(s)))), powi(s, -1)),
  },
  {
    name: 'expIntegralE1',
    power: '1',
    rule: (b, s) => mul(fn('log', add(ONE, div(s, b))), powi(s, -1)),
  },
  {
    name: 'sin',
    power: '1/2',
    rule: (b, s) =>
      mul(HALF, b, sqrt(PI), pow(s, num(-3, 2)), exp(neg(div(powi(b, 2), mul(num(4), s))))),
  },
  {
    name: 'floor',
    power: '1',
    rule: (b, s) => powi(mul(s, sub(exp(div(s, b)), ONE)), -1),
  },
];

/** Transform of `besselJ(nu, b*t)` or `besselI(nu, b*t)`. */
function besselRule(name: string, nu: Kx, b: Kx, s: Kx): Kx {
  const square = name === 'besselJ' ? add(powi(s, 2), powi(b, 2)) : sub(powi(s, 2), powi(b, 2));
  const root = sqrt(square);
  const gap = name === 'besselJ' ? sub(root, s) : sub(s, root);
  return mul(pow(div(gap, b), nu), powi(root, -1));
}

/** The transform of one special factor (`rest` of a piece) times `t^p`, in the variable `s`. */
function specialTransform(rest: Kx, p: Kx, t: string, s: Kx): Kx | null {
  const n = intValue(p);
  if (rest.kind === 'fn') {
    const arg = rest.args[rest.args.length - 1];
    const power = powerOf(arg, t);
    if (power !== null && decideSign(power.rest) === 1) {
      const b = power.rest;
      let base: Kx | null = null;
      if ((rest.name === 'besselJ' || rest.name === 'besselI') && !containsSym(rest.args[0], t)) {
        if (power.e.key === '1') base = besselRule(rest.name, rest.args[0], b, s);
        else if (power.e.key === '1/2') {
          // t^(nu/2) J_nu(b sqrt(t)) is (b/2)^nu s^(-nu-1) exp(-b^2/(4 s)).
          const nu = rest.args[0];
          const extra = sub(p, mul(HALF, nu));
          const k = intValue(extra);
          if (k !== null && k >= 0) {
            const sign = rest.name === 'besselJ' ? num(-1, 4) : num(1, 4);
            const image = mul(
              pow(mul(HALF, b), nu),
              pow(s, neg(add(nu, ONE))),
              exp(mul(sign, powi(b, 2), powi(s, -1)))
            );
            return derivativeRule(image, k, s);
          }
        }
      }
      if (rest.name === 'cos' && power.e.key === '1/2' && p.key === '-1/2') {
        return mul(sqrt(div(PI, s)), exp(neg(div(powi(b, 2), mul(num(4), s)))));
      }
      if (rest.args.length === 1) {
        const entry = SPECIAL.find((r) => r.name === rest.name && r.power === power.e.key);
        if (entry) base = entry.rule(b, s);
      }
      if (base !== null && n !== null && n >= 0) return derivativeRule(base, n, s);
    }
    if (rest.name === 'exp' && power !== null && power.e.key === '-1') {
      const a = neg(power.rest);
      if (decideSign(a) !== 1) return null;
      const root = mul(num(2), sqrt(mul(a, s)));
      if (p.key === '-1/2') return mul(sqrt(div(PI, s)), exp(neg(root)));
      if (p.key === '-3/2') return mul(sqrt(div(PI, a)), exp(neg(root)));
      const nu = add(p, ONE);
      return mul(num(2), pow(div(a, s), mul(HALF, nu)), fn('besselK', nu, root));
    }
  }
  if (rest.kind === 'pow' && intValue(rest.exp) === -1 && n === 0) {
    // 1/(t + a): exp(a s) E1(a s).
    const l = linearParts(rest.base, t);
    if (l !== null) {
      const a = div(l.b, l.a);
      if (decideSign(a) === 1) {
        return mul(powi(l.a, -1), exp(mul(a, s)), fn('expIntegralE1', mul(a, s)));
      }
    }
  }
  return null;
}

/** `L[t^n f] = (-1)^n F^(n)`. */
function derivativeRule(image: Kx, n: number, s: Kx): Kx {
  if (n === 0) return image;
  const name = s.kind === 'sym' ? s.name : '';
  if (name === '') throw new NoClosedFormError('internal: the image variable must be a symbol');
  let out = image;
  for (let i = 0; i < n; i++) out = kxSimplify(neg(kxDerivative(out, name)));
  return out;
}

/** A symbol that no user expression can hold. */
const DUMMY = '__s';

/** The image of a piece on `[0, infinity)`, as a function of the node `s`. */
function halfLineImage(piece: Piece, t: string, s: Kx): Kx {
  const u = sub(s, piece.alpha);
  if (piece.logs > 0) {
    if (piece.trig !== null || !isZeroNode(piece.quad) || piece.rest.key !== '1') {
      throw new NoClosedFormError('log(t) times an oscillating factor');
    }
    // log(t)^k t^p comes from the k-th derivative of the image of t^p in p.
    const p = '__p';
    let image: Kx = mul(fn('gamma', add(sym(p), ONE)), pow(u, neg(add(sym(p), ONE))));
    for (let i = 0; i < piece.logs; i++) image = kxDerivative(image, p);
    if (decideSign(add(piece.p, ONE)) !== 1) {
      throw new NoClosedFormError('the integral does not converge at 0');
    }
    return mul(piece.c, kxSubstitute(image, p, piece.p));
  }
  if (piece.rest.key !== '1') {
    if (piece.trig !== null || !isZeroNode(piece.quad)) {
      throw new NoClosedFormError(`no rule for ${toText(pieceNode(piece, t))}`);
    }
    const image = specialTransform(piece.rest, piece.p, t, sym(DUMMY));
    if (image === null) throw new NoClosedFormError(`no rule for ${toText(pieceNode(piece, t))}`);
    return mul(piece.c, kxSubstitute(image, DUMMY, u));
  }
  if (!isZeroNode(piece.quad)) {
    const q = neg(piece.quad);
    const n = intValue(piece.p);
    if (decideSign(q) !== 1 || n === null || n < 0 || piece.trig !== null) {
      throw new NoClosedFormError(`no rule for ${toText(pieceNode(piece, t))}`);
    }
    const v = sym(DUMMY);
    const image = mul(
      HALF,
      sqrt(div(PI, q)),
      exp(div(powi(v, 2), mul(num(4), q))),
      fn('erfc', div(v, mul(num(2), sqrt(q))))
    );
    return mul(piece.c, kxSubstitute(derivativeRule(image, n, v), DUMMY, u));
  }
  return mul(piece.c, basicIntegral(piece.p, piece.trig, u));
}

/** The pieces of `f(t + a)` for a piece `f` of polynomial times exponential times sine. */
function shifted(piece: Piece, a: Kx, t: string): Piece[] {
  const n = intValue(piece.p);
  if (n === null || n < 0 || piece.logs > 0 || piece.rest.key !== '1') {
    throw new NoClosedFormError(`no rule for ${toText(pieceNode(piece, t))} on a shifted window`);
  }
  const x = add(sym(t), a);
  const moved = kxSubstitute(pieceNode({ ...piece, lo: null, hi: null }, t), t, x);
  return [...readPieces(moved, t, 'real').pieces];
}

/** The transform of a piece over `[from, infinity)`. */
function tailImage(piece: Piece, from: Kx, t: string, s: Kx): Kx {
  if (isZeroNode(from)) return halfLineImage(piece, t, s);
  const image = add(...shifted(piece, from, t).map((p) => halfLineImage(p, t, s)));
  return mul(exp(neg(mul(from, s))), kxSimplify(image));
}

/** `log(x + i*y)` for `x >= 0`, in real functions. */
function complexLog(x: Kx, y: Kx): { re: Kx; im: Kx } {
  if (isZeroNode(y)) return { re: fn('log', x), im: ZERO };
  if (isZeroNode(x)) {
    return { re: fn('log', fn('abs', y)), im: mul(HALF, PI, fn('sign', y)) };
  }
  return {
    re: mul(HALF, fn('log', add(powi(x, 2), powi(y, 2)))),
    im: fn('atan', div(y, x)),
  };
}

/** A term `c * t^(-n) * exp(-(x + i*y)*t)` of an integral over `[0, infinity)`, with `n >= 1`. */
export interface ReciprocalTerm {
  readonly c: Kx;
  readonly n: number;
  readonly x: Kx;
  readonly y: Kx;
}

/**
 * `integral from 0 to infinity of the sum of the terms dt`. Each term diverges at 0, so the sum
 * exists only when the singular parts cancel; the function throws when they do not.
 */
export function reciprocalIntegral(terms: readonly ReciprocalTerm[]): Kx {
  const highest = Math.max(...terms.map((t) => t.n));
  const node = (t: ReciprocalTerm): Kx => add(t.x, mul(I, t.y));
  for (let m = 1; m <= highest; m++) {
    // The coefficient of t^(-m) in the sum.
    const singular = terms
      .filter((t) => t.n >= m)
      .map((t) => mul(t.c, powi(neg(node(t)), t.n - m), num(1n, factorialBig(t.n - m))));
    if (!isZeroKx(add(...singular))) {
      throw new NoClosedFormError('the integral does not converge at 0');
    }
  }
  return add(
    ...terms.map((t) => {
      const log = complexLog(t.x, t.y);
      const weight = mul(t.c, powi(neg(node(t)), t.n - 1), num(1n, factorialBig(t.n - 1)));
      return mul(kxExpand(weight), sub(harmonicRat(t.n - 1), add(log.re, mul(I, log.im))));
    })
  );
}

/** `1 + 1/2 + ... + 1/n`; the terms `-eulerGamma` of the digamma values cancel in the sum. */
function harmonicRat(n: number): Kx {
  return add(...Array.from({ length: n }, (_, k) => num(1, k + 1)));
}

/** `sum of c t^(-n) exp(alpha t) trig(b t)` over `[0, infinity)` against `exp(-s t)`. */
function reciprocalImage(pieces: readonly Piece[], s: Kx): Kx {
  const terms: ReciprocalTerm[] = [];
  for (const p of pieces) {
    if (p.rest.key !== '1' || p.logs > 0 || !isZeroNode(p.quad)) {
      throw new NoClosedFormError('no rule for the quotient by a power of t');
    }
    const n = -intValue(p.p)!;
    const x = sub(s, p.alpha);
    if (p.trig === null) {
      terms.push({ c: p.c, n, x, y: ZERO });
      continue;
    }
    const half = mul(HALF, p.c, p.trig.fn === 'cos' ? ONE : neg(I));
    terms.push(
      { c: half, n, x, y: neg(p.trig.b) },
      { c: p.trig.fn === 'cos' ? half : neg(half), n, x, y: p.trig.b }
    );
  }
  return kxExpand(reciprocalIntegral(terms));
}

/** Group the terms of an image by their factor `exp(...)` and simplify each group. */
export function tidyByExponential(x: Kx, s: string): Kx {
  const groups = new Map<string, { factor: Kx; terms: Kx[] }>();
  for (const term of x.kind === 'add' ? x.args : [x]) {
    const factors = term.kind === 'mul' ? term.args : [term];
    const e = factors.find((f) => f.kind === 'fn' && f.name === 'exp' && containsSym(f, s));
    const key = e?.key ?? '1';
    const known = groups.get(key) ?? { factor: e ?? ONE, terms: [] };
    known.terms.push(e ? mul(...factors.filter((f) => f !== e)) : term);
    groups.set(key, known);
  }
  return add(...[...groups.values()].map((g) => mul(shortestForm(add(...g.terms)), g.factor)));
}

/** Image of the impulses: `dirac^(k)(t - at)` gives `s^k exp(-s*at)`. */
function impulseImage(c: Kx, k: number, at: Kx, s: Kx): Kx {
  return mul(c, powi(s, k), exp(neg(mul(s, at))));
}

/** Unknown functions `y(t)` and their derivatives, by linearity. */
function unknownImage(term: Kx, t: string, s: Kx): Kx | null {
  const factors = term.kind === 'mul' ? term.args : [term];
  const inside = factors.filter((f) => containsSym(f, t));
  if (inside.length !== 1) return null;
  const f = inside[0];
  if (f.kind !== 'fn') return null;
  let y = f;
  let order = 0;
  if ((f.name === 'diff' || f.name === 'derivative') && (f.args[1]?.key ?? t) === t) {
    const k = f.args.length === 3 ? intValue(f.args[2]) : 1;
    if (k === null || k < 1 || f.args[0].kind !== 'fn') return null;
    order = k;
    y = f.args[0];
  }
  if (y.args.length !== 1 || y.args[0].key !== t || KNOWN_CALLS.has(y.name)) return null;
  const outer = mul(...factors.filter((g) => g !== f));
  const image = [mul(powi(s, order), fn('laplace', y, sym(t), s))];
  for (let k = 0; k < order; k++) {
    // The initial values are y(0), Dy(0), D2y(0), ... (the names of MATLAB's dsolve).
    const name = k === 0 ? y.name : k === 1 ? `D${y.name}` : `D${k}${y.name}`;
    image.push(neg(mul(powi(s, order - 1 - k), fn(name, ZERO))));
  }
  return mul(outer, add(...image));
}

/** One-argument calls that are functions with known values, not unknown functions. */
export const KNOWN_CALLS: ReadonlySet<string> = /* @__PURE__ */ new Set([
  ...['exp', 'log', 'sin', 'cos', 'sinh', 'cosh', 'tanh', 'coth', 'sech', 'csch', 'abs', 'sign'],
  ...['heaviside', 'unitStep', 'dirac', 'diracComb', 'gamma', 'digamma', 'erf', 'erfc', 'erfi'],
  ...['asin', 'acos', 'atan', 'asinh', 'acosh', 'atanh', 'floor', 'ceil', 'round', 'fix', 'zeta'],
  ...['expIntegralE1', 'harmonicNumber', 'dawson', 'lgamma'],
]);

/** `integral from 0 to infinity of x(t) exp(-s t) dt`. An impulse at 0 counts in full. */
export function laplaceCore(x: Kx, t: string, s: Kx): Kx {
  const unknown: Kx[] = [];
  const known: Kx[] = [];
  const expanded = kxExpand(x);
  for (const term of expanded.kind === 'add' ? expanded.args : [expanded]) {
    const image = unknownImage(term, t, s);
    if (image === null) known.push(term);
    else unknown.push(image);
  }
  const { pieces, impulses } = readPieces(add(...known), t, 'real');
  const out: Kx[] = [...unknown];
  const reciprocal: Piece[] = [];
  for (const p of pieces) {
    const power = intValue(p.p);
    if (power !== null && power < 0 && p.rest.key === '1') {
      const lo = p.lo === null ? ZERO : p.lo;
      if (p.hi === null && decideSign(lo) !== 1) {
        reciprocal.push(p);
        continue;
      }
    }
    const loSign = p.lo === null ? 0 : decideSign(p.lo);
    if (loSign === null) throw new NoClosedFormError(`the sign of ${toText(p.lo!)} is unknown`);
    const from = loSign === 1 ? p.lo! : ZERO;
    if (p.hi !== null) {
      const s2 = decideSign(p.hi);
      if (s2 === null) throw new NoClosedFormError(`the sign of ${toText(p.hi)} is unknown`);
      if (s2 <= 0) continue;
    }
    out.push(tailImage(p, from, t, s));
    if (p.hi !== null) out.push(neg(tailImage(p, p.hi, t, s)));
  }
  if (reciprocal.length > 0) out.push(reciprocalImage(reciprocal, s));
  for (const { c, order, at } of impulses) {
    const sign = decideSign(at);
    if (sign === null) throw new NoClosedFormError(`the sign of ${toText(at)} is unknown`);
    if (sign >= 0) out.push(impulseImage(c, order, at, s));
  }
  return s.kind === 'sym' ? tidyByExponential(add(...out), s.name) : shortestForm(add(...out));
}

/** `integral from 0 to infinity of x(t) dt` for a function that decays exponentially. */
export function decayingIntegral(x: Kx, t: string): Kx {
  const { pieces } = readPieces(x, t, 'real');
  for (const p of pieces) {
    const decays =
      p.hi !== null || decideSign(p.alpha) === -1 || decideSign(p.quad) === -1 || decaysFast(p, t);
    if (!decays) {
      throw new NoClosedFormError(`the integral of ${toText(pieceNode(p, t))} may not converge`);
    }
  }
  return laplaceCore(x, t, ZERO);
}

/** True for a factor `erfc`, `expIntegralE1` or `besselK` of a multiple of `t`. */
function decaysFast(p: Piece, t: string): boolean {
  return (
    isZeroNode(p.alpha) &&
    p.rest.kind === 'fn' &&
    ['erfc', 'expIntegralE1', 'besselK'].includes(p.rest.name) &&
    linearParts(p.rest.args[p.rest.args.length - 1], t) !== null
  );
}

/** `integral over the line of x(t) exp(-s t) dt`, for functions with a common strip. */
export function bilateralCore(x: Kx, t: string, s: string): Kx {
  const { pieces, impulses } = readPieces(x, t, 'real');
  const variable = sym(s);
  const out: Kx[] = [];
  for (const p of pieces) {
    if (!isZeroNode(p.quad) && p.lo === null && p.hi === null) {
      out.push(gaussianLine(p, variable));
      continue;
    }
    if (p.lo === null && p.hi === null) {
      throw new NoClosedFormError(`${toText(pieceNode(p, t))} has no region of convergence`);
    }
    if (p.lo !== null) {
      out.push(tailImage(p, p.lo, t, variable));
      if (p.hi !== null) out.push(neg(tailImage(p, p.hi, t, variable)));
      continue;
    }
    // (-inf, hi]: reflect t, and evaluate at -s.
    const reflected = readPieces(
      kxSubstitute(pieceNode({ ...p, lo: null, hi: null }, t), t, neg(sym(t))),
      t,
      'real'
    ).pieces;
    const sign = intValue(p.p) === null ? ONE : null;
    if (sign !== null && !isZeroNode(p.hi!)) {
      throw new NoClosedFormError('no rule for a fractional power on a shifted window');
    }
    for (const r of reflected) {
      out.push(kxSubstitute(tailImage(r, neg(p.hi!), t, sym(DUMMY)), DUMMY, neg(variable)));
    }
  }
  for (const { c, order, at } of impulses) out.push(impulseImage(c, order, at, variable));
  return tidyByExponential(add(...out), s);
}

/** `integral over the line of c t^n exp(alpha t + quad t^2) trig exp(-s t) dt`. */
function gaussianLine(p: Piece, s: Kx): Kx {
  const n = intValue(p.p);
  const q = neg(p.quad);
  if (n === null || n < 0 || p.rest.key !== '1' || p.trig !== null || p.logs > 0) {
    throw new NoClosedFormError('no rule for this Gaussian integral');
  }
  if (decideSign(q) !== 1) throw new NoClosedFormError('the Gaussian integral does not converge');
  return mul(p.c, gaussianMoment(n, q, sub(p.alpha, s)));
}

/** `integral over the line of t^n exp(-q t^2 + v t) dt` for `Re q > 0`. */
export function gaussianMoment(n: number, q: Kx, v: Kx): Kx {
  const mean = div(v, mul(num(2), q));
  const terms: Kx[] = [];
  let double = 1n;
  for (let k = 0; 2 * k <= n; k++) {
    if (k > 0) double *= BigInt(2 * k - 1);
    terms.push(
      mul(num(binomialBig(n, 2 * k) * double), powi(mul(num(2), q), -k), powi(mean, n - 2 * k))
    );
  }
  return mul(sqrt(div(PI, q)), exp(div(kxExpand(powi(v, 2)), mul(num(4), q))), add(...terms));
}
