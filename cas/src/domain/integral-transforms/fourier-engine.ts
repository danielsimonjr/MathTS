/**
 * Rules of the Fourier integral `integral over the line of f(t) exp(i*w*t) dt` (#1622).
 *
 * Every convention of the Fourier transform is this integral with a scaled `w` and a factor.
 *
 * @packageDocumentation
 */

import { NoClosedFormError } from '../symbolic-core/no-closed-form.js';
import { factorialBig } from '../symbolic-kernel/bigint-helpers.js';
import {
  type Kx,
  SX_HALF as HALF,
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
import {
  complexParts,
  linearParts,
  mapChildren,
  kxSubstitute,
  kxDerivative,
  kxExpand,
  kxPolynomial,
} from '../symbolic-kernel/ops.js';
import { decideSign, partialFractionsOf, poleNode } from '../symbolic-kernel/partial-fractions.js';
import { kxSimplify } from '../symbolic-kernel/ratio.js';
import { toText } from '../symbolic-kernel/text.js';
import {
  KNOWN_CALLS,
  type ReciprocalTerm,
  gaussianMoment,
  reciprocalIntegral,
} from './laplace-engine.js';
import { type Piece, pieceNode, readPieces } from './pieces.js';

/** `x^k * sign(x)` with `x * sign(x)` written as `abs(x)`. */
function signedPower(x: Kx, k: number): Kx {
  return k % 2 === 0 ? mul(powi(x, k), fn('sign', x)) : mul(powi(x, k - 1), fn('abs', x));
}

function impulse(order: number, at: Kx): Kx {
  if (isZeroNode(at)) throw new NoClosedFormError('the integral does not converge');
  return order === 0 ? fn('dirac', at) : fn('dirac', num(order), at);
}

/** Write quotients of hyperbolic functions with `sech`, `csch` and `tanh`. */
function hyperbolicQuotients(x: Kx): Kx {
  const y = mapChildren(x, hyperbolicQuotients);
  if (y.kind === 'pow' && y.base.kind === 'fn') {
    const k = intValue(y.exp);
    const name = y.base.name === 'cosh' ? 'sech' : y.base.name === 'sinh' ? 'csch' : null;
    if (k !== null && k < 0 && name !== null) return powi(fn(name, y.base.args[0]), -k);
  }
  if (y.kind === 'mul') {
    for (const f of y.args) {
      if (f.kind !== 'fn' || f.name !== 'sinh') continue;
      const other = fn('sech', f.args[0]);
      if (y.args.some((g) => g.key === other.key)) {
        return mul(fn('tanh', f.args[0]), ...y.args.filter((g) => g !== f && g.key !== other.key));
      }
    }
  }
  return y;
}

/** The integral over the line of a special factor `f(a*t)` with a decided sign of `a`. */
function specialLine(rest: Kx, t: string, W: Kx): Kx | null {
  const binomial = binomialLine(rest, t, W);
  if (binomial !== null) return binomial;
  const base = rest.kind === 'pow' ? rest.base : rest;
  const k = rest.kind === 'pow' ? intValue(rest.exp) : 1;
  if (base.kind === 'fn') {
    const l = linearParts(base.args[base.args.length - 1], t);
    if (l === null || !isZeroNode(l.b)) return null;
    const a = l.a;
    const sign = decideSign(a);
    if (sign === null || sign === 0) return null;
    const v = div(mul(PI, W), mul(TWO, a));
    if (base.name === 'sech' && k === 1) return mul(div(PI, a), fn('sech', v));
    if (base.name === 'sech' && k === 2) return mul(PI, W, powi(a, -2), fn('csch', v));
    if (base.name === 'tanh' && k === 1) return mul(I, div(PI, a), fn('csch', v));
    if ((base.name === 'csch' || base.name === 'coth') && k === 1) {
      return mul(I, div(PI, a), fn(base.name === 'csch' ? 'tanh' : 'coth', v));
    }
    if (base.name === 'erf' && k === 1) {
      return mul(TWO, I, powi(W, -1), exp(neg(div(powi(W, 2), mul(num(4), powi(a, 2))))));
    }
    if (base.name === 'diracComb' && k === 1) {
      const size = sign > 0 ? a : neg(a);
      return mul(powi(size, -1), fn('diracComb', div(W, mul(TWO, PI, size))));
    }
    if (base.name === 'besselJ' && k === 1) {
      const n = intValue(base.args[0]);
      if (n === null || n < 0 || sign < 0) return null;
      // 2 i^n T_n(W/a) / sqrt(a^2 - W^2) for |W| < a.
      let [p, q]: [Kx, Kx] = [ONE, div(W, a)];
      for (let j = 0; j < n; j++) [p, q] = [q, kxExpand(sub(mul(TWO, div(W, a), q), p))];
      const root = pow(sub(powi(a, 2), powi(W, 2)), num(-1, 2));
      return mul(TWO, powi(I, n), p, root, fn('heaviside', sub(a, fn('abs', W))));
    }
  }
  return null;
}

/** `integral from lo to hi of t^n exp(z t) dt` by the antiderivative. */
function windowIntegral(n: number, z: Kx, lo: Kx, hi: Kx): Kx {
  if (isZeroNode(z)) return div(sub(powi(hi, n + 1), powi(lo, n + 1)), num(n + 1));
  const at = (x: Kx): Kx => {
    const terms: Kx[] = [];
    for (let k = 0; k <= n; k++) {
      const falling = num(factorialBig(n), factorialBig(n - k));
      terms.push(mul(k % 2 === 0 ? falling : neg(falling), powi(x, n - k), powi(z, -(k + 1))));
    }
    return mul(exp(mul(z, x)), add(...terms));
  };
  return sub(at(hi), at(lo));
}

/** `(a^2 - t^2)^q` on the window `[-a, a]` gives a Bessel function. */
function circleWindow(p: Piece, t: string, W: Kx): Kx | null {
  if (p.rest.kind !== 'pow' || p.lo === null || p.hi === null || !isZeroNode(p.p)) return null;
  const c = kxPolynomial(p.rest.base, t);
  if (c === null || c.length !== 3 || !isZeroNode(c[1])) return null;
  const scale = neg(c[2]);
  const q = p.rest.exp;
  const a = kxSimplify(sqrt(div(c[0], scale)));
  if (decideSign(scale) !== 1 || p.hi.key !== a.key || p.lo.key !== neg(a).key) return null;
  if (containsSym(q, t) || decideSign(add(q, ONE)) !== 1) return null;
  const order = add(q, HALF);
  if (isZeroNode(W)) {
    const beta = mul(fn('gamma', add(q, ONE)), powi(fn('gamma', add(q, num(3, 2))), -1));
    return mul(p.c, pow(scale, q), pow(a, mul(TWO, add(q, HALF))), sqrt(PI), beta);
  }
  const size = intValue(order) === null ? fn('abs', W) : W;
  return mul(
    p.c,
    pow(scale, q),
    sqrt(PI),
    fn('gamma', add(q, ONE)),
    pow(div(mul(TWO, a), size), order),
    fn('besselJ', order, mul(a, size))
  );
}

/** `(t^2 + a^2)^(-q)` on the line gives a modified Bessel function. */
function binomialLine(rest: Kx, t: string, W: Kx): Kx | null {
  if (rest.kind !== 'pow' || containsSym(rest.exp, t) || intValue(rest.exp) !== null) return null;
  const c = kxPolynomial(rest.base, t);
  if (c === null || c.length !== 3 || !isZeroNode(c[1])) return null;
  const q = neg(rest.exp);
  if (decideSign(c[2]) !== 1 || decideSign(c[0]) !== 1 || decideSign(q) !== 1) return null;
  const a = sqrt(div(c[0], c[2]));
  const order = sub(q, HALF);
  const scale = mul(pow(c[2], neg(q)), sqrt(PI), powi(fn('gamma', q), -1));
  if (isZeroNode(W)) {
    if (decideSign(order) !== 1) return null;
    return mul(scale, fn('gamma', order), pow(a, mul(num(-2), order)));
  }
  const size = fn('abs', W);
  return mul(
    scale,
    TWO,
    pow(div(size, mul(TWO, a)), order),
    fn('besselK', fn('abs', order), mul(a, size))
  );
}

interface HalfLines {
  /** Terms `c t^(-n) exp(-z t)` over `[0, infinity)`, whose singular parts must cancel. */
  readonly right: ReciprocalTerm[];
  readonly left: ReciprocalTerm[];
}

/** `integral from 0 to infinity of c t^p exp(alpha t + i w t) dt`. */
function halfLine(c: Kx, p: Kx, alpha: Kx, w: Kx, out: ReciprocalTerm[]): Kx {
  const parts = complexParts(alpha);
  if (parts === null) throw new NoClosedFormError(`no rule for exp(${toText(alpha)} t)`);
  const a = kxExpand(neg(parts.re));
  const W = kxExpand(add(w, parts.im));
  const decay = isZeroNode(a) ? 0 : decideSign(a);
  if (decay === null || decay < 0) {
    throw new NoClosedFormError(`the integral of exp(${toText(alpha)} t) does not converge`);
  }
  const n = intValue(p);
  if (n !== null && n < 0) {
    out.push({ c, n: -n, x: a, y: neg(W) });
    return ZERO;
  }
  if (n !== null) {
    if (decay > 0) return mul(c, num(factorialBig(n)), powi(sub(a, mul(I, W)), -(n + 1)));
    return mul(
      c,
      add(
        mul(PI, powi(neg(I), n), impulse(n, W)),
        mul(num(factorialBig(n)), powi(I, n + 1), powi(W, -(n + 1)))
      )
    );
  }
  const q = add(p, ONE);
  if (decideSign(q) !== 1) throw new NoClosedFormError('the integral does not converge at 0');
  if (decay > 0) return mul(c, fn('gamma', q), pow(sub(a, mul(I, W)), neg(q)));
  // (-i W)^(-q) = |W|^(-q) (cos(pi q/2) + i sign(W) sin(pi q/2)).
  const angle = mul(HALF, PI, q);
  return mul(
    c,
    fn('gamma', q),
    pow(fn('abs', W), neg(q)),
    add(fn('cos', angle), mul(I, fn('sign', W), fn('sin', angle)))
  );
}

/** The integral of a rational factor over the line, by residues. */
function rationalLine(p: Piece, t: string, W: Kx): Kx | null {
  const n = intValue(p.p);
  if (n === null) return null;
  const form = partialFractionsOf(mul(powi(sym(t), n), p.rest), t);
  if (form === null) return null;
  const out: Kx[] = [];
  form.polynomial.forEach((c, k) => {
    out.push(mul(c, TWO, PI, powi(neg(I), k), impulse(k, W)));
  });
  const done = new Set<number>();
  form.parts.forEach(({ pole, coefficients }, at) => {
    if (done.has(at)) return;
    const s = isZeroNode(pole.im) ? 0 : decideSign(pole.im);
    if (s === null) throw new NoClosedFormError(`the sign of ${toText(pole.im)} is unknown`);
    const partner = form.parts.findIndex(
      (q, j) =>
        j !== at &&
        !done.has(j) &&
        isZeroNode(kxExpand(sub(q.pole.re, pole.re))) &&
        isZeroNode(kxExpand(add(q.pole.im, pole.im)))
    );
    const turn = exp(mul(I, W, pole.re));
    const parts = coefficients.map(complexParts);
    const conjugate =
      s !== 0 &&
      partner >= 0 &&
      coefficients.every((_, k) => {
        const [a, b] = [parts[k], complexParts(form.parts[partner].coefficients[k])];
        return (
          a !== null &&
          b !== null &&
          isZeroNode(kxExpand(sub(a.re, b.re))) &&
          isZeroNode(kxExpand(add(a.im, b.im)))
        );
      });
    if (conjugate) {
      // The conjugate pair: c on the upper pole p and conj(c) on conj(p).
      done.add(partner);
      const upper = s > 0 ? 1 : -1;
      const size = s > 0 ? pole.im : neg(pole.im);
      coefficients.forEach((_, k) => {
        const { re, im } = parts[k]!;
        const factor = mul(TWO, PI, I, powi(I, k), num(1n, factorialBig(k)));
        out.push(
          mul(
            factor,
            turn,
            exp(neg(mul(size, fn('abs', W)))),
            add(mul(re, signedPower(W, k)), mul(I, num(upper), im, powi(W, k)))
          )
        );
      });
      return;
    }
    coefficients.forEach((c, k) => {
      const factor = mul(c, powi(I, k), num(1n, factorialBig(k)));
      if (s === 0) {
        out.push(mul(PI, I, factor, signedPower(W, k), turn));
        return;
      }
      const residue = mul(TWO, PI, I, factor, powi(W, k), exp(mul(I, W, poleNode(pole))));
      out.push(
        s > 0 ? mul(residue, fn('heaviside', W)) : neg(mul(residue, fn('heaviside', neg(W))))
      );
    });
  });
  return add(...out);
}

/** `integral from 0 to infinity of t^n exp(-q t^2 + alpha t + i w t) dt`. */
function halfGaussian(n: number, q: Kx, alpha: Kx, w: Kx): Kx {
  const parts = complexParts(alpha);
  if (parts === null) throw new NoClosedFormError('no rule for this Gaussian integral');
  const name = '__w';
  const W = sym(name);
  const scaled = div(W, mul(TWO, sqrt(q)));
  let image: Kx;
  if (isZeroNode(parts.re)) {
    // The imaginary part is Dawson's integral.
    image = add(
      mul(HALF, sqrt(div(PI, q)), exp(neg(div(powi(W, 2), mul(num(4), q))))),
      mul(I, pow(q, num(-1, 2)), fn('dawson', scaled))
    );
  } else {
    const v = add(parts.re, mul(I, W));
    image = mul(
      HALF,
      sqrt(div(PI, q)),
      exp(div(kxExpand(powi(v, 2)), mul(num(4), q))),
      fn('erfc', neg(div(v, mul(TWO, sqrt(q)))))
    );
  }
  for (let k = 0; k < n; k++) image = mul(neg(I), kxDerivative(image, name));
  return kxSubstitute(image, name, add(w, parts.im));
}

/** The image of one piece. */
function pieceImage(piece: Piece, t: string, w: Kx, half: HalfLines): Kx {
  const { c, p, alpha, quad, lo, hi, rest, logs } = piece;
  if (logs > 0) throw new NoClosedFormError(`no rule for ${toText(pieceNode(piece, t))}`);
  const n = intValue(p);
  if (rest.key !== '1') {
    const circle = circleWindow(piece, t, w);
    if (circle !== null) return circle;
    const parts = complexParts(alpha);
    if (
      lo !== null ||
      hi !== null ||
      !isZeroNode(quad) ||
      parts === null ||
      !isZeroNode(parts.re)
    ) {
      throw new NoClosedFormError(`no rule for ${toText(pieceNode(piece, t))}`);
    }
    const W = kxExpand(add(w, parts.im));
    if (n === 0) {
      const special = specialLine(rest, t, W);
      if (special !== null) return mul(c, special);
    }
    const rational = rationalLine(piece, t, W);
    if (rational !== null) return mul(c, rational);
    throw new NoClosedFormError(`no rule for ${toText(pieceNode(piece, t))}`);
  }
  if (!isZeroNode(quad)) {
    const edge = lo ?? hi;
    const half0 = edge !== null && isZeroNode(edge) && (lo === null || hi === null);
    if (half0 && n !== null && n >= 0 && decideSign(neg(quad)) === 1) {
      const right = lo !== null;
      const side = right || n % 2 === 0 ? c : neg(c);
      return mul(side, halfGaussian(n, neg(quad), right ? alpha : neg(alpha), right ? w : neg(w)));
    }
    if (lo !== null || hi !== null || n === null || n < 0 || decideSign(neg(quad)) !== 1) {
      throw new NoClosedFormError(`no rule for ${toText(pieceNode(piece, t))}`);
    }
    return mul(c, gaussianMoment(n, neg(quad), add(alpha, mul(I, w))));
  }
  if (lo !== null && hi !== null) {
    if (n === null || n < 0) throw new NoClosedFormError('no rule for this power on a window');
    return mul(c, windowIntegral(n, kxExpand(add(alpha, mul(I, w))), lo, hi));
  }
  if (lo !== null || hi !== null) {
    const right = lo !== null;
    const edge = (right ? lo : hi)!;
    const side = right ? half.right : half.left;
    // Move the end to 0, and reflect a left half line.
    const move = right ? add(sym(t), edge) : sub(edge, sym(t));
    const direction = right ? w : neg(w);
    const phase = exp(mul(I, w, edge));
    if (isZeroNode(edge)) {
      const q = right || n === null || n % 2 === 0 ? c : neg(c);
      return halfLine(q, p, right ? alpha : neg(alpha), direction, side);
    }
    if (n === null || n < 0) throw new NoClosedFormError('no rule for this power on a half line');
    const moved = readPieces(kxSubstitute(pieceNode(piece, t), t, move), t, 'complex').pieces;
    return mul(phase, add(...moved.map((m) => halfLine(m.c, m.p, m.alpha, direction, side))));
  }
  const parts = complexParts(alpha);
  if (parts === null || !isZeroNode(kxExpand(parts.re)) || n === null) {
    throw new NoClosedFormError(`the integral of ${toText(pieceNode(piece, t))} does not converge`);
  }
  const W = kxExpand(add(w, parts.im));
  if (n >= 0) return mul(c, TWO, PI, powi(neg(I), n), impulse(n, W));
  return mul(c, PI, I, powi(I, -n - 1), num(1n, factorialBig(-n - 1)), signedPower(W, -n - 1));
}

/** Fourier integrals of an unknown function `y(t)` and its derivatives. */
function unknownLine(term: Kx, t: string, w: Kx): Kx | null {
  const factors = term.kind === 'mul' ? term.args : [term];
  const inside = factors.filter((f) => containsSym(f, t));
  if (inside.length !== 1 || inside[0].kind !== 'fn') return null;
  const f = inside[0];
  let y: Kx = f;
  let order = 0;
  if (f.name === 'diff' || f.name === 'derivative') {
    const k = f.args.length === 3 ? intValue(f.args[2]) : 1;
    if (k === null || k < 1) return null;
    [y, order] = [f.args[0], k];
  }
  if (y.kind !== 'fn' || y.args.length !== 1 || y.args[0].key !== t || KNOWN_CALLS.has(y.name)) {
    return null;
  }
  return mul(
    ...factors.filter((g) => g !== f),
    powi(neg(mul(I, w)), order),
    fn('fourier', y, sym(t), neg(w))
  );
}

/** Rewrite `heaviside(q(t))` with a quadratic `q` that opens downwards as a window. */
function quadraticWindows(x: Kx, t: string): Kx {
  const y = mapChildren(x, (c) => quadraticWindows(c, t));
  if (y.kind !== 'fn' || y.name !== 'heaviside') return y;
  const c = kxPolynomial(y.args[0], t);
  if (c === null || c.length !== 3 || decideSign(c[2]) !== -1) return y;
  const centre = div(c[1], mul(num(-2), c[2]));
  const inside = kxSimplify(sub(powi(centre, 2), div(c[0], c[2])));
  const r = sqrt(inside);
  const known = decideSign(inside);
  if (known === -1) return ZERO;
  return mul(
    known === 1 ? ONE : fn('heaviside', inside),
    fn('heaviside', sub(sym(t), sub(centre, r))),
    fn('heaviside', sub(add(centre, r), sym(t)))
  );
}

/** `integral over the line of x(t) exp(i*w*t) dt`, as a distribution where it must be one. */
export function fourierCore(x: Kx, t: string, w: Kx): Kx {
  const out: Kx[] = [];
  const known: Kx[] = [];
  const start = quadraticWindows(hyperbolicQuotients(x), t);
  for (const term of start.kind === 'add' ? start.args : [start]) {
    const image = unknownLine(term, t, w);
    if (image === null) known.push(term);
    else out.push(image);
  }
  const { pieces, impulses } = readPieces(add(...known), t, 'complex');
  const half: HalfLines = { right: [], left: [] };
  for (const p of joinRational(pieces, t)) out.push(pieceImage(p, t, w, half));
  for (const { c, order, at } of impulses) {
    out.push(mul(c, powi(neg(mul(I, w)), order), exp(mul(I, w, at))));
  }
  const both = [...half.right, ...half.left];
  if (both.length > 0) {
    try {
      if (half.right.length > 0) out.push(kxExpand(reciprocalIntegral(half.right)));
      if (half.left.length > 0) out.push(kxExpand(reciprocalIntegral(half.left)));
    } catch (error) {
      // The two half lines can cancel each other as a principal value.
      if (half.right.length === 0 || half.left.length === 0) throw error;
      out.push(kxExpand(reciprocalIntegral(both)));
    }
  }
  return add(...out);
}

/** Join the pieces of one rational function that the expansion split. */
function joinRational(pieces: readonly Piece[], t: string): Piece[] {
  const out: Piece[] = [];
  const groups = new Map<string, Piece[]>();
  for (const p of pieces) {
    const line = p.lo === null && p.hi === null && p.rest.key !== '1' && isZeroNode(p.quad);
    if (!line || intValue(p.p) === null) out.push(p);
    else groups.set(p.alpha.key, [...(groups.get(p.alpha.key) ?? []), p]);
  }
  for (const group of groups.values()) {
    if (group.length === 1) {
      out.push(group[0]);
      continue;
    }
    const total = add(...group.map((p) => mul(p.c, powi(sym(t), intValue(p.p)!), p.rest)));
    if (partialFractionsOf(total, t) === null) out.push(...group);
    else out.push({ ...group[0], c: ONE, p: ZERO, rest: total });
  }
  return out;
}

/** `integral from 0 to infinity of f(a*t) * trig(w*t) dt` for functions with a table entry. */
export function halfLineTable(x: Kx, t: string, w: Kx, kind: 'cos' | 'sin'): Kx | null {
  const factors = x.kind === 'mul' ? x.args : [x];
  const f = factors.find((g) => containsSym(g, t));
  if (f === undefined || f.kind !== 'fn') return null;
  const c = mul(...factors.filter((g) => g !== f));
  if (containsSym(c, t)) return null;
  const l = linearParts(f.args[f.args.length - 1], t);
  if (l === null || !isZeroNode(l.b) || decideSign(l.a) !== 1) return null;
  const a = l.a;
  const even = kind === 'cos';
  const size = add(powi(a, 2), powi(w, 2));
  const root = pow(size, num(-1, 2));
  if (f.name === 'erfc') {
    const v = div(w, mul(TWO, a));
    const top = even
      ? mul(TWO, pow(PI, num(-1, 2)), fn('dawson', v))
      : sub(ONE, exp(neg(powi(v, 2))));
    return mul(c, top, powi(w, -1));
  }
  if (f.name === 'expIntegralE1') {
    const top = even ? fn('atan', div(w, a)) : mul(HALF, fn('log', div(size, powi(a, 2))));
    return mul(c, top, powi(w, -1));
  }
  if (f.args.length !== 2 || !isZeroNode(f.args[0])) return null;
  if (f.name === 'besselK') {
    return mul(c, root, even ? mul(HALF, PI) : fn('asinh', div(w, a)));
  }
  if (f.name === 'besselJ' && !even) {
    const step = fn('heaviside', sub(fn('abs', w), a));
    return mul(c, step, fn('sign', w), pow(sub(powi(w, 2), powi(a, 2)), num(-1, 2)));
  }
  return null;
}
