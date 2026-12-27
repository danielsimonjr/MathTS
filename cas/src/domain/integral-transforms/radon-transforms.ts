/**
 * Symbolic Radon transform in the plane and its inverse (#1622).
 *
 * @packageDocumentation
 */

import { NoClosedFormError } from '../symbolic-core/no-closed-form.js';
import {
  type Kx,
  SX_PI as PI,
  SX_TWO as TWO,
  SX_ZERO as ZERO,
  containsSym,
  intValue,
  isZeroNode,
  kxAdd as add,
  kxDiv as div,
  kxFn as fn,
  kxMul as mul,
  kxNeg as neg,
  kxPow as pow,
  kxPowi as powi,
  kxSqrt as sqrt,
  kxSub as sub,
  kxSym as sym,
} from '../symbolic-kernel/nodes.js';
import { linearParts, mapChildren, kxSubstitute, kxExpand } from '../symbolic-kernel/ops.js';
import { decideSign } from '../symbolic-kernel/partial-fractions.js';
import { kxSimplify } from '../symbolic-kernel/ratio.js';
import { toText } from '../symbolic-kernel/text.js';
import { fourierCore } from './fourier-engine.js';
import { hankelCore } from './hankel-transforms.js';
import { shortestForm, tidyImage } from './pieces.js';
import { requireDistinct, requireTransformVariable, transformText } from './transform-input.js';

function checkPair(value: unknown, caller: string, role: string): [string, string] {
  if (!Array.isArray(value) || value.length !== 2) {
    throw new TypeError(`${caller}: ${role} must be a pair of variable names`);
  }
  return [
    requireTransformVariable(value[0], caller, role),
    requireTransformVariable(value[1], caller, role),
  ];
}

const isImpulseIn = (f: Kx, v: string): boolean =>
  f.kind === 'fn' && f.name === 'dirac' && f.args.length === 1 && containsSym(f, v);

/** The line integral of a term with impulses in `x` or `y`. */
function impulseLine(term: Kx, x: string, y: string, p: Kx, c: Kx, s: Kx): Kx | null {
  const factors = term.kind === 'mul' ? term.args : [term];
  const at = factors.findIndex((f) => isImpulseIn(f, x) || isImpulseIn(f, y));
  if (at < 0) return null;
  const f = factors[at];
  if (f.kind !== 'fn') return null;
  const v = containsSym(f, x) ? x : y;
  const l = linearParts(f.args[0], v);
  const sign = l === null ? null : decideSign(l.a);
  if (l === null || sign === null || sign === 0 || containsSym(l.b, v === x ? y : x)) {
    throw new NoClosedFormError(`unsupported impulse ${toText(f)}`);
  }
  const place = neg(div(l.b, l.a));
  const rest = mul(
    powi(sign > 0 ? l.a : neg(l.a), -1),
    kxSubstitute(mul(...factors.filter((_, i) => i !== at)), v, place)
  );
  // The other integral has the impulse of the line itself.
  const other = v === x ? y : x;
  const [cu, cv] = v === x ? [c, s] : [s, c];
  const second = (rest.kind === 'mul' ? rest.args : [rest]).find((g) => isImpulseIn(g, other));
  if (second !== undefined && second.kind === 'fn') {
    const m = linearParts(second.args[0], other);
    const size = m === null ? null : decideSign(m.a);
    if (m === null || size === null || size === 0) {
      throw new NoClosedFormError(`unsupported impulse ${toText(second)}`);
    }
    const q = neg(div(m.b, m.a));
    const others = (rest.kind === 'mul' ? rest.args : [rest]).filter((g) => g !== second);
    return mul(
      powi(size > 0 ? m.a : neg(m.a), -1),
      kxSubstitute(mul(...others), other, q),
      fn('dirac', sub(p, add(mul(place, cu), mul(q, cv))))
    );
  }
  const q = div(sub(p, mul(place, cu)), cv);
  return mul(powi(fn('abs', cv), -1), kxSubstitute(rest, other, q));
}

/**
 * The Radon transform: the integral of `f(x, y)` over the line `x*cos(phi) + y*sin(phi) = p`.
 *
 * The rules cover Gaussians times polynomials, powers `(x^2 + y^2 + a)^(-n)`, a polynomial on a
 * disk `heaviside(a^2 - x^2 - y^2)`, and impulses.
 *
 * @param expr - the expression in `x` and `y`
 * @param from - the two variables `[x, y]` of the plane
 * @param to - the two variables `[p, phi]` of the line
 * @returns the text of the transform
 * @throws {NoClosedFormError} when no rule applies or the integral diverges
 */
export function RadonTransform(
  expr: string,
  from: readonly [string, string],
  to: readonly [string, string]
): string {
  const caller = 'RadonTransform';
  const [x, y] = checkPair(from, caller, 'the plane variables');
  const [p, phi] = checkPair(to, caller, 'the line variables');
  requireDistinct([x, y, p, phi], caller);
  return transformText(caller, expr, { variables: [x, y, p, phi] }, (f) => {
    const [P, c, s] = [sym(p), fn('cos', sym(phi)), fn('sin', sym(phi))];
    const q = '__q';
    const Q = sym(q);
    const out: Kx[] = [];
    const smooth: Kx[] = [];
    const e = kxExpand(f);
    for (const term of e.kind === 'add' ? e.args : [e]) {
      const line = impulseLine(term, x, y, P, c, s);
      if (line === null) smooth.push(term);
      else out.push(line);
    }
    if (smooth.length > 0 && !isZeroNode(add(...smooth))) {
      // The point p*(cos, sin) + q*(-sin, cos) runs over the line.
      const moved = kxSubstitute(
        kxSubstitute(add(...smooth), x, sub(mul(P, c), mul(Q, s))),
        y,
        add(mul(P, s), mul(Q, c))
      );
      out.push(shortestForm(fourierCore(collect(moved, q), q, ZERO)));
    }
    return add(...out);
  });
}

/** Simplify the coefficients of the powers of `q` in every polynomial of the node. */
function collect(x: Kx, q: string): Kx {
  if (!containsSym(x, q)) return x;
  if (x.kind === 'add') return kxSimplify(kxExpand(x));
  return mapChildren(x, (y) => collect(y, q));
}

/** Replace `cos(phi)` and `sin(phi)` with `u/k` and `v/k`, and `k^2` with `u^2 + v^2`. */
function toPlane(image: Kx, k: string, phi: string, u: Kx, v: Kx): Kx {
  const swap = (x: Kx): Kx => {
    if (x.kind === 'fn' && x.args.length === 1 && x.args[0].key === phi) {
      if (x.name === 'cos') return div(u, sym(k));
      if (x.name === 'sin') return div(v, sym(k));
    }
    return mapChildren(x, swap);
  };
  const plane = add(powi(u, 2), powi(v, 2));
  const even = (x: Kx): Kx => {
    if (!containsSym(x, k)) return x;
    if (x.kind === 'pow' && x.base.key === k) {
      const n = intValue(x.exp);
      if (n !== null && n % 2 === 0) return powi(plane, n / 2);
    }
    if (x.key === k) throw new NoClosedFormError('no rule for an odd power of the frequency');
    return mapChildren(x, even);
  };
  const flat = expandInside(swap(image));
  return expandInside(even(flat));
}

function expandInside(x: Kx): Kx {
  return kxExpand(mapChildren(x, expandInside));
}

/**
 * The inverse Radon transform by the slice theorem: the function of `x` and `y` whose line
 * integrals are `g(p, phi)`.
 *
 * A `g` that does not depend on `phi` goes through a Hankel transform. A `g` with `cos(phi)` and
 * `sin(phi)` must have a Fourier transform in `p` that is a function of the plane: this holds
 * for Gaussians times polynomials and for impulses.
 *
 * @param expr - the expression in `p` and `phi`
 * @param from - the two variables `[p, phi]` of the line
 * @param to - the two variables `[x, y]` of the plane
 * @returns the text of the inverse transform
 * @throws {NoClosedFormError} when no rule applies
 */
export function InverseRadonTransform(
  expr: string,
  from: readonly [string, string],
  to: readonly [string, string]
): string {
  const caller = 'InverseRadonTransform';
  const [p, phi] = checkPair(from, caller, 'the line variables');
  const [x, y] = checkPair(to, caller, 'the plane variables');
  requireDistinct([x, y, p, phi], caller);
  const [k, u, v, r] = ['__k', '__u', '__v', '__r'];
  return transformText(caller, expr, { variables: [x, y, p, phi, u, v] }, (g) => {
    const image = tidyImage(fourierCore(g, p, neg(sym(k))), k);
    const [X, Y] = [sym(x), sym(y)];
    const scale = powi(mul(TWO, PI), -1);
    if (!containsSym(image, phi)) {
      const radial = tidyImage(hankelCore(image, ZERO, k, sym(r)), r);
      const square = add(powi(X, 2), powi(Y, 2));
      return mul(scale, radialToPlane(radial, r, square));
    }
    const plane = toPlane(image, k, phi, sym(u), sym(v));
    const first = tidyImage(fourierCore(plane, u, X), x);
    const second = tidyImage(fourierCore(first, v, Y), y);
    return kxSimplify(mul(powi(scale, 2), second));
  });
}

/** Write a function of the radius with `r^2 = x^2 + y^2`. */
function radialToPlane(x: Kx, r: string, square: Kx): Kx {
  if (!containsSym(x, r)) return x;
  if (x.kind === 'fn' && x.name === 'heaviside') {
    // heaviside(a - r) = heaviside(a^2 - r^2) for a > 0.
    const l = linearParts(x.args[0], r);
    if (l !== null && decideSign(l.a) === -1 && decideSign(l.b) === 1) {
      return fn('heaviside', sub(powi(div(l.b, l.a), 2), square));
    }
  }
  if (x.kind === 'pow' && x.base.key === r) return pow(square, div(x.exp, TWO));
  if (x.key === r) return sqrt(square);
  return mapChildren(x, (c) => radialToPlane(c, r, square));
}
