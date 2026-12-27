/**
 * Expansions at infinity in powers of `n`, powers of `log(n)` and exponential factors (#1622).
 *
 * An expression is a sum of sectors `exp(E(n)) * sum of c n^p log(n)^q`, where `E` is a sum of
 * terms that grow with `n`. Each sector knows the power below which its terms are dropped.
 *
 * @packageDocumentation
 */

import { NoClosedFormError } from '../symbolic-core/no-closed-form.js';
import { factorialBig } from '../symbolic-kernel/bigint-helpers.js';
import {
  type Kx,
  SX_EULER_GAMMA as EULER_GAMMA,
  SX_HALF as HALF,
  SX_MINUS_ONE as MINUS_ONE,
  SX_ONE as ONE,
  SX_PI as PI,
  SX_TWO as TWO,
  SX_ZERO as ZERO,
  bernoulliRat,
  containsSym,
  fromRat,
  intValue,
  isZeroNode,
  ratValue,
  kxAdd as add,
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
import { kxSubstitute, kxDerivative } from '../symbolic-kernel/ops.js';
import { decideSign } from '../symbolic-kernel/partial-fractions.js';
import { isZeroKx, kxSimplify } from '../symbolic-kernel/ratio.js';
import { toText } from '../symbolic-kernel/text.js';
import {
  type ExactRat,
  makeRat,
  mpolyRatAdd as ratAdd,
  mpolyRatMul as ratMul,
  mpolyRatSub as ratSub,
} from '../symbolic-polynomial/exact-mpoly.js';

/** A term `c * n^p * log(n)^q`. */
export interface ScaleTerm {
  readonly p: ExactRat;
  readonly q: number;
  readonly c: Kx;
}

/** A series with an exponential factor. Terms with `p < floor` are unknown (null: exact). */
export interface Sector {
  readonly E: readonly ScaleTerm[];
  readonly terms: readonly ScaleTerm[];
  readonly floor: ExactRat | null;
}

const RAT0 = /* @__PURE__ */ makeRat(0n);
const RAT1 = /* @__PURE__ */ makeRat(1n);

/** Compare two exact rationals. */
export function ratCompare(a: ExactRat, b: ExactRat): number {
  const d = a.n * b.d - b.n * a.d;
  return d < 0n ? -1 : d > 0n ? 1 : 0;
}

const compareTerms = (a: ScaleTerm, b: ScaleTerm): number => ratCompare(b.p, a.p) || b.q - a.q;
const keyOf = (t: ScaleTerm): string => `${t.p.n}/${t.p.d},${t.q}`;
const higher = (a: ExactRat | null, b: ExactRat | null): ExactRat | null =>
  a === null ? b : b === null ? a : ratCompare(a, b) > 0 ? a : b;

/** Collect equal powers, drop zeros and terms below the floor, and sort from the largest. */
function collect(terms: readonly ScaleTerm[], floor: ExactRat | null): ScaleTerm[] {
  const groups = new Map<string, { t: ScaleTerm; c: Kx[] }>();
  for (const t of terms) {
    if (floor !== null && ratCompare(t.p, floor) < 0) continue;
    const g = groups.get(keyOf(t));
    if (g) g.c.push(t.c);
    else groups.set(keyOf(t), { t, c: [t.c] });
  }
  return [...groups.values()]
    .map(({ t, c }) => ({ ...t, c: c.length === 1 ? c[0] : kxSimplify(add(...c)) }))
    .filter((t) => !isZeroNode(t.c) && !isZeroKx(t.c))
    .sort(compareTerms);
}

const sectorKey = (E: readonly ScaleTerm[]): string =>
  E.map((t) => `${keyOf(t)}:${kxSimplify(t.c).key}`).join(';');

function joinSectors(all: readonly Sector[]): Sector[] {
  const groups = new Map<string, Sector[]>();
  for (const s of all) groups.set(sectorKey(s.E), [...(groups.get(sectorKey(s.E)) ?? []), s]);
  const out: Sector[] = [];
  for (const g of groups.values()) {
    const floor = g.reduce<ExactRat | null>((f, s) => higher(f, s.floor), null);
    const terms = collect(
      g.flatMap((s) => s.terms),
      floor
    );
    if (terms.length > 0 || floor !== null) out.push({ E: g[0].E, terms, floor });
  }
  return out;
}

const constant = (c: Kx): Sector[] =>
  isZeroNode(c) ? [] : [{ E: [], terms: [{ p: RAT0, q: 0, c }], floor: null }];

function multiplySectors(a: Sector, b: Sector): Sector {
  const lead = (s: Sector): ExactRat | null => s.terms[0]?.p ?? s.floor;
  const bound = (f: ExactRat | null, s: Sector): ExactRat | null => {
    const l = lead(s);
    return f === null || l === null ? null : ratAdd(f, l);
  };
  const floor = higher(bound(a.floor, b), bound(b.floor, a));
  const terms = a.terms.flatMap((x) =>
    b.terms.map((y) => ({ p: ratAdd(x.p, y.p), q: x.q + y.q, c: mul(x.c, y.c) }))
  );
  return { E: collect([...a.E, ...b.E], null), terms: collect(terms, floor), floor };
}

const multiply = (a: readonly Sector[], b: readonly Sector[]): Sector[] =>
  joinSectors(a.flatMap((x) => b.map((y) => multiplySectors(x, y))));

const scaled = (s: Sector, c: Kx): Sector => ({
  ...s,
  terms: s.terms.map((t) => ({ ...t, c: mul(c, t.c) })),
});

/** The sign of the growth of `exp(E)`: 0 for no factor. */
export function exponentSign(E: readonly ScaleTerm[]): 1 | -1 | 0 | null {
  return E.length === 0 ? 0 : decideSign(E[0].c);
}

/** The sector that grows fastest. The others are smaller by an exponential factor. */
export function dominantSector(s: readonly Sector[]): Sector {
  if (s.length === 0) throw new NoClosedFormError('an expression is 0 to all orders');
  let best = s[0];
  for (const x of s.slice(1)) {
    const gap = collect([...x.E, ...best.E.map((t) => ({ ...t, c: neg(t.c) }))], null);
    const sign = exponentSign(gap);
    if (sign === null) throw new NoClosedFormError('the growth of two terms has no known order');
    if (sign > 0) best = x;
  }
  if (best.terms.length === 0) throw new NoClosedFormError('more terms of a series are necessary');
  return best;
}

class Expander {
  constructor(
    readonly n: string,
    readonly depth: number
  ) {}

  /** `g(u) = sum of a_j u^j` for a series `u` whose powers are all negative. */
  private compose(u: Sector, coefficient: (j: number) => Kx): Sector {
    const lead = u.terms[0]?.p ?? u.floor;
    let out: Sector[] = constant(coefficient(0));
    if (lead === null) return out[0] ?? { E: [], terms: [], floor: null };
    if (ratCompare(lead, RAT0) >= 0) throw new NoClosedFormError('no expansion in powers');
    const floor = makeRat(BigInt(-this.depth));
    let power: Sector = { E: [], terms: [{ p: RAT0, q: 0, c: ONE }], floor: null };
    for (let j = 1; ; j++) {
      power = multiplySectors(power, u);
      const cut = higher(power.floor, floor);
      power = { E: [], terms: collect(power.terms, cut), floor: cut };
      if (power.terms.length === 0) {
        out = joinSectors([...out, { E: [], terms: [], floor: cut }]);
        break;
      }
      const c = coefficient(j);
      if (!isZeroNode(c)) out = joinSectors([...out, scaled(power, c)]);
    }
    return out[0] ?? { E: [], terms: [], floor };
  }

  /** Split off the leading term: `s = c n^p log(n)^q (1 + rest)`. */
  private leading(s: Sector): { lead: ScaleTerm; rest: Sector } {
    const [lead] = s.terms;
    const rest = s.terms.slice(1).map((t) => ({
      p: ratSub(t.p, lead.p),
      q: t.q - lead.q,
      c: kxSimplify(mul(t.c, powi(lead.c, -1))),
    }));
    return {
      lead,
      rest: { E: [], terms: rest, floor: s.floor === null ? null : ratSub(s.floor, lead.p) },
    };
  }

  private power(base: Sector, e: Kx): Sector {
    const { lead, rest } = this.leading(base);
    const q = ratValue(e);
    let binomial: Kx = ONE;
    let at = 0;
    const tail = this.compose(rest, (j) => {
      for (; at < j; at++) binomial = mul(binomial, sub(e, num(at)), num(1n, BigInt(at + 1)));
      return kxSimplify(binomial);
    });
    const c = pow(lead.c, e);
    const E = base.E.map((t) => ({ ...t, c: mul(t.c, e) }));
    if (q === null) {
      if (lead.q !== 0) throw new NoClosedFormError('no rule for a power of a logarithm');
      const shift = { p: RAT0, q: 1, c: mul(e, fromRat(lead.p)) };
      return { ...scaled(tail, c), E: collect([...E, shift], null) };
    }
    const logs = ratMul(makeRat(BigInt(lead.q)), q);
    if (logs.d !== 1n) throw new NoClosedFormError('no rule for a root of a logarithm');
    const factor: ScaleTerm = { p: ratMul(lead.p, q), q: Number(logs.n), c };
    return multiplySectors(tail, { E, terms: [factor], floor: null });
  }

  private log(u: readonly Sector[]): Sector[] {
    const s = dominantSector(u);
    const { lead, rest } = this.leading(s);
    if (lead.q !== 0) throw new NoClosedFormError('no rule for the logarithm of a logarithm');
    if (decideSign(lead.c) !== 1) throw new NoClosedFormError('the logarithm of a negative value');
    const tail = this.compose(rest, (j) => (j === 0 ? ZERO : num(j % 2 === 1 ? 1n : -1n, j)));
    const head: ScaleTerm[] = [
      ...s.E,
      { p: RAT0, q: 0, c: fn('log', lead.c) },
      { p: RAT0, q: 1, c: fromRat(lead.p) },
    ];
    return joinSectors([{ E: [], terms: collect(head, null), floor: null }, tail]);
  }

  private exp(u: readonly Sector[]): Sector[] {
    if (u.length === 0) return constant(ONE);
    if (u.length > 1 || u[0].E.length > 0) {
      const s = dominantSector(u);
      if (exponentSign(s.E) !== -1) throw new NoClosedFormError('no rule for a double exponential');
      return constant(ONE);
    }
    const [s] = u;
    if (s.floor !== null && ratCompare(s.floor, RAT0) > 0) {
      throw new NoClosedFormError('more terms of a series are necessary');
    }
    const E: ScaleTerm[] = [];
    const rest: ScaleTerm[] = [];
    let factor: ScaleTerm = { p: RAT0, q: 0, c: ONE };
    for (const t of s.terms) {
      const sign = ratCompare(t.p, RAT0);
      const power = ratValue(t.c);
      if (sign < 0) rest.push(t);
      else if (sign === 0 && t.q === 0) factor = { ...factor, c: exp(t.c) };
      else if (sign === 0 && t.q === 1 && power !== null) factor = { ...factor, p: power };
      else if (sign === 0 && t.q < 0) throw new NoClosedFormError('no expansion in powers');
      else E.push(t);
    }
    const tail = this.compose({ E: [], terms: rest, floor: s.floor }, (j) =>
      num(1n, factorialBig(j))
    );
    return [multiplySectors(tail, { E, terms: [factor], floor: null })];
  }

  /** One sector without an exponential factor that grows to plus infinity. */
  private large(u: readonly Sector[]): Sector[] {
    const s = dominantSector(u);
    const { p, q, c } = s.terms[0];
    const grows = ratCompare(p, RAT0) > 0 || (ratCompare(p, RAT0) === 0 && q > 0);
    if (s.E.length > 0 || !grows || decideSign(c) !== 1) {
      throw new NoClosedFormError('no expansion for this argument');
    }
    return [s];
  }

  private inverse(u: readonly Sector[], k: number): Sector[] {
    return [this.power(dominantSector(u), num(-k))];
  }

  /** `a0 + sum over j >= 1 of a_j u^(-j*step - shift)` with Bernoulli numbers. */
  private bernoulliTail(
    u: readonly Sector[],
    shift: number,
    c: (j: number, b: Kx) => Kx
  ): Sector[] {
    const out: Sector[] = [];
    const lead = dominantSector(u).terms[0].p;
    const floor = makeRat(BigInt(-this.depth));
    for (let j = 1; ; j++) {
      const order = 2 * j + shift;
      const p = ratMul(lead, makeRat(BigInt(-order)));
      if (ratCompare(p, floor) < 0) {
        out.push({ E: [], terms: [], floor: higher(p, floor) });
        return out;
      }
      out.push(...this.inverse(u, order).map((s) => scaled(s, c(j, fromRat(bernoulliRat(2 * j))))));
    }
  }

  private logGamma(given: readonly Sector[]): Sector[] {
    const u = this.large(given);
    const L = this.log(u);
    // (u - 1/2) log(u) - u + log(2 pi)/2 + sum of B_2j/(2j (2j - 1) u^(2j - 1)).
    return joinSectors([
      ...multiply([...u, ...constant(neg(HALF))], L),
      ...u.map((s) => scaled(s, MINUS_ONE)),
      ...constant(mul(HALF, fn('log', mul(TWO, PI)))),
      ...this.bernoulliTail(u, -1, (j, b) => mul(b, num(1n, BigInt(2 * j * (2 * j - 1))))),
    ]);
  }

  private polygamma(m: number, given: readonly Sector[]): Sector[] {
    const u = this.large(given);
    if (m === 0) {
      return joinSectors([
        ...this.log(u),
        ...this.inverse(u, 1).map((s) => scaled(s, neg(HALF))),
        ...this.bernoulliTail(u, 0, (j, b) => neg(mul(b, num(1n, BigInt(2 * j))))),
      ]);
    }
    const sign = num(m % 2 === 1 ? 1 : -1);
    return joinSectors([
      ...this.inverse(u, m).map((s) => scaled(s, mul(sign, num(factorialBig(m - 1))))),
      ...this.inverse(u, m + 1).map((s) => scaled(s, mul(sign, HALF, num(factorialBig(m))))),
      ...this.bernoulliTail(u, m, (j, b) =>
        mul(sign, b, num(factorialBig(2 * j + m - 1), factorialBig(2 * j)))
      ),
    ]);
  }

  /** A smooth function at a finite limit of its argument. */
  private taylor(name: string, u: readonly Sector[]): Sector[] {
    const s: Sector = u.length === 0 ? { E: [], terms: [], floor: null } : dominantSector(u);
    if (s.E.length > 0) {
      if (exponentSign(s.E) !== -1) throw new NoClosedFormError(`no expansion of ${name}`);
      return constant(fn(name, ZERO));
    }
    const limit = s.terms.find((t) => ratCompare(t.p, RAT0) === 0 && t.q === 0)?.c ?? ZERO;
    const rest = s.terms.filter((t) => !(ratCompare(t.p, RAT0) === 0 && t.q === 0));
    const derivatives: Kx[] = [fn(name, sym('__u'))];
    const tail = this.compose({ E: [], terms: rest, floor: s.floor }, (j) => {
      while (derivatives.length <= j) {
        derivatives.push(kxDerivative(derivatives[derivatives.length - 1], '__u'));
      }
      return kxSimplify(mul(kxSubstitute(derivatives[j], '__u', limit), num(1n, factorialBig(j))));
    });
    return [tail];
  }

  private call(name: string, args: readonly Kx[]): Sector[] {
    const u = this.expand(args[args.length - 1]);
    switch (name) {
      case 'exp':
        return this.exp(u);
      case 'log':
        return this.log(u);
      case 'loggamma':
        return this.logGamma(u);
      case 'gamma':
        return this.exp(this.logGamma(u));
      case 'digamma':
        return this.polygamma(0, u);
      case 'harmonicNumber':
        // H(u) = digamma(u) + 1/u + eulerGamma.
        return joinSectors([
          ...this.polygamma(0, u),
          ...this.inverse(u, 1),
          ...constant(EULER_GAMMA),
        ]);
      case 'polygamma': {
        const m = intValue(args[0]);
        if (m === null || m < 0) throw new NoClosedFormError('no expansion of polygamma');
        return this.polygamma(m, u);
      }
      case 'abs':
        return decideSign(dominantSector(u).terms[0].c) === -1
          ? u.map((s) => scaled(s, MINUS_ONE))
          : [...u];
      default:
    }
    const s = u.length === 0 ? null : dominantSector(u);
    const grows =
      s !== null &&
      (exponentSign(s.E) === 1 ||
        (s.E.length === 0 && s.terms.length > 0 && compareTerms(s.terms[0], UNIT) < 0));
    if (grows && s !== null) {
      const sign = decideSign(s.terms[0].c);
      if (sign === null) throw new NoClosedFormError(`no expansion of ${name}`);
      if (name === 'atan') {
        const inner = this.taylor('atan', this.inverse(u, 1)).map((x) => scaled(x, MINUS_ONE));
        return joinSectors([...constant(mul(num(sign), HALF, PI)), ...inner]);
      }
      // These reach their limit exponentially fast.
      if (['tanh', 'coth', 'erf', 'sign'].includes(name)) return constant(num(sign));
      throw new NoClosedFormError(`no expansion of ${name} at infinity`);
    }
    return this.taylor(name, u);
  }

  expand(x: Kx): Sector[] {
    if (!containsSym(x, this.n)) return constant(x);
    switch (x.kind) {
      case 'sym':
        return [{ E: [], terms: [{ p: RAT1, q: 0, c: ONE }], floor: null }];
      case 'add':
        return joinSectors(x.args.flatMap((a) => this.expand(a)));
      case 'mul':
        return x.args.reduce<Sector[]>((acc, a) => multiply(acc, this.expand(a)), constant(ONE));
      case 'pow': {
        if (containsSym(x.exp, this.n)) {
          const base = this.log(this.expand(x.base));
          return this.exp(multiply(this.expand(x.exp), base));
        }
        const u = this.expand(x.base);
        const k = intValue(x.exp);
        if (k !== null && k >= 0 && k <= 12 && u.length > 1) {
          let out = constant(ONE);
          for (let j = 0; j < k; j++) out = multiply(out, u);
          return out;
        }
        return [this.power(dominantSector(u), x.exp)];
      }
      case 'fn':
        return this.call(x.name, x.args);
      default:
        throw new NoClosedFormError(`no expansion of ${toText(x)}`);
    }
  }
}

const UNIT: ScaleTerm = { p: RAT0, q: 0, c: ONE };

/**
 * Expand `x` at `n = infinity`. Each sector keeps its terms down to the power `n^(-order)`; a
 * sector with an exponential factor, or one that is small, keeps `order` powers below its leading
 * term when `relative` is set.
 */
export function expandAtInfinity(x: Kx, n: string, order: number, relative: boolean): Sector[] {
  for (const extra of [2, 6, 12, 20]) {
    const sectors = joinSectors(new Expander(n, order + extra).expand(x));
    const cut = sectors.map((s) => {
      const lead = s.terms[0]?.p;
      const anchor = lead !== undefined && (relative || s.E.length > 0) ? lead : RAT0;
      const low = ratSub(anchor, makeRat(BigInt(order)));
      const enough = s.floor === null || (lead !== undefined && ratCompare(s.floor, low) <= 0);
      const reached = enough || (!relative && s.floor !== null && ratCompare(s.floor, low) <= 0);
      return reached
        ? { ...s, terms: s.terms.filter((t) => ratCompare(t.p, low) >= 0), floor: low }
        : null;
    });
    if (!cut.includes(null)) return cut.filter((s) => s !== null && s.terms.length > 0) as Sector[];
  }
  throw new NoClosedFormError('the terms of the expansion cancel');
}

/** The node of a term. */
export function scaleTermNode(t: ScaleTerm, n: string): Kx {
  const N = sym(n);
  return mul(kxSimplify(t.c), pow(N, fromRat(t.p)), powi(fn('log', N), t.q));
}

/** The node of the exponential factor of a sector. */
export function exponentNode(E: readonly ScaleTerm[], n: string): Kx {
  const N = sym(n);
  return mul(
    ...E.map((t) => {
      // exp(c n^p log(n)) is n^(c n^p).
      if (t.q === 1) return pow(N, mul(kxSimplify(t.c), pow(N, fromRat(t.p))));
      return exp(scaleTermNode(t, n));
    })
  );
}

/** The node of an expansion. */
export function sectorsNode(sectors: readonly Sector[], n: string): Kx {
  return add(
    ...sectors.map((s) => {
      // exp(c log(n)) with a rational c is a power of n, which joins the powers of the terms.
      const isPower = (t: ScaleTerm): boolean =>
        t.p.n === 0n && t.q === 1 && ratValue(kxSimplify(t.c)) !== null;
      const shift = s.E.filter(isPower).reduce(
        (p, t) => ratAdd(p, ratValue(kxSimplify(t.c))!),
        RAT0
      );
      const E = s.E.filter((t) => !isPower(t));
      const terms = s.terms.map((t) => scaleTermNode({ ...t, p: ratAdd(t.p, shift) }, n));
      return mul(exponentNode(E, n), add(...terms));
    })
  );
}
