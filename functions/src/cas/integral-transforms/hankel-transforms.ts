/**
 * Symbolic Hankel transform and its inverse (#1622).
 *
 * @packageDocumentation
 */

import { NoClosedFormError } from '../symbolic-core/no-closed-form.js';
import {
  type Kx,
  SX_HALF as HALF,
  SX_ONE as ONE,
  SX_PI as PI,
  SX_TWO as TWO,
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
  powerOf,
  kxSubstitute,
  kxDerivative,
  kxExpand,
  kxPolynomial,
} from '../symbolic-kernel/ops.js';
import { decideSign } from '../symbolic-kernel/partial-fractions.js';
import { isZeroKx, kxSimplify } from '../symbolic-kernel/ratio.js';
import { toText } from '../symbolic-kernel/text.js';
import { laplaceCore } from './laplace-engine.js';
import { type Piece, pieceNode, readPieces, tidyImage } from './pieces.js';
import {
  numberNode,
  requireDistinct,
  requireOptions,
  requireTransformVariable,
  transformText,
} from './transform-input.js';

/** `integral from 0 to a of r^p J_nu(s r) dr` for `p = nu + 1 + 2k`. */
function windowBessel(p: Kx, nu: Kx, a: Kx, s: Kx): Kx {
  const k = intValue(mul(HALF, sub(sub(p, nu), ONE)));
  if (k === null || k < 0) throw new NoClosedFormError(`no rule for the power ${toText(p)}`);
  const lead = mul(pow(a, p), fn('besselJ', add(nu, ONE), mul(a, s)), powi(s, -1));
  if (k === 0) return lead;
  const rest = windowBessel(sub(p, ONE), add(nu, ONE), a, s);
  return sub(lead, mul(num(2 * k), powi(s, -1), rest));
}

/** `K_mu(x)` with the closed form of order 1/2. */
function besselKNode(mu: Kx, x: Kx): Kx {
  const order = decideSign(mu) === -1 ? neg(mu) : mu;
  if (order.key === '1/2') return mul(sqrt(div(PI, mul(TWO, x))), exp(neg(x)));
  return fn('besselK', order, x);
}

/** `integral from 0 to infinity of piece(r) J_nu(s r) r dr`. */
function hankelPiece(piece: Piece, nu: Kx, r: string, s: Kx): Kx {
  const fail = (): NoClosedFormError =>
    new NoClosedFormError(`no rule for ${toText(pieceNode(piece, r))}`);
  if (piece.logs > 0) throw fail();
  const m = piece.p;
  const smooth = piece.trig === null && piece.rest.key === '1';
  const lo = piece.lo !== null && isZeroNode(piece.lo) ? null : piece.lo;
  const plain = smooth && isZeroNode(piece.alpha) && isZeroNode(piece.quad);
  const circle = circleRule(piece, nu, r, s);
  if (circle !== null) return mul(piece.c, circle);
  if (piece.hi !== null || lo !== null) {
    if (!plain) throw fail();
    const at = (x: Kx): Kx => windowBessel(add(m, ONE), nu, x, s);
    if (piece.hi !== null)
      return mul(piece.c, lo === null ? at(piece.hi) : sub(at(piece.hi), at(lo)));
    throw fail();
  }
  if (plain) {
    // 2^(m+1) s^(-m-2) gamma((nu+m)/2 + 1)/gamma((nu-m)/2), for -nu - 2 < m < -1/2.
    if (decideSign(add(m, nu, TWO)) !== 1 || decideSign(add(m, HALF)) !== -1) {
      throw new NoClosedFormError(
        `the integral of ${toText(pieceNode(piece, r))} does not converge`
      );
    }
    return mul(
      piece.c,
      pow(TWO, add(m, ONE)),
      pow(s, neg(add(m, TWO))),
      fn('gamma', add(mul(HALF, add(nu, m)), ONE)),
      powi(fn('gamma', mul(HALF, sub(nu, m))), -1)
    );
  }
  if (smooth && isZeroNode(piece.alpha)) {
    // r^(nu + 2k) exp(-q r^2): k derivatives in q.
    const q = neg(piece.quad);
    const k = intValue(mul(HALF, sub(m, nu)));
    if (decideSign(q) !== 1 || k === null || k < 0) throw fail();
    const name = '__q';
    const Q = sym(name);
    let image: Kx = mul(
      pow(s, nu),
      pow(mul(TWO, Q), neg(add(nu, ONE))),
      exp(neg(div(powi(s, 2), mul(num(4), Q))))
    );
    for (let j = 0; j < k; j++) image = neg(kxDerivative(image, name));
    return mul(piece.c, kxSimplify(kxSubstitute(image, name, q)));
  }
  if (smooth && isZeroNode(piece.quad)) {
    const a = neg(piece.alpha);
    const n = intValue(add(m, ONE));
    if (decideSign(a) !== 1 || n === null || n < 0) throw fail();
    const name = '__a';
    const kernel = fn('besselJ', nu, mul(s, sym(r)));
    const image = laplaceCore(mul(powi(sym(r), n), kernel), r, sym(name));
    return mul(piece.c, kxSimplify(kxSubstitute(image, name, a)));
  }
  if (piece.trig !== null && isZeroNode(piece.alpha) && isZeroNode(piece.quad)) {
    // sin(b r)/r and cos(b r)/r for order 0.
    if (piece.rest.key !== '1' || !isZeroNode(nu) || intValue(m) !== -1) throw fail();
    const { b } = piece.trig;
    const gap = piece.trig.fn === 'sin' ? sub(b, s) : sub(s, b);
    const square =
      piece.trig.fn === 'sin' ? sub(powi(b, 2), powi(s, 2)) : sub(powi(s, 2), powi(b, 2));
    return mul(piece.c, fn('heaviside', gap), pow(square, num(-1, 2)));
  }
  const special = quotientRule(piece, nu, r, s);
  if (special === null) throw fail();
  return mul(piece.c, special);
}

/** `r^nu / (r^2 + a^2)^(mu + 1)`, and the Bessel factors of the inverse rules. */
function quotientRule(piece: Piece, nu: Kx, r: string, s: Kx): Kx | null {
  const { rest, p: m } = piece;
  if (piece.trig !== null || !isZeroNode(piece.alpha) || !isZeroNode(piece.quad)) return null;
  if (rest.kind === 'pow' && !containsSym(rest.exp, r) && isZeroNode(sub(m, nu))) {
    const c = kxPolynomial(rest.base, r);
    if (c === null || c.length !== 3 || !isZeroNode(c[1])) return null;
    const square = div(c[0], c[2]);
    const mu = sub(neg(rest.exp), ONE);
    if (decideSign(square) !== 1 || decideSign(c[2]) !== 1) return null;
    if (decideSign(sub(add(mul(TWO, mu), num(3, 2)), nu)) !== 1) return null;
    const a = sqrt(square);
    return mul(
      pow(c[2], rest.exp),
      pow(a, sub(nu, mu)),
      pow(s, mu),
      besselKNode(sub(nu, mu), mul(a, s)),
      powi(mul(pow(TWO, mu), fn('gamma', add(mu, ONE))), -1)
    );
  }
  if (rest.kind === 'fn' && (rest.name === 'besselJ' || rest.name === 'besselK')) {
    const power = powerOf(rest.args[1], r);
    if (power === null || power.e.key !== '1' || decideSign(power.rest) !== 1) return null;
    const a = power.rest;
    const order = rest.args[0];
    const same = (x: Kx, y: Kx): boolean => isZeroNode(kxExpand(sub(x, y)));
    if (rest.name === 'besselK') {
      // r^m K_(nu - m)(a r) and the first rule are a transform pair.
      if (!same(sub(nu, m), order) && !same(sub(m, nu), order)) return null;
      if (decideSign(add(m, ONE)) !== 1) return null;
      return mul(
        pow(TWO, m),
        fn('gamma', add(m, ONE)),
        pow(a, sub(m, nu)),
        pow(s, nu),
        pow(add(powi(s, 2), powi(a, 2)), neg(add(m, ONE)))
      );
    }
    // r^(-l - 1) J_(nu + l + 1)(a r) and the disk rule are a transform pair.
    const l = neg(add(m, ONE));
    if (decideSign(add(l, ONE)) !== 1 || !same(order, add(nu, l, ONE))) return null;
    return mul(
      pow(s, nu),
      pow(sub(powi(a, 2), powi(s, 2)), l),
      fn('heaviside', sub(a, s)),
      powi(mul(pow(TWO, l), fn('gamma', add(l, ONE)), pow(a, add(nu, l, ONE))), -1)
    );
  }
  return null;
}

/** `r^nu (a^2 - r^2)^l` on `[0, a]` (Sonine's integral), with the closed forms of `l = +-1/2`. */
function circleRule(piece: Piece, nu: Kx, r: string, s: Kx): Kx | null {
  const { rest, lo, hi } = piece;
  if (rest.kind !== 'pow' || hi === null || (lo !== null && !isZeroNode(lo))) return null;
  if (piece.trig !== null || !isZeroNode(piece.alpha) || !isZeroNode(piece.quad)) return null;
  if (!isZeroNode(kxExpand(sub(piece.p, nu))) || containsSym(rest.exp, r)) return null;
  const c = kxPolynomial(rest.base, r);
  if (c === null || c.length !== 3 || !isZeroNode(c[1]) || decideSign(c[2]) !== -1) return null;
  if (!isZeroKx(sub(powi(hi, 2), div(c[0], neg(c[2]))))) return null;
  const l = rest.exp;
  if (decideSign(add(l, ONE)) !== 1) return null;
  const x = mul(hi, s);
  const scale = pow(neg(c[2]), l);
  if (isZeroNode(nu) && l.key === '-1/2') return mul(scale, fn('sin', x), powi(s, -1));
  if (isZeroNode(nu) && l.key === '1/2') {
    return mul(scale, sub(fn('sin', x), mul(x, fn('cos', x))), powi(s, -3));
  }
  const order = add(nu, l, ONE);
  return mul(
    scale,
    pow(TWO, l),
    fn('gamma', add(l, ONE)),
    pow(s, neg(add(l, ONE))),
    pow(hi, order),
    fn('besselJ', order, x)
  );
}

/** `integral from 0 to infinity of f(r) J_nu(s r) r dr`. */
export function hankelCore(f: Kx, nu: Kx, r: string, s: Kx): Kx {
  const { pieces, impulses } = readPieces(mul(f, fn('heaviside', sym(r))), r, 'real');
  const out = pieces.map((p) => hankelPiece(p, nu, r, s));
  for (const { c, order, at } of impulses) {
    if (decideSign(at) !== 1) throw new NoClosedFormError('an impulse must lie at r > 0');
    let kernel: Kx = mul(fn('besselJ', nu, mul(s, sym(r))), sym(r));
    for (let k = 0; k < order; k++) kernel = neg(kxDerivative(kernel, r));
    out.push(mul(c, kxSubstitute(kernel, r, at)));
  }
  return add(...out);
}

/** Options of the Hankel transform pair. */
export interface HankelTransformOptions {
  /** The order `nu >= 0` of the Bessel function. Default 0. */
  readonly order?: number;
}

function run(
  caller: string,
  expr: string,
  from: string,
  to: string,
  options: HankelTransformOptions | undefined
): string {
  const a = requireTransformVariable(from, caller, 'the first variable');
  const b = requireTransformVariable(to, caller, 'the transform variable');
  requireDistinct([a, b], caller);
  requireOptions(options, ['order'], caller);
  const order = options?.order ?? 0;
  const nu = numberNode(order, caller, 'order');
  if (order < 0) throw new RangeError(`${caller}: order must not be negative, got ${order}`);
  return transformText(caller, expr, { variables: [], positive: [a, b] }, (f) =>
    tidyImage(hankelCore(f, nu, a, sym(b)), b)
  );
}

/**
 * The Hankel transform `integral from 0 to infinity of f(r)*besselJ(nu, r*s)*r dr`, for `s > 0`.
 *
 * The rules cover powers, exponentials and Gaussians times powers, windows, `sqrt(a^2 - r^2)`,
 * `(r^2 + a^2)^(-m)`, `sin(b*r)/r`, Bessel functions and impulses.
 *
 * @param expr - the expression in `r`
 * @param r - the radius variable
 * @param s - the variable of the transform
 * @param options - `order`, the order of the Bessel function, default 0
 * @returns the text of the transform
 * @throws {NoClosedFormError} when no rule applies or the integral diverges
 */
export function HankelTransform(
  expr: string,
  r: string,
  s: string,
  options?: HankelTransformOptions
): string {
  return run('HankelTransform', expr, r, s, options);
}

/**
 * The inverse Hankel transform. The transform of a fixed order is its own inverse, so the rules
 * are those of {@link HankelTransform}.
 *
 * @param expr - the expression in `s`
 * @param s - the variable of the image
 * @param r - the radius variable
 * @param options - `order`, the order of the Bessel function, default 0
 * @returns the text of the inverse transform
 * @throws {NoClosedFormError} when no rule applies or the integral diverges
 */
export function InverseHankelTransform(
  expr: string,
  s: string,
  r: string,
  options?: HankelTransformOptions
): string {
  return run('InverseHankelTransform', expr, s, r, options);
}
