/**
 * Quotients of polynomials over the atoms of a node: common denominators, cancellation and the
 * exact zero test (#1622).
 *
 * The atoms are the symbols, the function calls and the roots in a node. A root or `i` carries its
 * relation (`i^2 = -1`, `sqrt(2)^2 = 2`, `sin(u)^2 = 1 - cos(u)^2`), and the numerators are reduced
 * by it, so an expression that is zero by these relations has the numerator zero.
 *
 * @packageDocumentation
 */

import {
  type MPoly,
  RAT_ONE,
  makeMPoly,
  makeRat,
  mpolyAdd,
  mpolyConst,
  mpolyExactDiv,
  mpolyGcd,
  mpolyIsConst,
  mpolyIsZero,
  mpolyMul,
  mpolyPow,
  mpolyRatDiv,
  mpolyScale,
  mpolyVar,
  ratNeg,
} from '../symbolic-polynomial/exact-mpoly.js';
import {
  type Kx,
  SX_I as I,
  SX_MINUS_ONE as MINUS_ONE,
  SX_ONE as ONE,
  SX_ZERO as ZERO,
  containsSym,
  fromRat,
  intValue,
  isZeroNode,
  splitCoeff,
  sumContent,
  kxAdd as add,
  kxExp as exp,
  kxFn as fn,
  kxMul as mul,
  kxNum as num,
  kxPow as pow,
  kxPowi as powi,
  kxSub as sub,
} from './nodes.js';
import { mapChildren, kxExpand } from './ops.js';
import { toText } from './text.js';

/** Above this number of term products the engine keeps a quotient without its greatest divisor. */
const GCD_TERM_LIMIT = 4000;
/** The largest integer power that a quotient expands. */
const POWER_LIMIT = 60;

interface Atom {
  readonly node: Kx;
  /** `atom^order = value` when the atom is algebraic over the others. */
  order: number;
  value?: Kx;
}

/** Terms `c*m` of an exponent, with `m` free of a rational factor. */
function exponentTerms(e: Kx): Array<{ n: bigint; d: bigint; m: Kx }> {
  const x = kxExpand(e);
  return (x.kind === 'add' ? x.args : [x]).map((t) => {
    const { q, rest } = splitCoeff(t);
    return { n: q.n, d: q.d, m: rest };
  });
}

const gcd = (a: bigint, b: bigint): bigint => (b === 0n ? a : gcd(b, a % b));

class QuotientRing {
  private readonly atoms = new Map<string, Atom>();
  private readonly roots = new Map<string, { base: Kx | null; m: Kx; q: bigint }>();
  private vars: string[] = [];
  private relations: Array<{ index: number; order: number; value: MPoly }> = [];

  constructor(nodes: readonly Kx[]) {
    nodes.forEach((x) => this.scan(x));
    for (const { base, m, q } of this.roots.values()) {
      const node = this.rootNode(base, m, q);
      const algebraic = m.key === '1' && base !== null && q > 1n;
      this.atoms.set(node.key, {
        node,
        order: algebraic ? Number(q) : 0,
        value: algebraic ? base : undefined,
      });
    }
    const trig: string[] = [];
    for (const [key, atom] of this.atoms) {
      const f = atom.node;
      if (f.kind === 'fn' && (f.name === 'sin' || f.name === 'cosh')) trig.push(key);
    }
    for (const key of trig) {
      const f = this.atoms.get(key)!.node;
      if (f.kind !== 'fn') continue;
      const other = fn(f.name === 'sin' ? 'cos' : 'sinh', f.args[0]);
      this.atoms.set(other.key, this.atoms.get(other.key) ?? { node: other, order: 0 });
      const square = powi(other, 2);
      this.atoms.set(key, {
        node: f,
        order: 2,
        value: f.name === 'sin' ? sub(ONE, square) : add(ONE, square),
      });
    }
    if (nodes.some((x) => containsSym(x, 'i'))) {
      this.atoms.set('i', { node: I, order: 2, value: MINUS_ONE });
    }
    for (const atom of [...this.atoms.values()]) if (atom.value) this.scan(atom.value);
    this.vars = [...this.atoms.keys()].sort();
    for (const [key, atom] of this.atoms) {
      if (atom.order === 0 || atom.value === undefined) continue;
      const value = this.convert(atom.value);
      if (!mpolyIsConst(value.d)) continue;
      const inverse = mpolyRatDiv(RAT_ONE, value.d.terms[0].coeff);
      this.relations.push({
        index: this.vars.indexOf(key),
        order: atom.order,
        value: mpolyScale(value.n, inverse),
      });
    }
  }

  private rootNode(base: Kx | null, m: Kx, q: bigint): Kx {
    const e = mul(num(1n, q), m);
    return base === null ? exp(e) : pow(base, e);
  }

  private scan(x: Kx): void {
    if (x.kind === 'num') return;
    if (x.kind === 'sym') this.atoms.set(x.key, { node: x, order: 0 });
    else if (x.kind === 'pow' && intValue(x.exp) !== null) this.scan(x.base);
    else if (x.kind === 'pow') this.scanRoot(x.base, x.exp);
    else if (x.kind === 'fn' && x.name === 'exp') this.scanRoot(null, x.args[0]);
    else if (x.kind === 'fn') this.atoms.set(x.key, { node: x, order: 0 });
    else x.args.forEach((a) => this.scan(a));
  }

  private scanRoot(base: Kx | null, e: Kx): void {
    for (const { d, m } of exponentTerms(e)) {
      const key = `${base?.key ?? 'E'}|${m.key}`;
      const known = this.roots.get(key);
      if (known) known.q = (known.q / gcd(known.q, d)) * d;
      else this.roots.set(key, { base, m, q: d });
    }
    if (base !== null) this.scan(base);
  }

  private atomPoly(key: string): MPoly {
    return mpolyVar(this.vars, this.vars.indexOf(key));
  }

  one(): MPoly {
    return mpolyConst(this.vars, RAT_ONE);
  }

  /** Reduce the powers of the algebraic atoms. */
  reduce(p: MPoly): MPoly {
    let out = p;
    for (let pass = 0; pass < 12; pass++) {
      let changed = false;
      for (const { index, order, value } of this.relations) {
        if (!out.terms.some((t) => t.powers[index] >= order)) continue;
        changed = true;
        const low = out.terms.filter((t) => t.powers[index] < order);
        const buckets = new Map<number, Array<MPoly['terms'][number]>>();
        for (const t of out.terms) {
          if (t.powers[index] < order) continue;
          const k = Math.floor(t.powers[index] / order);
          const powers = [...t.powers];
          powers[index] -= k * order;
          buckets.set(k, [...(buckets.get(k) ?? []), { powers, coeff: t.coeff }]);
        }
        out = makeMPoly(this.vars, low);
        for (const [k, terms] of buckets) {
          out = mpolyAdd(out, mpolyMul(makeMPoly(this.vars, terms), mpolyPow(value, k)));
        }
      }
      if (!changed) return out;
    }
    return out;
  }

  /** The node as a quotient of two polynomials in the atoms. */
  convert(x: Kx): { n: MPoly; d: MPoly } {
    const one = this.one();
    switch (x.kind) {
      case 'num':
        return { n: mpolyConst(this.vars, x.q), d: one };
      case 'sym':
        return { n: this.atomPoly(x.key), d: one };
      case 'add': {
        let n: MPoly | null = null;
        let d = one;
        for (const a of x.args) {
          const p = this.convert(a);
          if (n === null) ({ n, d } = p);
          else {
            const g = this.commonDivisor(d, p.d);
            const left = mpolyExactDiv(p.d, g) ?? p.d;
            const right = mpolyExactDiv(d, g) ?? d;
            n = this.reduce(mpolyAdd(mpolyMul(n, left), mpolyMul(p.n, right)));
            d = this.reduce(mpolyMul(d, left));
          }
        }
        return { n: n ?? mpolyConst(this.vars, makeRat(0n)), d };
      }
      case 'mul': {
        let n = one;
        let d = one;
        for (const a of x.args) {
          const p = this.convert(a);
          n = this.reduce(mpolyMul(n, p.n));
          d = this.reduce(mpolyMul(d, p.d));
        }
        return { n, d };
      }
      case 'pow': {
        const k = intValue(x.exp);
        if (k === null) return this.convertRoot(x.base, x.exp);
        if (Math.abs(k) > POWER_LIMIT) throw new RangeError('power too large for a quotient');
        const p = this.convert(x.base);
        const size = Math.abs(k);
        const n = this.reduce(mpolyPow(p.n, size));
        const d = this.reduce(mpolyPow(p.d, size));
        if (k >= 0) return { n, d };
        if (mpolyIsZero(n)) throw new RangeError('Division by zero');
        return { n: d, d: n };
      }
      case 'fn':
        if (x.name === 'exp') return this.convertRoot(null, x.args[0]);
        return { n: this.atomPoly(x.key), d: one };
    }
  }

  private convertRoot(base: Kx | null, e: Kx): { n: MPoly; d: MPoly } {
    let n = this.one();
    let d = this.one();
    for (const t of exponentTerms(e)) {
      const root = this.roots.get(`${base?.key ?? 'E'}|${t.m.key}`);
      if (root === undefined) throw new RangeError('unknown root');
      const node = this.rootNode(base, t.m, root.q);
      const index = this.vars.indexOf(node.key);
      if (index < 0) throw new RangeError('unknown root');
      const k = Number((t.n * root.q) / t.d);
      if (Math.abs(k) > POWER_LIMIT) throw new RangeError('power too large for a quotient');
      const factor = mpolyPow(mpolyVar(this.vars, index), Math.abs(k));
      if (k >= 0) n = this.reduce(mpolyMul(n, factor));
      else d = this.reduce(mpolyMul(d, factor));
    }
    return { n, d };
  }

  commonDivisor(a: MPoly, b: MPoly): MPoly {
    if (mpolyIsConst(a) || mpolyIsConst(b)) return this.one();
    if (a.terms.length * b.terms.length > GCD_TERM_LIMIT) return this.one();
    try {
      return mpolyGcd(a, b);
    } catch {
      return this.one();
    }
  }

  /** Clear `i` and the square roots of numbers from a denominator. */
  rationalize(n: MPoly, d: MPoly): { n: MPoly; d: MPoly } {
    for (const { index, order, value } of this.relations) {
      if (order !== 2 || !mpolyIsConst(value)) continue;
      if (!d.terms.some((t) => t.powers[index] === 1)) continue;
      const conjugate = makeMPoly(
        this.vars,
        d.terms.map((t) => ({
          powers: t.powers,
          coeff: t.powers[index] === 1 ? ratNeg(t.coeff) : t.coeff,
        }))
      );
      n = this.reduce(mpolyMul(n, conjugate));
      d = this.reduce(mpolyMul(d, conjugate));
    }
    return { n, d };
  }

  /** The node of a polynomial in the atoms, with its content and common monomial in front. */
  toNode(p: MPoly): Kx {
    if (mpolyIsZero(p)) return ZERO;
    const common = this.vars.map((_, i) => Math.min(...p.terms.map((t) => t.powers[i])));
    const inner = add(
      ...p.terms.map((t) =>
        mul(
          fromRat(t.coeff),
          ...this.vars.map((key, i) => powi(this.atoms.get(key)!.node, t.powers[i] - common[i]))
        )
      )
    );
    const outer = this.vars.map((key, i) => powi(this.atoms.get(key)!.node, common[i]));
    if (inner.kind !== 'add') return mul(...outer, inner);
    const { q, rest } = sumContent(inner);
    return mul(fromRat(q), ...outer, rest);
  }
}

/** Every sum that is the base of a negative power in `x`: the known factors of its denominator. */
function denominatorFactors(x: Kx, into: Map<string, Kx> = new Map()): Map<string, Kx> {
  if (x.kind === 'pow') {
    if (x.base.kind === 'add' && splitCoeff(x.exp).q.n < 0n) into.set(x.base.key, x.base);
    denominatorFactors(x.base, into);
  } else if (x.kind === 'add' || x.kind === 'mul') {
    x.args.forEach((a) => denominatorFactors(a, into));
  }
  return into;
}

/** Simplify the arguments of the function calls and the exponents in `x`. */
function simplifyInside(x: Kx): Kx {
  if (x.kind === 'fn') return fn(x.name, ...x.args.map((a) => kxSimplify(a)));
  if (x.kind === 'pow' && intValue(x.exp) === null) {
    return pow(simplifyInside(x.base), kxSimplify(x.exp));
  }
  return mapChildren(x, simplifyInside);
}

/** Numerator and denominator of `x` over a common denominator, in lowest terms. */
export function quotientParts(x: Kx): { n: Kx; d: Kx } {
  const y = simplifyInside(x);
  const ring = new QuotientRing([y]);
  let { n, d } = ring.convert(y);
  n = ring.reduce(n);
  if (mpolyIsZero(n)) return { n: ZERO, d: ONE };
  ({ n, d } = ring.rationalize(n, d));
  if (mpolyIsZero(n)) return { n: ZERO, d: ONE };
  const cancel = (g: MPoly): void => {
    const p = mpolyExactDiv(n, g);
    const q = mpolyExactDiv(d, g);
    if (p !== null && q !== null) [n, d] = [p, q];
  };
  cancel(ring.commonDivisor(n, d));
  const factors: Kx[] = [];
  for (const f of denominatorFactors(y).values()) {
    const poly = ring.convert(f);
    if (!mpolyIsConst(poly.d) || mpolyIsConst(poly.n)) continue;
    for (;;) {
      const q = mpolyExactDiv(d, poly.n);
      if (q === null) break;
      d = q;
      const p = mpolyExactDiv(n, poly.n);
      if (p !== null) n = p;
      else factors.push(ring.toNode(poly.n));
    }
  }
  return { n: ring.toNode(n), d: mul(...factors, ring.toNode(d)) };
}

/** True when `x` is zero as a rational expression in its atoms. */
export function isZeroKx(x: Kx): boolean {
  if (x.kind === 'num' || x.kind === 'sym') return isZeroNode(x);
  try {
    const y = kxExpand(x);
    return isZeroNode(y) || isZeroNode(quotientParts(y).n);
  } catch {
    return false;
  }
}

/** The simplest of `x`, its expansion and its single quotient, by the length of the text. */
export function kxSimplify(x: Kx): Kx {
  if (x.kind === 'num' || x.kind === 'sym') return x;
  const candidates: Kx[] = [];
  try {
    const { n, d } = quotientParts(x);
    if (isZeroNode(n)) return ZERO;
    candidates.push(mul(n, powi(d, -1)));
  } catch {
    // Too large for a quotient: keep the given form.
  }
  candidates.push(x);
  if (x.kind !== 'fn') {
    try {
      candidates.push(kxExpand(x));
    } catch {
      // Too large to expand.
    }
  }
  let best = candidates[0];
  let size = weight(best);
  for (const c of candidates.slice(1)) {
    const w = weight(c);
    if (w < size) [best, size] = [c, w];
  }
  return best;
}

/** The length of the text, with a charge for `i`: a real form wins over a complex one. */
function weight(x: Kx): number {
  return toText(x).length + (containsSym(x, 'i') ? 1000 : 0);
}
