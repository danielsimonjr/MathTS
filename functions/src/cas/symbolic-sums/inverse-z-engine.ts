/**
 * Rules of the inverse Z-transform (#1622).
 *
 * @packageDocumentation
 */

import { NoClosedFormError } from '../symbolic-core/no-closed-form.js';
import { factorialBig } from '../symbolic-kernel/bigint-helpers.js';
import {
  type Kx,
  SX_ONE as ONE,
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
  kxSubstitute,
  kxExpand,
} from '../symbolic-kernel/ops.js';
import {
  type Pole,
  decideSign,
  partialFractionsOf,
  poleNode,
} from '../symbolic-kernel/partial-fractions.js';
import { kxSimplify } from '../symbolic-kernel/ratio.js';
import { toText } from '../symbolic-kernel/text.js';

/** `n (n - 1) ... (n - k + 1) / k!`. */
function binomialIn(n: Kx, k: number): Kx {
  return mul(...Array.from({ length: k }, (_, j) => sub(n, num(j))), num(1n, factorialBig(k)));
}

/** The angle of a pole with a positive imaginary part, as an exact multiple of pi when known. */
function poleAngle(re: Kx, im: Kx): Kx {
  if (isZeroNode(re)) return mul(num(1n, 2n), PI);
  const s = decideSign(re);
  if (s === null) return waveAngle(kxSimplify(div(im, re))) ?? fn('atan2', im, re);
  const tangent = kxSimplify(div(im, s === -1 ? neg(re) : re));
  const value = waveAngle(tangent) ?? exactAngle(tangent) ?? fn('atan', tangent);
  return s === 1 ? value : sub(PI, value);
}

/** The angle `w` of the tangent `sin(w)/cos(w)`. */
function waveAngle(tangent: Kx): Kx | null {
  if (tangent.kind !== 'mul' || tangent.args.length !== 2) return null;
  const top = tangent.args.find((f) => f.kind === 'fn' && f.name === 'sin');
  if (top === undefined || top.kind !== 'fn') return null;
  const w = top.args[0];
  return isZeroNode(kxExpand(sub(tangent, div(top, fn('cos', w))))) ? w : null;
}

/** `atan` of the tangents of `pi/12` multiples that are roots. */
function exactAngle(tangent: Kx): Kx | null {
  const pi = PI;
  const root3 = sqrt(num(3));
  const table: Array<[Kx, Kx]> = [
    [ONE, div(pi, num(4))],
    [root3, div(pi, num(3))],
    [div(root3, num(3)), div(pi, num(6))],
    [sub(sqrt(TWO), ONE), div(pi, num(8))],
    [add(sqrt(TWO), ONE), mul(num(3, 8), pi)],
  ];
  for (const [t, angle] of table) if (isZeroNode(kxExpand(sub(t, tangent)))) return angle;
  return null;
}

/** The sequence of `sum of c/(z - p)^k` for `X(z)/z`: `c binomial(n, k - 1) p^(n - k + 1)`. */
function poleSequence(pole: Pole, coefficients: readonly Kx[], n: Kx, paired: boolean): Kx {
  const p = poleNode(pole);
  const factor = kxSimplify(
    add(...coefficients.map((c, k) => mul(c, binomialIn(n, k), powi(p, -k))))
  );
  if (!paired) return mul(factor, pow(p, n));
  // 2 Re(factor * |p|^n e^(i n angle)).
  const parts = complexParts(factor);
  const size = kxSimplify(sqrt(kxSimplify(add(powi(pole.re, 2), powi(pole.im, 2)))));
  if (parts === null) throw new NoClosedFormError('no rule for these complex poles');
  const angle = mul(n, poleAngle(pole.re, pole.im));
  return mul(
    TWO,
    pow(size, n),
    sub(mul(kxSimplify(parts.re), fn('cos', angle)), mul(kxSimplify(parts.im), fn('sin', angle)))
  );
}

function rationalInverse(X: Kx, z: string, n: Kx): Kx {
  const Z = sym(z);
  const form = partialFractionsOf(div(X, Z), z);
  if (form === null) throw new NoClosedFormError(`no rule for ${toText(X)}`);
  if (form.polynomial.length > 0) {
    throw new NoClosedFormError(`${toText(X)} grows with ${z}, so no causal sequence has it`);
  }
  const out: Kx[] = [];
  form.parts.forEach(({ pole, coefficients }, at) => {
    if (isZeroNode(pole.re) && isZeroNode(pole.im)) {
      // c/z^k of X(z)/z is an impulse at n = k - 1.
      coefficients.forEach((c, k) => out.push(mul(c, fn('kroneckerDelta', n, num(k)))));
      return;
    }
    if (isZeroNode(pole.im)) {
      out.push(poleSequence(pole, coefficients, n, false));
      return;
    }
    const partner = form.parts.findIndex(
      (q, j) =>
        j !== at &&
        isZeroNode(kxExpand(sub(q.pole.re, pole.re))) &&
        isZeroNode(kxExpand(add(q.pole.im, pole.im)))
    );
    const conjugate = partner >= 0 && areConjugate(coefficients, form.parts[partner].coefficients);
    if (!conjugate) out.push(poleSequence(pole, coefficients, n, false));
    else if (at < partner) {
      const upper = decideSign(pole.im) !== -1;
      const use = upper ? { pole, coefficients } : form.parts[partner];
      out.push(poleSequence(use.pole, use.coefficients, n, true));
    }
  });
  return add(...out);
}

function areConjugate(a: readonly Kx[], b: readonly Kx[]): boolean {
  return a.every((x, k) => {
    const [p, q] = [complexParts(x), complexParts(b[k])];
    return (
      p !== null &&
      q !== null &&
      isZeroNode(kxExpand(sub(p.re, q.re))) &&
      isZeroNode(kxExpand(add(p.im, q.im)))
    );
  });
}

/** `exp(a/z)`, `log(1 + a/z)` and square roots of `1 + a/z`. */
function tableInverse(f: Kx, z: string, n: Kx): Kx | null {
  if (f.kind === 'fn' && f.name === 'exp') {
    const p = powerOf(f.args[0], z);
    if (p === null || intValue(p.e) !== -1) return null;
    return mul(pow(p.rest, n), powi(fn('gamma', add(n, ONE)), -1));
  }
  const inside = f.kind === 'fn' && f.name === 'log' ? f.args[0] : f.kind === 'pow' ? f.base : null;
  if (inside === null) return null;
  // Read 1 + a/z.
  const l = linearParts(kxSimplify(kxExpand(mul(inside, sym(z)))), z);
  if (l === null || l.a.key !== '1') {
    const flipped = kxSimplify(powi(inside, -1));
    const turned = linearParts(kxSimplify(mul(flipped, sym(z))), z);
    if (f.kind !== 'fn' || turned === null || turned.a.key !== '1') {
      return null;
    }
    // log(1/x) = -log(x).
    return neg(tableInverse(fn('log', flipped), z, n) ?? ZERO);
  }
  const a = neg(l.b);
  if (f.kind === 'fn') {
    // log(1 - a/z) = - sum of a^n/(n z^n) for n >= 1.
    return mul(neg(pow(a, n)), powi(n, -1), fn('unitStep', sub(n, ONE)));
  }
  if (f.kind !== 'pow' || containsSym(f.exp, z)) return null;
  // (1 - a/z)^(-q) = sum of gamma(n + q)/(gamma(q) n!) (a/z)^n.
  const q = neg(f.exp);
  return mul(
    fn('gamma', add(n, q)),
    powi(fn('gamma', q), -1),
    powi(fn('gamma', add(n, ONE)), -1),
    pow(a, n)
  );
}

const holdsFunction = (x: Kx, z: string): boolean => {
  if (x.kind === 'num' || x.kind === 'sym' || !containsSym(x, z)) return false;
  if (x.kind === 'fn') return true;
  if (x.kind === 'pow') return intValue(x.exp) === null || holdsFunction(x.base, z);
  return x.args.some((a) => holdsFunction(a, z));
};

/** The causal sequence `x(n)`, `n >= 0`, with the Z-transform `X(z)`. */
export function inverseZCore(X: Kx, z: string, n: Kx): Kx {
  const rational: Kx[] = [];
  const out: Kx[] = [];
  for (const whole of X.kind === 'add' ? X.args : [X]) {
    const e = holdsFunction(whole, z) ? kxExpand(whole) : whole;
    for (const term of e.kind === 'add' ? e.args : [e]) {
      if (!holdsFunction(term, z)) {
        rational.push(term);
        continue;
      }
      let c: Kx = ONE;
      let shift = 0;
      const functions: Kx[] = [];
      for (const f of term.kind === 'mul' ? term.args : [term]) {
        const p = powerOf(f, z);
        const k = p === null ? null : intValue(p.e);
        if (k !== null) {
          c = mul(c, p!.rest);
          shift += k;
        } else functions.push(f);
      }
      const base = functions.length === 1 ? unknownOrTable(functions[0], z, n) : null;
      if (base === null) throw new NoClosedFormError(`no rule for ${toText(term)}`);
      if (shift > 0) throw new NoClosedFormError(`no rule for ${toText(term)}`);
      if (shift === 0) {
        out.push(mul(c, base));
        continue;
      }
      // z^(-k) X(z) is the sequence delayed by k.
      const moved = moveIndex(base, n, num(shift));
      out.push(mul(c, moved, fn('unitStep', add(n, num(shift)))));
    }
  }
  if (rational.length > 0) out.push(rationalInverse(add(...rational), z, n));
  return out.length === 0 ? ZERO : add(...out);
}

function unknownOrTable(f: Kx, z: string, n: Kx): Kx | null {
  if (f.kind === 'fn' && f.name === 'ztrans' && f.args.length === 3 && f.args[2].key === z) {
    const [y, from] = f.args;
    return from.kind === 'sym' ? kxSubstitute(y, from.name, n) : null;
  }
  return tableInverse(f, z, n);
}

function moveIndex(x: Kx, n: Kx, by: Kx): Kx {
  return n.kind === 'sym' ? kxSubstitute(x, n.name, add(n, by)) : x;
}
