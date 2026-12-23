/**
 * Elimination of quantifiers over the complex numbers: equations and inequations of polynomials.
 *
 * For one clause `p1 = 0, ..., pk = 0, q != 0` the variable is eliminated with pseudo-remainders and
 * case distinctions on leading coefficients. When one equation of degree `d` is left, it has a root
 * with `q != 0` exactly when it does not divide `q^d`.
 *
 * @packageDocumentation
 */

import type { BoolNode } from '../symbolic-logic/boolean-formula.js';
import {
  formatMPoly,
  type MPoly,
  mpolyAdd,
  mpolyConst,
  mpolyIsConst,
  mpolyIsZero,
  mpolyMul,
  mpolySub,
  mpolyZero,
  RAT_ONE,
} from '../symbolic-polynomial/exact-mpoly.js';
import {
  coefficientsAt,
  PolynomialBasis,
  readSignFormula,
  signHolds,
  type SignFormula,
} from './polynomial-formula.js';
import type { Quantified } from './quantifier-prefix.js';

/** `p = 0` (or `p != 0`) for an irreducible polynomial. */
interface Literal {
  readonly key: string;
  readonly poly: MPoly;
  readonly zero: boolean;
}

/** A list of clauses; each clause is a conjunction. */
type Clauses = ReadonlyArray<ReadonlyMap<string, Literal>>;

const MAX_CLAUSES = 2000;

/** Join a literal, null when the clause becomes contradictory. */
function withLiteral(
  clause: ReadonlyMap<string, Literal>,
  literal: Literal
): ReadonlyMap<string, Literal> | null {
  const old = clause.get(literal.key);
  if (old !== undefined) return old.zero === literal.zero ? clause : null;
  return new Map([...clause, [literal.key, literal]]);
}

function conjunction(a: Clauses, b: Clauses): Clauses {
  const out: Array<ReadonlyMap<string, Literal>> = [];
  for (const p of a) {
    for (const q of b) {
      let own: ReadonlyMap<string, Literal> | null = p;
      for (const l of q.values()) if (own !== null) own = withLiteral(own, l);
      if (own !== null) out.push(own);
      if (out.length > MAX_CLAUSES) throw new RangeError('Resolve: the formula has too many cases');
    }
  }
  return simplify(out);
}

const contains = (
  big: ReadonlyMap<string, Literal>,
  small: ReadonlyMap<string, Literal>
): boolean => [...small.values()].every((l) => big.get(l.key)?.zero === l.zero);

/** Drop clauses that others contain, and literals that another clause makes unnecessary. */
function simplify(clauses: Clauses): Clauses {
  let list = [...clauses];
  for (let changed = true; changed;) {
    changed = false;
    list = list.filter(
      (c, i) => !list.some((d, j) => i !== j && contains(c, d) && (d.size < c.size || j < i))
    );
    // `A or (not L and B)` with `A` = `L and A'`, `A'` in `B`: the literal `not L` is not necessary.
    outer: for (const [i, c] of list.entries()) {
      for (const l of c.values()) {
        const rest = new Map([...c].filter(([k]) => k !== l.key));
        const covered = list.some((d, j) => {
          const own = d.get(l.key);
          if (i === j || own === undefined || own.zero === l.zero) return false;
          return contains(rest, new Map([...d].filter(([k]) => k !== l.key)));
        });
        if (covered) {
          list[i] = rest;
          changed = true;
          break outer;
        }
      }
    }
  }
  return list;
}

class ComplexEliminator {
  private readonly basis: PolynomialBasis;

  constructor(basis: PolynomialBasis) {
    this.basis = basis;
  }

  /** `p = 0` or `p != 0` as clauses over irreducible factors. */
  literal(p: MPoly, zero: boolean): Clauses {
    if (mpolyIsConst(p)) return mpolyIsZero(p) === zero ? [new Map()] : [];
    const parts = this.basis.add(p).factors.map(({ id }): Literal => {
      const { text, poly } = this.basis.polynomials[id];
      return { key: text, poly, zero };
    });
    return zero ? parts.map((l) => new Map([[l.key, l]])) : [new Map(parts.map((l) => [l.key, l]))];
  }

  /** The clauses of a formula or of its negation; null when it has an order relation. */
  clauses(f: SignFormula, not: boolean): Clauses | null {
    switch (f.kind) {
      case 'const':
        return f.value === not ? [] : [new Map()];
      case 'sign': {
        if (f.op !== '==' && f.op !== '!=') return null;
        const zero = (f.op === '==') !== not;
        if (f.constant === 0) return zero ? [new Map()] : [];
        if (f.parts.length === 0) return signHolds('==', f.constant) === zero ? [new Map()] : [];
        const parts = f.parts.map(({ id }): Literal => {
          const { text, poly } = this.basis.polynomials[id];
          return { key: text, poly, zero };
        });
        return zero
          ? parts.map((l) => new Map([[l.key, l]]))
          : [new Map(parts.map((l) => [l.key, l]))];
      }
      case 'not':
        return this.clauses(f.child, !not);
      default: {
        const pair = (kind: 'and' | 'or', a: Clauses | null, b: Clauses | null): Clauses | null => {
          if (a === null || b === null) return null;
          return kind === 'and' ? conjunction(a, b) : simplify([...a, ...b]);
        };
        const { kind, left, right } = f;
        if (kind === 'implies')
          return pair(not ? 'and' : 'or', this.clauses(left, !not), this.clauses(right, not));
        if (kind === 'and' || kind === 'or') {
          return pair(
            (kind === 'and') !== not ? 'and' : 'or',
            this.clauses(left, not),
            this.clauses(right, not)
          );
        }
        const same = (kind === 'iff') !== not;
        return pair(
          'or',
          pair('and', this.clauses(left, false), this.clauses(right, !same)),
          pair('and', this.clauses(left, true), this.clauses(right, same))
        );
      }
    }
  }

  /** The clauses that do not hold where the given ones hold. */
  negate(clauses: Clauses): Clauses {
    return clauses.reduce<Clauses>(
      (sum, c) =>
        conjunction(
          sum,
          [...c.values()].map((l) => new Map([[l.key, { ...l, zero: !l.zero }]]))
        ),
      [new Map()]
    );
  }

  /** Eliminate `exists x` from each clause. */
  exists(clauses: Clauses, level: number): Clauses {
    const out = clauses.flatMap((clause) => {
      const inside = [...clause.values()].filter((l) =>
        l.poly.terms.some((t) => t.powers[level] > 0)
      );
      if (inside.length === 0) return [clause];
      const rest = new Map([...clause].filter(([, l]) => !inside.includes(l)));
      const zero = inside.filter((l) => l.zero).map((l) => coefficientsAt(l.poly, level));
      const vars = this.basis.vars;
      const q = inside
        .filter((l) => !l.zero)
        .reduce((v, l) => mpolyMul(v, l.poly), mpolyConst(vars, RAT_ONE));
      return conjunction([rest], this.solve(zero, coefficientsAt(q, level), 0));
    });
    return simplify(out);
  }

  /** The condition for a common zero of the polynomials with `q != 0`. */
  private solve(
    input: ReadonlyArray<readonly MPoly[]>,
    q: readonly MPoly[],
    depth: number
  ): Clauses {
    if (depth > 200) throw new RangeError('Resolve: the elimination has too many cases');
    const trimmed = input
      .map((p) => trim(p))
      .filter((p) => p.length > 0)
      .sort((a, b) => a.length - b.length);
    if (trimmed.length === 0) {
      // Any value where q is not zero.
      return simplify(q.flatMap((c) => this.literal(c, false)));
    }
    const [p, ...others] = trimmed;
    const constant = trimmed.find((v) => v.length === 1);
    if (constant !== undefined) {
      const next = this.solve(
        trimmed.filter((v) => v !== constant),
        q,
        depth + 1
      );
      return conjunction(this.literal(constant[0], true), next);
    }
    const lead = p[p.length - 1];
    const small = mpolyIsConst(lead)
      ? []
      : conjunction(
          this.literal(lead, true),
          this.solve([p.slice(0, -1), ...others], q, depth + 1)
        );
    let regular: Clauses;
    if (others.length > 0) {
      const reduced = others.map((v) => pseudoRemainder(v, p));
      regular = this.solve([p, ...reduced], q, depth + 1);
    } else {
      let power: readonly MPoly[] = [mpolyConst(this.basis.vars, RAT_ONE)];
      for (let k = 1; k < p.length; k++) power = pseudoRemainder(multiply(power, q), p);
      regular = simplify(power.flatMap((c) => this.literal(c, false)));
    }
    return simplify([...small, ...conjunction(this.literal(lead, false), regular)]);
  }
}

function trim(p: readonly MPoly[]): readonly MPoly[] {
  let n = p.length;
  while (n > 0 && mpolyIsZero(p[n - 1])) n--;
  return p.slice(0, n);
}

function multiply(a: readonly MPoly[], b: readonly MPoly[]): MPoly[] {
  if (a.length === 0 || b.length === 0) return [];
  const { vars } = a[0];
  const out = Array.from({ length: a.length + b.length - 1 }, () => mpolyZero(vars));
  a.forEach((x, i) => b.forEach((y, j) => (out[i + j] = mpolyAdd(out[i + j], mpolyMul(x, y)))));
  return out;
}

/** `lead^k * a mod p` for the least `k` that the division needs. */
function pseudoRemainder(a: readonly MPoly[], p: readonly MPoly[]): readonly MPoly[] {
  const lead = p[p.length - 1];
  let rest = trim(a);
  while (rest.length >= p.length) {
    const top = rest[rest.length - 1];
    const shift = rest.length - p.length;
    const next = rest.map((c, i) => {
      const own = i >= shift ? mpolyMul(top, p[i - shift]) : null;
      return own === null ? mpolyMul(lead, c) : mpolySub(mpolyMul(lead, c), own);
    });
    rest = trim(next.slice(0, -1));
  }
  return rest;
}

/**
 * Eliminate quantifiers over the complex numbers from a formula of polynomial equations and
 * inequations. Null when the formula is of another kind.
 */
export function eliminateComplex(
  matrix: BoolNode,
  free: readonly string[],
  prefix: readonly Quantified[]
): string | null {
  const vars = [...free, ...prefix.map((q) => q.name)];
  const basis = new PolynomialBasis(vars);
  const formula = readSignFormula(matrix, basis);
  if (formula === null) return null;
  const own = new ComplexEliminator(basis);
  let clauses = own.clauses(formula, false);
  if (clauses === null) return null;
  for (let k = prefix.length - 1; k >= 0; k--) {
    const level = free.length + k;
    clauses =
      prefix[k].kind === 'exists'
        ? own.exists(clauses, level)
        : own.negate(own.exists(own.negate(clauses), level));
  }
  if (clauses.length === 0) return 'false';
  if (clauses.some((c) => c.size === 0)) return 'true';
  return clauses
    .map((c) => [...c.values()].map((l) => `${formatMPoly(l.poly)} ${l.zero ? '==' : '!='} 0`))
    .sort((a, b) => a.length - b.length)
    .map((c) => c.join(' && '))
    .join(' || ');
}
