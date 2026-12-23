/**
 * Symbolic Hilbert transform and its inverse (#1622).
 *
 * @packageDocumentation
 */

import { NoClosedFormError } from '../symbolic-core/no-closed-form.js';
import { factorialBig } from '../symbolic-kernel/bigint-helpers.js';
import {
  type Kx,
  SX_I as I,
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
import { complexParts, signPower, kxSubstitute, kxDerivative } from '../symbolic-kernel/ops.js';
import { decideSign, partialFractionsOf, poleNode } from '../symbolic-kernel/partial-fractions.js';
import { toText } from '../symbolic-kernel/text.js';
import { gaussianMoment } from './laplace-engine.js';
import { type Piece, pieceNode, readPieces, tidyImage } from './pieces.js';
import { requireDistinct, requireTransformVariable, transformText } from './transform-input.js';

const unknown = (p: Piece, t: string): NoClosedFormError =>
  new NoClosedFormError(`no rule for ${toText(pieceNode(p, t))}`);

/** `R(t) exp(i b t)` with a rational `R` that vanishes at infinity, or a constant `R`. */
function rationalHilbert(R: Kx, b: Kx, t: string, x: Kx): Kx | null {
  const sign = isZeroNode(b) ? 0 : decideSign(b);
  const wave = exp(mul(I, b, sym(t)));
  if (!containsSym(R, t)) {
    if (sign === 0) return ZERO;
    const direction = sign === null ? fn('sign', b) : num(sign);
    return mul(neg(I), direction, R, kxSubstitute(wave, t, x));
  }
  const form = partialFractionsOf(R, t);
  if (form === null || sign === null || form.polynomial.length > 1) return null;
  const constant = form.polynomial[0] ?? ZERO;
  const out: Kx[] = [];
  if (!isZeroNode(constant)) out.push(rationalHilbert(constant, b, t, x)!);
  // Close the contour of PV integral R(t) e^(ibt)/(x - t) dt in the half plane of decay.
  const side = sign >= 0 ? 1 : -1;
  const proper = add(R, neg(constant));
  out.push(mul(num(-side), I, kxSubstitute(mul(proper, wave), t, x)));
  for (const { pole, coefficients } of form.parts) {
    const s = isZeroNode(pole.im) ? 0 : decideSign(pole.im);
    if (s === null) return null;
    if (s === -side) continue;
    let g: Kx = mul(wave, powi(sub(sym(t), x), -1));
    coefficients.forEach((c, k) => {
      const residue = mul(c, num(1n, factorialBig(k)), kxSubstitute(g, t, poleNode(pole)));
      out.push(mul(num(-side * (s === 0 ? 1 : 2)), I, residue));
      if (s === 0) {
        // The transform of 1/t is -pi*dirac(x).
        const u = sub(x, pole.re);
        const spike = k === 0 ? fn('dirac', u) : fn('dirac', num(k), u);
        const weight = mul(signPower(k + 1), PI, num(1n, factorialBig(k)));
        out.push(mul(c, weight, spike, kxSubstitute(wave, t, x)));
      }
      g = kxDerivative(g, t);
    });
  }
  return add(...out);
}

/** `(1/pi) PV integral of f(t)/(x - t) dt` for one piece. */
function hilbertPiece(p: Piece, t: string, x: Kx): Kx {
  const n = intValue(p.p);
  if (n === null || p.logs > 0) throw unknown(p, t);
  if (p.lo !== null && p.hi !== null) {
    if (n < 0 || p.rest.key !== '1' || !isZeroNode(p.alpha) || !isZeroNode(p.quad)) {
      throw unknown(p, t);
    }
    // H[t^n] = x H[t^(n-1)] - (1/pi) integral of t^(n-1).
    const log = (end: Kx): Kx => fn('log', fn('abs', sub(x, end)));
    let out: Kx = div(sub(log(p.lo), log(p.hi)), PI);
    for (let k = 1; k <= n; k++) {
      out = sub(mul(x, out), div(sub(powi(p.hi, k), powi(p.lo, k)), mul(num(k), PI)));
    }
    return mul(p.c, out);
  }
  if (p.lo !== null || p.hi !== null) throw unknown(p, t);
  const alpha = complexParts(p.alpha);
  if (alpha === null) throw unknown(p, t);
  if (!isZeroNode(p.quad)) {
    const q = neg(p.quad);
    if (n < 0 || p.rest.key !== '1' || decideSign(q) !== 1 || !isZeroNode(alpha.im)) {
      throw unknown(p, t);
    }
    // The transform of exp(-t^2) is 2 D(x)/sqrt(pi) with Dawson's function D.
    const centre = div(p.alpha, mul(TWO, q));
    const size = exp(div(powi(p.alpha, 2), mul(num(4), q)));
    let out: Kx = mul(TWO, pow(PI, num(-1, 2)), size, fn('dawson', mul(sqrt(q), sub(x, centre))));
    for (let k = 1; k <= n; k++) {
      out = sub(mul(x, out), div(gaussianMoment(k - 1, q, p.alpha), PI));
    }
    return mul(p.c, out);
  }
  if (!isZeroNode(alpha.re)) throw unknown(p, t);
  const image = rationalHilbert(mul(powi(sym(t), n), p.rest), alpha.im, t, x);
  if (image === null) throw unknown(p, t);
  return mul(p.c, image);
}

/** `(1/pi) PV integral over the line of f(t)/(x - t) dt`. */
export function hilbertCore(f: Kx, t: string, x: Kx): Kx {
  const { pieces, impulses } = readPieces(f, t, 'complex');
  // Pieces of one frequency and no window belong together: their sum may converge alone.
  const out: Kx[] = [];
  const groups = new Map<string, Piece[]>();
  for (const p of pieces) {
    const line =
      p.lo === null &&
      p.hi === null &&
      p.logs === 0 &&
      isZeroNode(p.quad) &&
      intValue(p.p) !== null;
    if (line) groups.set(p.alpha.key, [...(groups.get(p.alpha.key) ?? []), p]);
    else out.push(hilbertPiece(p, t, x));
  }
  for (const group of groups.values()) {
    const total = add(...group.map((p) => mul(p.c, powi(sym(t), intValue(p.p)!), p.rest)));
    out.push(hilbertPiece({ ...group[0], c: ONE, p: ZERO, rest: total }, t, x));
  }
  for (const { c, order, at } of impulses) {
    const k = num(factorialBig(order));
    out.push(mul(c, signPower(order), k, powi(PI, -1), powi(sub(x, at), -(order + 1))));
  }
  return add(...out);
}

function run(caller: string, expr: string, from: string, to: string, sign: 1 | -1): string {
  const t = requireTransformVariable(from, caller, 'the first variable');
  const x = requireTransformVariable(to, caller, 'the transform variable');
  requireDistinct([t, x], caller);
  return transformText(caller, expr, { variables: [t, x] }, (f) =>
    tidyImage(mul(num(sign), hilbertCore(f, t, sym(x))), x)
  );
}

/**
 * The Hilbert transform `(1/pi) * PV integral of f(t)/(x - t) dt`, as `htrans` of MATLAB:
 * `htrans('sin(t)')` is `-cos(x)`.
 *
 * The rules cover sines, rational functions (also times a sine), Gaussians times polynomials,
 * polynomials on a bounded window, and impulses.
 *
 * @param expr - the expression in `t`
 * @param t - the variable of the expression, default `'t'`
 * @param x - the variable of the transform, default `'x'`
 * @returns the text of the transform
 * @throws {NoClosedFormError} when no rule applies or the integral diverges
 */
export function htrans(expr: string, t = 't', x = 'x'): string {
  return run('htrans', expr, t, x, 1);
}

/**
 * The inverse Hilbert transform, as `ihtrans` of MATLAB. It is the transform with the other sign,
 * because the transform applied twice is `-f`; a constant part of `f` is lost.
 *
 * @param expr - the expression in `x`
 * @param x - the variable of the expression, default `'x'`
 * @param t - the variable of the result, default `'t'`
 * @returns the text of the inverse transform
 * @throws {NoClosedFormError} when no rule applies or the integral diverges
 */
export function ihtrans(expr: string, x = 'x', t = 't'): string {
  return run('ihtrans', expr, x, t, -1);
}

/**
 * The inverse Hilbert transform under its Wolfram name. The same function as {@link ihtrans}, with
 * required variables.
 *
 * @param expr - the expression in `x`
 * @param x - the variable of the expression
 * @param t - the variable of the result
 * @returns the text of the inverse transform
 * @throws {NoClosedFormError} when no rule applies or the integral diverges
 */
export function InverseHilbertTransform(expr: string, x: string, t: string): string {
  return run('InverseHilbertTransform', expr, x, t, -1);
}
