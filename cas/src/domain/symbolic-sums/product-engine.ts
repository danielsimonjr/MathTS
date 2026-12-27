/**
 * Closed forms of finite and infinite products (#1622).
 *
 * @packageDocumentation
 */

import { NoClosedFormError } from '../symbolic-core/no-closed-form.js';
import {
  type Kx,
  SX_INF as INF,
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
  kxSub as sub,
  kxSym as sym,
} from '../symbolic-kernel/nodes.js';
import { complexParts, kxSubstitute, kxExpand } from '../symbolic-kernel/ops.js';
import { decideSign, poleNode, rationalForm } from '../symbolic-kernel/partial-fractions.js';
import { quotientParts, kxSimplify } from '../symbolic-kernel/ratio.js';
import { toText } from '../symbolic-kernel/text.js';
import { shortestForm } from '../integral-transforms/pieces.js';
import { isRationalIn } from './sequence-terms.js';
import { sumCore } from './summation-engine.js';

/** A product with numeric ends and at most this many factors is multiplied factor by factor. */
const DIRECT_LIMIT = 1000;

/** The factor `lead * product of (k + a)^m`. */
interface LinearFactors {
  readonly lead: Kx;
  readonly roots: ReadonlyArray<{ readonly a: Kx; readonly power: number }>;
}

/** A rational function of `k` as linear factors, or null. */
export function linearFactors(R: Kx, k: string): LinearFactors | null {
  const { n, d } = quotientParts(R);
  const down = rationalForm(mul(n, powi(d, -1)), k);
  const up = rationalForm(mul(d, powi(n, -1)), k);
  if (down === null || up === null) return null;
  const lead = kxSimplify(down.numerator[down.numerator.length - 1]);
  return {
    lead,
    roots: [
      ...up.poles.map((p) => ({ a: neg(poleNode(p)), power: p.order })),
      ...down.poles.map((p) => ({ a: neg(poleNode(p)), power: -p.order })),
    ],
  };
}

/** Split `f` into `exp(E(k))`, a rational part and other factors. */
function splitFactors(
  f: Kx,
  k: string
): { exponent: Kx; rational: Kx; bases: Array<{ base: Kx; e: Kx }> } {
  const exponents: Kx[] = [];
  const rational: Kx[] = [];
  const bases: Array<{ base: Kx; e: Kx }> = [];
  for (const g of f.kind === 'mul' ? f.args : [f]) {
    if (g.kind === 'fn' && g.name === 'exp') exponents.push(g.args[0]);
    else if (g.kind === 'pow' && !containsSym(g.base, k) && containsSym(g.exp, k)) {
      bases.push({ base: g.base, e: g.exp });
    } else if (isRationalIn(g, k)) rational.push(g);
    else if (g.kind === 'pow' && !containsSym(g.exp, k) && isRationalIn(g.base, k)) {
      // (R(k))^q of a constant q: exp(q log R).
      bases.push({ base: g, e: ONE });
    } else throw new NoClosedFormError(`no rule for the product of ${toText(g)}`);
  }
  return { exponent: add(...exponents), rational: mul(...rational), bases };
}

/** `product for k = a to b of f(k)` in closed form. `b` can be infinite. */
export function productCore(f: Kx, k: string, a: Kx, b: Kx): Kx {
  const [first, last] = [intValue(a), intValue(b)];
  if (first !== null && last !== null) {
    if (last < first) return ONE;
    if (last - first < DIRECT_LIMIT) {
      const factors: Kx[] = [];
      for (let j = first; j <= last; j++) factors.push(kxSubstitute(f, k, num(j)));
      return shortestForm(mul(...factors));
    }
  }
  const infinite = b.key === 'Infinity';
  const { exponent, rational, bases } = splitFactors(f, k);
  const out: Kx[] = [];
  if (!isZeroNode(exponent)) out.push(exp(sumCore(exponent, k, a, b)));
  for (const { base, e } of bases) {
    if (e.key === '1' && base.kind === 'pow') {
      out.push(pow(productCore(base.base, k, a, b), base.exp));
    } else out.push(pow(base, sumCore(e, k, a, b)));
  }
  if (rational.key !== '1') {
    const factors = linearFactors(kxSimplify(rational), k);
    if (factors === null)
      throw new NoClosedFormError(`no rule for the product of ${toText(rational)}`);
    out.push(infinite ? infiniteProduct(factors, a) : finiteProduct(factors, a, b));
  }
  return shortestForm(mul(...out));
}

function finiteProduct({ lead, roots }: LinearFactors, a: Kx, b: Kx): Kx {
  const out: Kx[] = [pow(lead, add(sub(b, a), ONE))];
  // gamma(z)^power of the ends, joined when two arguments differ by a small integer.
  const gammas: Array<{ z: Kx; power: number }> = [];
  const put = (z: Kx, power: number): void => {
    const near = gammas.find((g) => smallGap(g.z, z) !== null);
    if (near === undefined) {
      gammas.push({ z, power });
      return;
    }
    out.push(powi(risingProduct(near.z, smallGap(near.z, z)!), power));
    near.power += power;
  };
  for (const { a: root, power } of roots) {
    const from = kxExpand(add(a, root));
    const start = intValue(from);
    if (start !== null && start <= 0) {
      // A factor is 0 when the range holds it.
      const at = decideSign(add(b, root));
      if (at === null) throw new NoClosedFormError('a factor may be 0 in the range');
      if (at >= 0) {
        if (power < 0) throw new RangeError('a factor of the product is not finite');
        return ZERO;
      }
    }
    put(kxExpand(add(b, root, ONE)), power);
    put(from, -power);
  }
  return kxSimplify(mul(...out, reflectGammas(gammas)));
}

/** The integer `to - from` when it is small, or null. */
function smallGap(from: Kx, to: Kx): number | null {
  const gap = intValue(kxExpand(sub(to, from)));
  return gap !== null && Math.abs(gap) <= 50 ? gap : null;
}

/** `gamma(z + n)/gamma(z)`. */
function risingProduct(z: Kx, n: number): Kx {
  const low = n >= 0 ? z : add(z, num(n));
  const factors = Array.from({ length: Math.abs(n) }, (_, j) => add(low, num(j)));
  return powi(mul(...factors), n >= 0 ? 1 : -1);
}

/** `product for k >= a`: it converges when the factors tend to 1 fast enough. */
function infiniteProduct({ lead, roots }: LinearFactors, a: Kx): Kx {
  const count = roots.reduce((s, r) => s + r.power, 0);
  const size = decideSign(sub(lead, ONE));
  if (count !== 0 || size !== 0) {
    const falls = count < 0 || (count === 0 && size === -1 && decideSign(lead) !== -1);
    if (falls) return ZERO;
    if (grows(lead, roots, a) && (count > 0 || size === 1)) return INF;
    throw new NoClosedFormError('the product does not converge');
  }
  const drift = kxSimplify(add(...roots.map((r) => mul(num(r.power), r.a))));
  if (!isZeroNode(drift)) {
    const s = decideSign(drift);
    // The factors are 1 + drift/k + ..., so the product tends to 0 or grows.
    if (s === -1) return ZERO;
    if (s === 1 && grows(lead, roots, a)) return INF;
    throw new NoClosedFormError('the product does not converge');
  }
  const shifted: Array<{ z: Kx; power: number }> = [];
  for (const { a: root, power } of roots) {
    const z = kxExpand(add(a, root));
    const at = intValue(z);
    if (at !== null && at <= 0) {
      if (power < 0) throw new RangeError('a factor of the product is not finite');
      return ZERO;
    }
    // product of (k + root)^power is gamma(z)^(-power) up to factors that cancel.
    shifted.push({ z, power: -power });
  }
  return reflectGammas(shifted);
}

/** True when every factor is positive, so that a divergent product tends to infinity. */
function grows(lead: Kx, roots: LinearFactors['roots'], a: Kx): boolean {
  // Complex roots come in pairs, and a pair with a positive real part gives a positive factor.
  const positive = (z: Kx): boolean => {
    const parts = complexParts(z);
    return parts !== null && decideSign(parts.re) === 1;
  };
  return decideSign(lead) === 1 && roots.every((r) => positive(add(a, r.a)));
}

/** Join `gamma(z) gamma(n - z)` into sines, and leave the other gamma functions. */
function reflectGammas(given: Array<{ z: Kx; power: number }>): Kx {
  const list = given.map((g) => ({ ...g }));
  const out: Kx[] = [];
  for (let i = 0; i < list.length; i++) {
    for (let j = i + 1; j < list.length; j++) {
      const n = intValue(kxExpand(add(list[i].z, list[j].z)));
      if (n === null || n < 1 || n > 60 || list[i].z.kind === 'num') continue;
      if (Math.sign(list[i].power) !== Math.sign(list[j].power)) continue;
      const m =
        Math.sign(list[i].power) * Math.min(Math.abs(list[i].power), Math.abs(list[j].power));
      if (m === 0) continue;
      const z = list[i].z;
      // gamma(z) gamma(n - z) = (1 - z)(2 - z)...(n - 1 - z) pi/sin(pi z).
      const head = Array.from({ length: n - 1 }, (_, s) => sub(num(s + 1), z));
      out.push(powi(mul(PI, ...head, powi(sineOf(mul(PI, z)), -1)), m));
      list[i].power -= m;
      list[j].power -= m;
    }
  }
  return kxSimplify(mul(...out, ...list.map((g) => powi(fn('gamma', g.z), g.power))));
}

/** `sin(u)` with `sin(i v) = i sinh(v)`, for `u` a real or an imaginary angle plus `k*pi`. */
function sineOf(u: Kx): Kx {
  const e = kxExpand(u);
  if (!containsSym(e, 'i')) {
    const whole = e.kind === 'add' ? e.args.find((x) => intValue(div(x, PI)) !== null) : undefined;
    if (whole === undefined) return fn('sin', e);
    const sign = intValue(div(whole, PI))! % 2 === 0 ? 1 : -1;
    return mul(num(sign), fn('sin', sub(e, whole)));
  }
  const terms = e.kind === 'add' ? e.args : [e];
  const real = add(...terms.filter((x) => !containsSym(x, 'i')));
  const imaginary = kxExpand(div(sub(e, real), sym('i')));
  const wave = add(
    mul(fn('sin', real), fn('cosh', imaginary)),
    mul(sym('i'), fn('cos', real), fn('sinh', imaginary))
  );
  return wave;
}
