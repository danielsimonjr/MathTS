/**
 * Rational normal form of the canonical expressions of `sx.ts`.
 *
 * An expression is read as a quotient of two polynomials over the rationals. The generators of
 * the polynomial ring are the symbols, the function calls and the roots that it holds. A root
 * keeps its relation (`g^2 = 2` for `sqrt(2)`, `i^2 = -1`, `sin(u)^2 = 1 - cos(u)^2`), so
 * `(sqrt(2) + 1)*(sqrt(2) - 1)` reduces to 1.
 *
 * @packageDocumentation
 */

import { type BigRat, bigRat } from '../../../../functions/src/typed/algebra/expr-ast.js';
import { factorUnivariateZ } from '../../../../functions/src/typed/factorization/zassenhaus.js';
import {
  type ExactRat,
  type MPoly,
  RAT_ONE,
  clearDenominators,
  makeMPoly,
  mpolyAdd,
  mpolyConst,
  mpolyConstValue,
  mpolyExactDiv,
  mpolyGcd,
  mpolyIsZero,
  mpolyMul,
  mpolyPow,
  mpolyScale,
  mpolyVar,
  mpolyZero,
  mpolyRatDiv,
  lcmBig,
  makeRat,
} from '../symbolic-polynomial/exact-mpoly.js';
import {
  SX_I,
  SX_ONE,
  SX_ZERO,
  type Sx,
  sxAdd,
  sxCall,
  sxExpand,
  sxFreeSymbols,
  sxHas,
  sxInteger,
  sxIsZeroNum,
  sxMul,
  sxNum,
  sxPow,
  sxRat,
  sxRational,
  sxSplitCoefficient,
} from './sx.js';

/** One generator of the ring: `value^(1/root)`, with an optional relation for a high power. */
interface Generator {
  /** The expression whose `root`-th root is the generator. */
  value: Sx;
  root: bigint;
  /** The power that the relation replaces, and its replacement. */
  relation?: { power: number; value: Sx };
}

/** A quotient of two polynomials. */
interface Fraction2 {
  n: MPoly;
  d: MPoly;
}

const TERM_LIMIT = 4_000;

class Ring {
  readonly generators = new Map<string, Generator>();
  vars: string[] = [];

  private note(id: string, value: Sx, root: bigint): void {
    const old = this.generators.get(id);
    if (old) old.root = lcmBig(old.root, root);
    else this.generators.set(id, { value, root });
  }

  /** The parts of `base^exp`: generator id, generator value and rational exponent. */
  private parts(base: Sx, exp: Sx): Array<{ id: string; value: Sx; e: BigRat }> {
    const out: Array<{ id: string; value: Sx; e: BigRat }> = [];
    for (const t of exp.kind === 'add' ? exp.terms : [exp]) {
      const { c, rest } = sxSplitCoefficient(t);
      if (rest === null) out.push({ id: base.key, value: base, e: c });
      else out.push({ id: `${base.key}^${rest.key}`, value: sxPow(base, rest), e: c });
    }
    return out;
  }

  private callParts(e: Sx): Array<{ id: string; value: Sx; e: BigRat }> {
    if (e.kind === 'call' && e.fn === 'exp') {
      const u = e.args[0];
      return (u.kind === 'add' ? u.terms : [u]).map((t) => {
        const { c, rest } = sxSplitCoefficient(t);
        const unit = rest ?? SX_ONE;
        return { id: `exp ${unit.key}`, value: sxCall('exp', unit), e: c };
      });
    }
    return [{ id: e.key, value: e, e: { num: 1n, den: 1n } }];
  }

  collect(e: Sx): void {
    switch (e.kind) {
      case 'num':
        return;
      case 'sym':
        this.note(e.key, e, 1n);
        return;
      case 'add':
        for (const t of e.terms) this.collect(t);
        return;
      case 'mul':
        for (const t of e.factors) this.collect(t);
        return;
      case 'call':
        for (const p of this.callParts(e)) this.note(p.id, p.value, p.e.den);
        return;
      case 'pow': {
        if (sxInteger(e.exp) !== null) {
          this.collect(e.base);
          return;
        }
        for (const p of this.parts(e.base, e.exp)) {
          if (p.id === e.base.key && p.e.den === 1n) this.collect(e.base);
          else {
            this.note(p.id, p.value, p.e.den);
            if (p.id === e.base.key && e.base.kind === 'add') this.collect(e.base);
          }
        }
      }
    }
  }

  close(): void {
    for (const g of this.generators.values()) {
      if (g.value.key === SX_I.key) g.relation = { power: 2, value: sxNum(-1) };
      else if (g.root > 1n && (g.value.kind === 'num' || g.value.kind === 'add')) {
        g.relation = { power: Number(g.root), value: g.value };
      } else if (g.value.kind === 'call' && (g.value.fn === 'sin' || g.value.fn === 'sinh')) {
        const mate = sxCall(g.value.fn === 'sin' ? 'cos' : 'cosh', g.value.args[0]);
        if (this.generators.has(mate.key)) {
          const square = sxPow(mate, sxNum(2));
          g.relation = {
            power: 2,
            value:
              g.value.fn === 'sin'
                ? sxAdd(SX_ONE, sxMul(sxNum(-1), square))
                : sxAdd(sxNum(-1), square),
          };
        }
      }
    }
    // A generator with a relation comes first, so that a division eliminates it first.
    this.vars = [...this.generators.keys()].sort((a, b) => {
      const ra = this.generators.get(a)?.relation ? 0 : 1;
      const rb = this.generators.get(b)?.relation ? 0 : 1;
      return ra - rb || (a < b ? -1 : 1);
    });
  }

  one(): MPoly {
    return mpolyConst(this.vars, RAT_ONE);
  }

  private generatorPower(id: string, e: BigRat): Fraction2 {
    const g = this.generators.get(id);
    if (g === undefined) throw new RangeError(`unknown generator ${id}`);
    const n = Number((e.num * g.root) / e.den);
    if (Math.abs(n) > 400) throw new RangeError('the power of a generator is too large');
    const p = mpolyPow(mpolyVar(this.vars, this.vars.indexOf(id)), Math.abs(n));
    return n >= 0 ? { n: p, d: this.one() } : { n: this.one(), d: p };
  }

  fraction(e: Sx): Fraction2 {
    switch (e.kind) {
      case 'num':
        return {
          n: mpolyConst(this.vars, makeRat(e.value.num, e.value.den)),
          d: this.one(),
        };
      case 'sym':
        return this.generatorPower(e.key, { num: 1n, den: 1n });
      case 'call':
        return this.callParts(e)
          .map((p) => this.generatorPower(p.id, p.e))
          .reduce((a, b) => this.times(a, b));
      case 'add':
        return e.terms.map((t) => this.fraction(t)).reduce((a, b) => this.plus(a, b));
      case 'mul':
        return e.factors.map((t) => this.fraction(t)).reduce((a, b) => this.times(a, b));
      case 'pow': {
        const k = sxInteger(e.exp);
        if (k !== null) {
          if (Math.abs(k) > 400) throw new RangeError('the power is too large');
          const b = this.fraction(e.base);
          const p = { n: mpolyPow(b.n, Math.abs(k)), d: mpolyPow(b.d, Math.abs(k)) };
          return k >= 0 ? p : { n: p.d, d: p.n };
        }
        return this.parts(e.base, e.exp)
          .map((p) => {
            const g = this.generators.get(p.id);
            if (p.id === e.base.key && p.e.den === 1n && (g === undefined || g.root === 1n)) {
              return this.fraction(sxPow(e.base, sxRat(p.e)));
            }
            return this.generatorPower(p.id, p.e);
          })
          .reduce((a, b) => this.times(a, b));
      }
    }
  }

  times(a: Fraction2, b: Fraction2): Fraction2 {
    const n = mpolyMul(a.n, b.n);
    const d = mpolyMul(a.d, b.d);
    this.guard(n, d);
    return { n, d };
  }

  plus(a: Fraction2, b: Fraction2): Fraction2 {
    if (samePoly(a.d, b.d)) return { n: mpolyAdd(a.n, b.n), d: a.d };
    const aConstant = mpolyConstValue(a.d);
    const bConstant = mpolyConstValue(b.d);
    if (aConstant !== null && bConstant !== null) {
      return {
        n: mpolyAdd(
          mpolyScale(a.n, mpolyRatDiv(RAT_ONE, aConstant)),
          mpolyScale(b.n, mpolyRatDiv(RAT_ONE, bConstant))
        ),
        d: this.one(),
      };
    }
    const g = mpolyGcd(a.d, b.d);
    const da = divideExactly(a.d, g);
    const db = divideExactly(b.d, g);
    const n = mpolyAdd(mpolyMul(a.n, db), mpolyMul(b.n, da));
    const d = mpolyMul(a.d, db);
    this.guard(n, d);
    return { n, d };
  }

  private guard(...ps: MPoly[]): void {
    if (ps.some((p) => p.terms.length > TERM_LIMIT)) {
      throw new RangeError('the rational form has too many terms');
    }
  }

  /** Apply the relations until no power of a related generator is too high. */
  reduce(p: MPoly): Fraction2 {
    let value: Fraction2 = { n: p, d: this.one() };
    for (let pass = 0; pass < 200; pass++) {
      let hit = false;
      for (const [index, id] of this.vars.entries()) {
        const relation = this.generators.get(id)?.relation;
        if (relation === undefined) continue;
        if (!value.n.terms.some((t) => t.powers[index] >= relation.power)) continue;
        hit = true;
        const replacement = this.fraction(relation.value);
        const low = value.n.terms.filter((t) => t.powers[index] < relation.power);
        const high = value.n.terms
          .filter((t) => t.powers[index] >= relation.power)
          .map((t) => ({
            powers: t.powers.map((q, i) => (i === index ? q - relation.power : q)),
            coeff: t.coeff,
          }));
        const sum = this.plus(
          { n: makeMPoly(this.vars, low), d: this.one() },
          this.times({ n: makeMPoly(this.vars, high), d: this.one() }, replacement)
        );
        value = { n: sum.n, d: mpolyMul(value.d, sum.d) };
        break;
      }
      if (!hit) return value;
    }
    throw new RangeError('the rational form does not settle');
  }

  /** Multiply by the conjugate until no square root is left in the denominator. */
  rationalize(f: Fraction2): Fraction2 {
    let { n, d } = f;
    for (let pass = 0; pass < 12; pass++) {
      const index = this.vars.findIndex((id, i) => {
        const relation = this.generators.get(id)?.relation;
        return relation?.power === 2 && d.terms.some((t) => t.powers[i] === 1);
      });
      if (index < 0) break;
      // d = a + b*g, and (a + b*g)*(a - b*g) holds no odd power of g.
      const conjugate = makeMPoly(
        this.vars,
        d.terms.map((t) => ({
          powers: t.powers,
          coeff: t.powers[index] === 1 ? { n: -t.coeff.n, d: t.coeff.d } : t.coeff,
        }))
      );
      const up = this.reduce(mpolyMul(n, conjugate));
      const down = this.reduce(mpolyMul(d, conjugate));
      if (mpolyIsZero(down.n)) throw new RangeError('division by zero');
      n = mpolyMul(up.n, down.d);
      d = mpolyMul(down.n, up.d);
      this.guard(n, d);
      const g = mpolyGcd(n, d);
      n = divideExactly(n, g);
      d = divideExactly(d, g);
    }
    return { n, d };
  }

  toSx(p: MPoly): Sx {
    const terms = p.terms.map((t) => {
      const factors: Sx[] = [sxRat({ num: t.coeff.n, den: t.coeff.d })];
      t.powers.forEach((k, i) => {
        if (k === 0) return;
        const g = this.generators.get(this.vars[i]);
        if (g !== undefined) factors.push(sxPow(g.value, sxRat(bigRat(BigInt(k), g.root))));
      });
      return sxMul(...factors);
    });
    return sxAdd(...terms);
  }
}

function samePoly(a: MPoly, b: MPoly): boolean {
  return (
    a.terms.length === b.terms.length &&
    a.terms.every((t, i) => {
      const u = b.terms[i];
      return (
        t.coeff.n === u.coeff.n &&
        t.coeff.d === u.coeff.d &&
        t.powers.every((q, j) => q === u.powers[j])
      );
    })
  );
}

function divideExactly(a: MPoly, b: MPoly): MPoly {
  const q = mpolyExactDiv(a, b);
  if (q === null) throw new RangeError('the rational form has no exact quotient');
  return q;
}

/** Simplify the arguments of every call and the bases of every root first. */
function prepare(e: Sx): Sx {
  switch (e.kind) {
    case 'num':
    case 'sym':
      return e;
    case 'add':
      return sxAdd(...e.terms.map(prepare));
    case 'mul':
      return sxMul(...e.factors.map(prepare));
    case 'pow':
      return sxInteger(e.exp) !== null
        ? sxPow(prepare(e.base), e.exp)
        : sxPow(sxCancel(e.base), sxCancel(e.exp));
    case 'call':
      return sxCall(e.fn, ...e.args.map(sxCancel));
  }
}

/**
 * The numerator and the denominator of `e` in lowest terms, with integer coefficients that have
 * no common factor. Square roots in the denominator are rationalized.
 *
 * @throws RangeError when the form grows above the size limit or the denominator is 0
 */
export function sxNumerDenom(e: Sx): { num: Sx; den: Sx } {
  const { ring, f } = normalFraction(e);
  return { num: ring.toSx(f.n), den: ring.toSx(f.d) };
}

function normalFraction(e: Sx): { ring: Ring; f: Fraction2 } {
  const input = prepare(e);
  const ring = new Ring();
  ring.collect(input);
  // The relations can name new generators (`sqrt(x + 1)` needs `x`).
  ring.close();
  let f = ring.fraction(input);
  const up = ring.reduce(f.n);
  const down = ring.reduce(f.d);
  if (mpolyIsZero(down.n)) throw new RangeError('division by zero');
  f = { n: mpolyMul(up.n, down.d), d: mpolyMul(down.n, up.d) };
  if (mpolyIsZero(f.n)) return { ring, f: { n: mpolyZero(ring.vars), d: ring.one() } };
  let g = mpolyGcd(f.n, f.d);
  f = { n: divideExactly(f.n, g), d: divideExactly(f.d, g) };
  f = ring.rationalize(f);
  const n = clearDenominators(f.n);
  const d = clearDenominators(f.d);
  const num = mpolyScale(n.poly, makeRat(d.lcmDen));
  const den = mpolyScale(d.poly, makeRat(n.lcmDen));
  g = mpolyGcd(num, den);
  let scale: ExactRat = RAT_ONE;
  if (den.terms.length > 0 && den.terms[0].coeff.n < 0n) scale = makeRat(-1n);
  return {
    ring,
    f: {
      n: mpolyScale(divideExactly(num, g), scale),
      d: mpolyScale(divideExactly(den, g), scale),
    },
  };
}

/**
 * The rational normal form of `e`: one quotient in lowest terms. An expression that the form
 * cannot hold (too many terms) comes back unchanged.
 */
export function sxCancel(e: Sx): Sx {
  if (e.kind === 'num' || e.kind === 'sym') return e;
  try {
    const { num, den } = sxNumerDenom(e);
    if (den.kind === 'num') return sxMul(num, sxPow(den, sxNum(-1)));
    return sxMul(num, sxPow(den, sxNum(-1)));
  } catch (error) {
    if (error instanceof RangeError) return e;
    throw error;
  }
}

/** {@link sxCancel} with the denominator (and a univariate numerator) split into factors. */
export function sxFactorForm(e: Sx): Sx {
  try {
    const { num, den } = sxNumerDenom(e);
    return sxMul(num, sxPow(sxFactor(den), sxNum(-1)));
  } catch (error) {
    if (error instanceof RangeError) return e;
    throw error;
  }
}

/** The number of nodes of `e`, a measure of how short its text is. */
export function sxSize(e: Sx): number {
  switch (e.kind) {
    case 'num':
      return e.value.den === 1n ? 1 : 2;
    case 'sym':
      return 1;
    case 'add':
      return e.terms.reduce((s, t) => s + sxSize(t), e.terms.length - 1);
    case 'mul':
      return e.factors.reduce((s, t) => s + sxSize(t), e.factors.length - 1);
    case 'pow':
      return sxSize(e.base) + sxSize(e.exp) + 1;
    case 'call':
      return e.args.reduce((s, t) => s + sxSize(t), 1);
  }
}

/** The shortest of `e`, its expanded form, its rational form and its factored form. */
export function sxSimplify(e: Sx): Sx {
  const forms: Sx[] = [e];
  try {
    forms.push(sxExpand(e));
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
  }
  const cancelled = sxCancel(e);
  // A constant always takes the form with a rational denominator.
  if (sxFreeSymbols(cancelled).size === 0) return cancelled;
  forms.push(cancelled, sxFactorForm(cancelled));
  let best = forms[0];
  for (const f of forms) if (sxSize(f) < sxSize(best)) best = f;
  return best;
}

/**
 * The coefficients of `e` as a polynomial in the symbol `name`, lowest degree first, or null
 * when it is not a polynomial in it. The coefficients can hold other symbols and calls.
 */
export function sxCoefficients(e: Sx, name: string, maxDegree = 400): Sx[] | null {
  let expanded: Sx;
  try {
    expanded = sxExpand(e);
  } catch (error) {
    if (error instanceof RangeError) return null;
    throw error;
  }
  const out: Sx[][] = [];
  for (const t of expanded.kind === 'add' ? expanded.terms : [expanded]) {
    let degree = 0;
    const rest: Sx[] = [];
    for (const f of t.kind === 'mul' ? t.factors : [t]) {
      if (!sxHas(f, name)) {
        rest.push(f);
        continue;
      }
      const base = f.kind === 'pow' ? f.base : f;
      const k = f.kind === 'pow' ? sxInteger(f.exp) : 1;
      if (base.kind !== 'sym' || k === null || k < 0) return null;
      degree += k;
    }
    if (degree > maxDegree) return null;
    (out[degree] ??= []).push(sxMul(...rest));
  }
  const coeffs = Array.from(out, (list) => (list === undefined ? SX_ZERO : sxAdd(...list)));
  while (coeffs.length > 1 && sxIsZeroNum(coeffs[coeffs.length - 1])) coeffs.pop();
  return coeffs;
}

/** The coefficients as rational numbers, or null when one of them is not rational. */
export function sxRationalCoefficients(e: Sx, name: string): BigRat[] | null {
  const c = sxCoefficients(e, name);
  if (c === null) return null;
  const out: BigRat[] = [];
  for (const x of c) {
    const r = sxRational(x);
    if (r === null) return null;
    out.push(r);
  }
  return out;
}

/** Scale rational coefficients to coprime integers: `[integers, scale]` with `c = scale*integers`. */
export function toPrimitiveIntegers(c: readonly BigRat[]): { ints: bigint[]; scale: BigRat } {
  let den = 1n;
  for (const r of c) den = lcmBig(den, r.den);
  const ints = c.map((r) => (r.num * den) / r.den);
  let g = 0n;
  for (const n of ints) {
    let a = g;
    let b = n < 0n ? -n : n;
    while (b !== 0n) [a, b] = [b, a % b];
    g = a;
  }
  if (g === 0n) return { ints, scale: { num: 1n, den: 1n } };
  if (ints[ints.length - 1] < 0n) g = -g;
  return { ints: ints.map((n) => n / g), scale: bigRat(g, den) };
}

/** The irreducible factors over the rationals of a polynomial with integer coefficients. */
export function factorIntegers(ints: readonly bigint[]): Array<{ poly: bigint[]; mult: number }> {
  const f = factorUnivariateZ([...ints]);
  return f.factors.map(({ poly, mult }) => ({ poly: [...poly], mult }));
}

/** The polynomial with coefficients `c` (lowest degree first) in the symbol `x`. */
export function sxPolynomial(c: ReadonlyArray<Sx | bigint>, x: Sx): Sx {
  return sxAdd(...c.map((v, k) => sxMul(typeof v === 'bigint' ? sxNum(v) : v, sxPow(x, sxNum(k)))));
}

/** Split a polynomial in one symbol with rational coefficients into its factors. */
export function sxFactor(e: Sx): Sx {
  const names = [...sxFreeSymbols(e)];
  if (names.length !== 1 || e.kind !== 'add') return e;
  const c = sxRationalCoefficients(e, names[0]);
  if (c === null || c.length > 60) return e;
  const { ints, scale } = toPrimitiveIntegers(c);
  const x = findSymbol(e, names[0]);
  if (x === null) return e;
  const parts = factorIntegers(ints);
  return sxMul(
    sxRat(scale),
    ...parts.map(({ poly, mult }) => sxPow(sxPolynomial(poly, x), sxNum(mult)))
  );
}

/** The symbol node `name` inside `e` (it carries the positivity mark). */
export function findSymbol(e: Sx, name: string): Sx | null {
  switch (e.kind) {
    case 'num':
      return null;
    case 'sym':
      return e.name === name ? e : null;
    default: {
      const children =
        e.kind === 'add'
          ? e.terms
          : e.kind === 'mul'
            ? e.factors
            : e.kind === 'pow'
              ? [e.base, e.exp]
              : e.args;
      for (const c of children) {
        const hit = findSymbol(c, name);
        if (hit !== null) return hit;
      }
      return null;
    }
  }
}
