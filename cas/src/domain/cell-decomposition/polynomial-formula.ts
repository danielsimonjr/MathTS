/**
 * Boolean formulas over signs of polynomials: the input of the exact cylindrical decomposition.
 *
 * @packageDocumentation
 */

import { sxNumerDenom } from '../exact-expression/sx-rational.js';
import { parseSx, printSx } from '../exact-expression/sx-text.js';
import type { BoolNode, RelOp } from '../symbolic-logic/boolean-formula.js';
import {
  clearDenominators,
  formatMPoly,
  gcdBig,
  makeMPoly,
  type MPoly,
  mpolyExactDiv,
  mpolyGcd,
  mpolyIsConst,
  mpolyMul,
  mpolySub,
  parseExactMPoly,
} from '../symbolic-polynomial/exact-mpoly.js';
import { FactorList } from '../symbolic-polynomial/poly-factor-ext.js';

/** The sign of a real number. */
export type Sign = -1 | 0 | 1;

/** One irreducible polynomial of the decomposition. */
export interface BasisPolynomial {
  readonly id: number;
  readonly poly: MPoly;
  /** The position of the last variable that occurs, from 0. */
  readonly level: number;
  /** The coefficients in the powers of that variable, lowest first. */
  readonly coefficients: readonly MPoly[];
  readonly text: string;
}

/** A condition on the sign of a product of basis polynomials. */
interface SignAtom {
  readonly kind: 'sign';
  readonly op: RelOp;
  /** Sign of the constant factor. */
  readonly constant: Sign;
  readonly parts: ReadonlyArray<{ readonly id: number; readonly odd: boolean }>;
}

/** A formula over sign conditions. */
export type SignFormula =
  | { readonly kind: 'const'; readonly value: boolean }
  | SignAtom
  | { readonly kind: 'not'; readonly child: SignFormula }
  | {
      readonly kind: 'and' | 'or' | 'xor' | 'implies' | 'iff';
      readonly left: SignFormula;
      readonly right: SignFormula;
    };

/** The coefficients of a polynomial in the powers of one variable, lowest first. */
export function coefficientsAt(p: MPoly, level: number): MPoly[] {
  const degree = p.terms.reduce((d, t) => Math.max(d, t.powers[level]), 0);
  return Array.from({ length: degree + 1 }, (_, k) =>
    makeMPoly(
      p.vars,
      p.terms
        .filter((t) => t.powers[level] === k)
        .map((t) => ({ powers: t.powers.map((v, i) => (i === level ? 0 : v)), coeff: t.coeff }))
    )
  );
}

/** A primitive integer polynomial with a positive first coefficient, and the sign that was removed. */
function normalize(p: MPoly): { poly: MPoly; sign: Sign } {
  const { poly } = clearDenominators(p);
  let g = 0n;
  for (const t of poly.terms) g = gcdBig(g, t.coeff.n);
  const negative = poly.terms[0].coeff.n < 0n;
  const scale = negative ? -g : g;
  return {
    poly: makeMPoly(
      poly.vars,
      poly.terms.map((t) => ({ powers: t.powers, coeff: { n: t.coeff.n / scale, d: 1n } }))
    ),
    sign: negative ? -1 : 1,
  };
}

/** The largest degree of the univariate image that the factorization of a polynomial may need. */
const MAX_FACTOR_DEGREE = 64;

const partial = (p: MPoly, level: number): MPoly =>
  makeMPoly(
    p.vars,
    p.terms
      .filter((t) => t.powers[level] > 0)
      .map((t) => ({
        powers: t.powers.map((v, i) => (i === level ? v - 1 : v)),
        coeff: { n: t.coeff.n * BigInt(t.powers[level]), d: t.coeff.d },
      }))
  );

const quotient = (a: MPoly, b: MPoly): MPoly => {
  const q = mpolyExactDiv(a, b);
  if (q === null) throw new RangeError('a polynomial division is not exact');
  return q;
};

/** The square-free factors of a polynomial with their multiplicities (Yun). */
function squareFreeFactors(p: MPoly): Array<{ poly: MPoly; mult: number }> {
  if (mpolyIsConst(p)) return [];
  let level = p.vars.length - 1;
  while (p.terms.every((t) => t.powers[level] === 0)) level--;
  const content = coefficientsAt(p, level)
    .filter((c) => c.terms.length > 0)
    .reduce(mpolyGcd);
  const main = quotient(p, content);
  const out = squareFreeFactors(content);
  const slope = partial(main, level);
  const common = mpolyGcd(main, slope);
  let b = quotient(main, common);
  let c = quotient(slope, common);
  for (let mult = 1; !mpolyIsConst(b); mult++) {
    const d = mpolySub(c, partial(b, level));
    const factor = d.terms.length === 0 ? b : mpolyGcd(b, d);
    if (!mpolyIsConst(factor)) out.push({ poly: factor, mult });
    b = quotient(b, factor);
    c = d.terms.length === 0 ? d : quotient(d, factor);
  }
  return out;
}

/** The factors of a primitive polynomial: irreducible, or square-free when the search is too large. */
function factorsOf(poly: MPoly, text: string): Array<{ poly: MPoly; mult: number }> {
  const image = poly.vars.reduce(
    (n, _, i) => n * (1 + poly.terms.reduce((d, t) => Math.max(d, t.powers[i]), 0)),
    1
  );
  if (image > MAX_FACTOR_DEGREE) return squareFreeFactors(poly);
  return FactorList(text).map(([factor, mult]) => ({
    poly: parseExactMPoly(String(factor), poly.vars),
    mult,
  }));
}

/** The set of irreducible polynomials that a decomposition knows. */
export class PolynomialBasis {
  readonly vars: readonly string[];
  readonly polynomials: BasisPolynomial[] = [];
  private readonly ids = new Map<string, number>();
  private readonly factored = new Map<string, ReadonlyArray<{ id: number; mult: number }>>();

  constructor(vars: readonly string[]) {
    this.vars = vars;
  }

  /** The irreducible factors of a polynomial, added to the set, and the sign of its constant. */
  add(p: MPoly): { sign: Sign; factors: ReadonlyArray<{ id: number; mult: number }> } {
    if (p.terms.length === 0) return { sign: 0, factors: [] };
    const { poly, sign } = normalize(p);
    if (mpolyIsConst(poly)) return { sign, factors: [] };
    const text = formatMPoly(poly);
    let factors = this.factored.get(text);
    if (factors === undefined) {
      const found: Array<{ id: number; mult: number }> = [];
      for (const { poly: factor, mult } of factorsOf(poly, text)) {
        if (mpolyIsConst(factor)) continue;
        // The first coefficient is positive in the polynomial and in each factor, so no sign is lost.
        found.push({ id: this.insert(normalize(factor).poly), mult });
      }
      factors = found;
      this.factored.set(text, factors);
    }
    return { sign, factors };
  }

  private insert(poly: MPoly): number {
    const text = formatMPoly(poly);
    const old = this.ids.get(text);
    if (old !== undefined) return old;
    const id = this.polynomials.length;
    if (id > 4000) throw new RangeError('the cylindrical decomposition has too many polynomials');
    let level = this.vars.length - 1;
    while (poly.terms.every((t) => t.powers[level] === 0)) level--;
    this.polynomials.push({ id, poly, level, coefficients: coefficientsAt(poly, level), text });
    this.ids.set(text, id);
    return id;
  }
}

const HOLDS: Readonly<Record<RelOp, (s: Sign) => boolean>> = {
  '==': (s) => s === 0,
  '!=': (s) => s !== 0,
  '<': (s) => s < 0,
  '<=': (s) => s <= 0,
  '>': (s) => s > 0,
  '>=': (s) => s >= 0,
};

/** Whether a sign satisfies a relation to zero. */
export const signHolds = (op: RelOp, s: Sign): boolean => HOLDS[op](s);

/** The two polynomials of `num/den`, or null when the text is not a rational function. */
function readSide(text: string, vars: readonly string[]): { num: MPoly; den: MPoly } | null {
  try {
    return { num: parseExactMPoly(text, vars), den: parseExactMPoly('1', vars) };
  } catch {
    // Not in polynomial form: try the exact expression.
  }
  try {
    const { num, den } = sxNumerDenom(parseSx(text));
    return {
      num: parseExactMPoly(printSx(num), vars),
      den: parseExactMPoly(printSx(den), vars),
    };
  } catch {
    return null;
  }
}

/** A formula over relations as a formula over signs, or null when a side is not rational. */
export function readSignFormula(node: BoolNode, basis: PolynomialBasis): SignFormula | null {
  switch (node.kind) {
    case 'const':
      return node;
    case 'atom':
      return null;
    case 'not': {
      const child = readSignFormula(node.child, basis);
      return child === null ? null : { kind: 'not', child };
    }
    case 'rel': {
      const side = readSide(`(${node.lhs}) - (${node.rhs})`, basis.vars);
      if (side === null || side.den.terms.length === 0) return null;
      const atom = (p: MPoly, op: RelOp): SignAtom => {
        const { sign, factors } = basis.add(p);
        const parts = factors.map(({ id, mult }) => ({ id, odd: mult % 2 === 1 }));
        return { kind: 'sign', op, constant: sign, parts };
      };
      if (mpolyIsConst(side.den)) {
        const positive = side.den.terms[0].coeff.n > 0n;
        return atom(
          positive ? side.num : mpolySub(parseExactMPoly('0', basis.vars), side.num),
          node.op
        );
      }
      // num/den has the sign of num*den, and the relation needs den != 0.
      return {
        kind: 'and',
        left: atom(side.den, '!='),
        right: atom(mpolyMul(side.num, side.den), node.op),
      };
    }
    default: {
      const left = readSignFormula(node.left, basis);
      const right = readSignFormula(node.right, basis);
      return left === null || right === null ? null : { kind: node.kind, left, right };
    }
  }
}

/** The truth of a formula when only some signs are known; null when they do not decide it. */
export function decideFormula(
  f: SignFormula,
  signs: ReadonlyArray<Sign | undefined>
): boolean | null {
  switch (f.kind) {
    case 'const':
      return f.value;
    case 'sign': {
      if (f.constant === 0 || f.parts.some(({ id }) => signs[id] === 0)) return signHolds(f.op, 0);
      let s: Sign = f.constant;
      let known = true;
      let oddKnown = true;
      for (const { id, odd } of f.parts) {
        const own = signs[id];
        if (own === undefined) {
          known = false;
          if (odd) oddKnown = false;
        } else if (odd) s = (s * own) as Sign;
      }
      if (known) return signHolds(f.op, s);
      // An unknown factor is zero or not; an even one does not change the sign.
      const values: Sign[] = oddKnown ? [0, s] : [-1, 0, 1];
      const truths = values.map((v) => signHolds(f.op, v));
      return truths.every((t) => t === truths[0]) ? truths[0] : null;
    }
    case 'not': {
      const v = decideFormula(f.child, signs);
      return v === null ? null : !v;
    }
    default: {
      const a = decideFormula(f.left, signs);
      const b = decideFormula(f.right, signs);
      if (f.kind === 'and')
        return a === false || b === false ? false : a === null || b === null ? null : true;
      if (f.kind === 'or')
        return a === true || b === true ? true : a === null || b === null ? null : false;
      if (f.kind === 'implies') {
        return a === false || b === true ? true : a === null || b === null ? null : false;
      }
      if (a === null || b === null) return null;
      return f.kind === 'iff' ? a === b : a !== b;
    }
  }
}
