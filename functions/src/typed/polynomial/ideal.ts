/**
 * Exact multivariate polynomial arithmetic + Buchberger's algorithm (B-5).
 *
 * Replaces the former groebnerBasis internals, which (a) extracted coefficients
 * by evaluating at unit points — unable to distinguish `x` from `x²` (both are 1
 * at x = 1) — and (b) never ran Buchberger at all (the "basis" was the parsed
 * inputs). Polynomials are parsed EXACTLY from the expression AST (`parse`), so
 * coefficients are never inferred numerically; division and S-polynomial
 * reduction use graded-free lex order (first variable most significant).
 *
 * Scope: small systems (the CAS surface's documented target). Iteration and
 * basis-size caps throw an honest error instead of returning wrong results.
 */

import { coefficientTexts, renderPolynomial } from './render.js';
import {
  MAX_POLYNOMIAL_DEGREE,
  MAX_POLYNOMIAL_TERMS,
  PolynomialDegreeError,
  PolynomialSizeError,
} from './size-limits.js';

/** One monomial: coefficient × Π varsᵢ^powersᵢ (dense exponent vector). */
export interface Term {
  coeff: number;
  powers: number[];
  /**
   * The sum of the absolute values of the terms that were added or multiplied into `coeff`: the
   * scale of its rounding noise. A term that holds only its own value has no `magnitude`, which
   * reads as `|coeff|`.
   */
  magnitude?: number;
}

/** A polynomial: combined, lex-sorted (descending), no zero or noise coefficients. */
export type Poly = Term[];

/**
 * A coefficient that is no larger than this fraction of the magnitude of the terms that made it
 * is rounding noise. A coefficient with one term is never noise: `1e-11*x` is a term, not zero.
 * The magnitude travels with the term (`Term.magnitude`), so a residue of a cancellation that a
 * later step cancels again (`x + 1e-5*x - x - 1e-5*x`) is still measured against the first terms.
 */
const COEFFICIENT_NOISE_RATIO = 1e-12;

/** The scale of the rounding noise of a coefficient: its `magnitude`, else its own size. */
function magnitudeOf(t: Term): number {
  return t.magnitude ?? Math.abs(t.coeff);
}

/** A term with a coefficient and the magnitude of the terms that made it (kept only when larger). */
function makeTerm(coeff: number, powers: number[], magnitude: number): Term {
  const term: Term = { coeff, powers };
  if (Number.isFinite(magnitude) && magnitude > Math.abs(coeff)) term.magnitude = magnitude;
  return term;
}

/** Lex compare on exponent vectors: positive when a > b. */
function cmpPowers(a: number[], b: number[]): number {
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

/**
 * Combine like terms, drop a coefficient that is zero or only the rounding noise of the terms
 * that made it (see {@link COEFFICIENT_NOISE_RATIO}), sort lex-descending.
 */
export function normalize(p: Poly): Poly {
  const byKey: TermMap = new Map();
  for (const t of p) accumulateTerm(byKey, t);
  return finishTerms(byKey);
}

/** The terms of a polynomial being built, keyed by their exponent vector. */
type TermMap = Map<string, { coeff: number; powers: number[]; magnitude: number }>;

/** Add `t` to the term with the same exponents, or start that term. */
function accumulateTerm(byKey: TermMap, t: Term): void {
  const key = t.powers.join(',');
  const existing = byKey.get(key);
  if (existing) {
    existing.coeff += t.coeff;
    existing.magnitude += magnitudeOf(t);
  } else {
    byKey.set(key, { coeff: t.coeff, powers: [...t.powers], magnitude: magnitudeOf(t) });
  }
}

/** Drop the zero and noise coefficients of `byKey` and sort the rest lex-descending. */
function finishTerms(byKey: TermMap): Poly {
  const out: Poly = [];
  for (const { coeff, powers, magnitude } of byKey.values()) {
    // Infinity compared with Infinity would silently discard the whole term.
    if (!Number.isFinite(magnitude)) throw new RangeError('polynomial coefficient overflow');
    if (coeff !== 0 && Math.abs(coeff) > COEFFICIENT_NOISE_RATIO * magnitude) {
      out.push(makeTerm(coeff, powers, magnitude));
    }
  }
  return out.sort((a, b) => cmpPowers(b.powers, a.powers));
}

/**
 * Return the sum of two multivariate polynomials, with like terms combined.
 * The result drops near-zero terms and is sorted in descending lex order.
 */
export function polyAdd(a: Poly, b: Poly): Poly {
  return normalize([...a, ...b]);
}

/** Return the negation of `a`. The function makes a new polynomial and does not change `a`. */
export function polyNeg(a: Poly): Poly {
  const out: Poly = [];
  for (let i = 0; i < a.length; i++) {
    out.push(makeTerm(-a[i].coeff, [...a[i].powers], magnitudeOf(a[i])));
  }
  return out;
}

/** Return the difference `a - b` of two multivariate polynomials. */
export function polySub(a: Poly, b: Poly): Poly {
  return polyAdd(a, polyNeg(b));
}

/**
 * Return the product of two multivariate polynomials, with like terms combined.
 * The result drops near-zero terms and is sorted in descending lex order.
 *
 * The product is combined as it is made, and the call throws a {@link PolynomialSizeError} as
 * soon as it holds more than `MAX_POLYNOMIAL_TERMS` distinct terms. The count is of distinct
 * terms, not of products: a dense univariate product has many products and few terms.
 */
export function polyMul(a: Poly, b: Poly): Poly {
  const byKey: TermMap = new Map();
  for (const ta of a) {
    for (const tb of b) {
      const powers = new Array(ta.powers.length);
      for (let i = 0; i < ta.powers.length; i++) {
        powers[i] = ta.powers[i] + tb.powers[i];
      }
      accumulateTerm(
        byKey,
        makeTerm(ta.coeff * tb.coeff, powers, magnitudeOf(ta) * magnitudeOf(tb))
      );
      if (byKey.size > MAX_POLYNOMIAL_TERMS) throw new PolynomialSizeError();
    }
  }
  return finishTerms(byKey);
}

function polyPow(a: Poly, n: number, nVars: number): Poly {
  let result: Poly = [{ coeff: 1, powers: new Array<number>(nVars).fill(0) }];
  // The highest total degree of a term: a power of a constant needs no loop, and a power above
  // the limit is refused before the loop, so that `(x^0)^1000000000` and `(x+1)^1000000000` end
  // at once, as they do in the syntax-tree reader (`MAX_POLYNOMIAL_DEGREE`).
  let degree = 0;
  for (const t of a)
    degree = Math.max(
      degree,
      t.powers.reduce((sum, e) => sum + e, 0)
    );
  if (degree === 0) {
    const constant = a.length === 0 ? 0 : a[0].coeff;
    return n === 0 ? result : constPolynomial(constant ** n, nVars);
  }
  if (n * degree > MAX_POLYNOMIAL_DEGREE) throw new PolynomialDegreeError();
  for (let i = 0; i < n; i++) result = polyMul(result, a);
  return result;
}

/** The constant polynomial `value`: no terms when `value` is zero. */
function constPolynomial(value: number, nVars: number): Poly {
  return value === 0 ? [] : [{ coeff: value, powers: new Array<number>(nVars).fill(0) }];
}

// ---------------------------------------------------------------------------
// Exact expression → Poly (self-contained recursive-descent parser)
// ---------------------------------------------------------------------------
//
// Deliberately dependency-free: importing the factory-scope `parse` from
// `factories/evaluate.js` created the runtime cycle
//   factories/evaluate → typed/index → typed/algebra → typed/polynomial/ideal → factories/evaluate
// (the same cycle `cas/` avoids only by being excluded from typed/index).
// The polynomial grammar is small enough to parse exactly here:
//
//   expr   := term (('+' | '-') term)*
//   term   := factor (('*' | '/') factor)*
//   factor := ('+' | '-')* atom ('^' unsigned-integer)?
//   atom   := number | identifier | '(' expr ')'
//
// Division only by a nonzero numeric constant; exponents only non-negative
// integer literals. Anything else throws — no fabricated coefficients.

/**
 * Dense ascending coefficients (index = power) for a single-variable {@link Poly}.
 * Uses `powers[0]` as the exponent and accumulates like terms with `+=`.
 * Does not trim trailing zeros — callers apply their own trimming policy.
 */
export function polyToDenseCoefficients(p: Poly): number[] {
  let maxPow = 0;
  for (const t of p) maxPow = Math.max(maxPow, t.powers[0] ?? 0);
  const dense = new Array<number>(maxPow + 1).fill(0);
  for (const t of p) dense[t.powers[0]] += t.coeff;
  return dense;
}

/**
 * Convert a polynomial expression string to a {@link Poly} over `vars` — exactly.
 * Supports numeric constants, the given variables, `+ − * / ^`, unary minus and
 * parentheses, with `/` restricted to nonzero numeric-constant divisors and `^`
 * to non-negative integer literal exponents. Unknown symbols throw.
 */
export function polyFromExpression(expr: string, vars: string[]): Poly {
  const nVars = vars.length;
  const varIndex = new Map();
  for (let i = 0; i < vars.length; i++) {
    varIndex.set(vars[i], i);
  }
  let pos = 0;

  const constPoly = (v: number): Poly =>
    normalize([{ coeff: v, powers: new Array<number>(nVars).fill(0) }]);

  function constOf(p: Poly): number | null {
    if (p.length === 0) return 0;
    if (p.length === 1) {
      let isConst = true;
      for (let i = 0; i < p[0].powers.length; i++) {
        if (p[0].powers[i] !== 0) {
          isConst = false;
          break;
        }
      }
      if (isConst) return p[0].coeff;
    }
    return null;
  }

  const skipWs = (): void => {
    while (pos < expr.length && /\s/.test(expr[pos])) pos++;
  };
  const peek = (): string => {
    skipWs();
    return expr[pos] ?? '';
  };
  const fail = (msg: string): never => {
    throw new Error(`polynomial parse: ${msg} (at position ${pos} in '${expr}')`);
  };

  function parseNumber(): number {
    skipWs();
    const m = /^\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(expr.slice(pos));
    if (!m) return fail('expected a number');
    pos += m[0].length;
    return Number(m[0]);
  }

  function parseAtom(): Poly {
    const c = peek();
    if (c === '(') {
      pos++;
      const inner = parseExpr();
      if (peek() !== ')') fail("expected ')'");
      pos++;
      return inner;
    }
    if (/[0-9.]/.test(c)) return constPoly(parseNumber());
    const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(expr.slice(pos));
    if (m) {
      pos += m[0].length;
      const idx = varIndex.get(m[0]);
      if (idx === undefined) {
        return fail(`unknown symbol '${m[0]}' (declared variables: ${vars.join(', ')})`);
      }
      const powers = new Array<number>(nVars).fill(0);
      powers[idx] = 1;
      return [{ coeff: 1, powers }];
    }
    return fail(`unexpected character '${c}'`);
  }

  function parseFactor(): Poly {
    let sign = 1;
    while (peek() === '+' || peek() === '-') {
      if (expr[pos] === '-') sign = -sign;
      pos++;
    }
    let base = parseAtom();
    if (peek() === '^') {
      pos++;
      // exponent: an unsigned integer literal (optionally parenthesized)
      let e: number;
      if (peek() === '(') {
        pos++;
        const inner = constOf(parseExpr());
        if (peek() !== ')') fail("expected ')' after exponent");
        pos++;
        if (inner === null) return fail('exponent must be a numeric constant');
        e = inner;
      } else {
        e = parseNumber();
      }
      if (!Number.isInteger(e) || e < 0) {
        return fail('exponent must be a non-negative integer constant');
      }
      base = polyPow(base, e, nVars);
    }
    return sign === 1 ? base : polyNeg(base);
  }

  function parseTerm(): Poly {
    let p = parseFactor();
    for (;;) {
      const c = peek();
      if (c === '*') {
        pos++;
        p = polyMul(p, parseFactor());
      } else if (c === '/') {
        pos++;
        const denom = constOf(parseFactor());
        if (denom === null || denom === 0) {
          return fail('division only by a nonzero numeric constant');
        }
        const nextP: Poly = [];
        for (let i = 0; i < p.length; i++) {
          nextP.push(
            makeTerm(p[i].coeff / denom, p[i].powers, magnitudeOf(p[i]) / Math.abs(denom))
          );
        }
        p = normalize(nextP);
      } else {
        break;
      }
    }
    return p;
  }

  function parseExpr(): Poly {
    let p = parseTerm();
    for (;;) {
      const c = peek();
      if (c === '+') {
        pos++;
        p = polyAdd(p, parseTerm());
      } else if (c === '-') {
        pos++;
        p = polySub(p, parseTerm());
      } else {
        break;
      }
    }
    return p;
  }

  const result = parseExpr();
  skipWs();
  if (pos !== expr.length) fail(`unexpected trailing input '${expr.slice(pos)}'`);
  return result;
}

// ---------------------------------------------------------------------------
// Division + Buchberger
// ---------------------------------------------------------------------------

function divides(a: number[], b: number[]): boolean {
  for (let i = 0; i < a.length; i++) {
    if (a[i] > b[i]) return false;
  }
  return true;
}

function totalDegree(powers: number[]): number {
  let sum = 0;
  for (let i = 0; i < powers.length; i++) sum += powers[i];
  return sum;
}

/**
 * A spatial index grouping divisor polynomials by their leading term's total degree.
 * This filters out polynomials whose degree exceeds the target term, reducing search overhead.
 */
export class DivisorGeobucket {
  private buckets: Poly[][] = [];
  private maxDeg = 0;

  constructor(polys: Poly[]) {
    for (const p of polys) this.insert(p);
  }

  insert(poly: Poly): void {
    if (poly.length === 0) return;
    const d = totalDegree(poly[0].powers);
    if (!this.buckets[d]) this.buckets[d] = [];
    this.buckets[d].push(poly);
    if (d > this.maxDeg) this.maxDeg = d;
  }

  find(target: number[]): Poly | undefined {
    const d = totalDegree(target);
    const limit = d < this.maxDeg ? d : this.maxDeg;
    for (let i = 0; i <= limit; i++) {
      const bucket = this.buckets[i];
      if (!bucket) continue;
      for (let j = 0; j < bucket.length; j++) {
        if (divides(bucket[j][0].powers, target)) {
          return bucket[j];
        }
      }
    }
    return undefined;
  }
}

/** Remainder of p on multivariate division by G (lex order). */
export function polyReduce(p: Poly, G: Poly[] | DivisorGeobucket): Poly {
  const rem: Poly = [];
  let work = normalize(p);
  let guard = 0;
  const index = Array.isArray(G) ? new DivisorGeobucket(G) : G;
  while (work.length > 0) {
    if (++guard > 20_000) {
      throw new Error('polyReduce: iteration cap exceeded (system too large for this CAS)');
    }
    const lt = work[0];
    const g = index.find(lt.powers);
    if (g) {
      const powers = new Array(lt.powers.length);
      for (let i = 0; i < lt.powers.length; i++) {
        powers[i] = lt.powers[i] - g[0].powers[i];
      }
      const factor: Poly = [
        {
          coeff: lt.coeff / g[0].coeff,
          powers,
        },
      ];
      work = polySub(work, polyMul(factor, g));
    } else {
      rem.push(lt);
      work = work.slice(1);
    }
  }
  return normalize(rem);
}

function lcmPowers(a: number[], b: number[]): number[] {
  const len = a.length;
  const out = new Array(len);
  for (let i = 0; i < len; i++) {
    out[i] = Math.max(a[i], b[i]);
  }
  return out;
}

/** Leading-coefficient-normalize (monic). */
function monic(p: Poly): Poly {
  if (p.length === 0) return p;
  const c = p[0].coeff;
  const out: Poly = [];
  for (let i = 0; i < p.length; i++) {
    out.push(makeTerm(p[i].coeff / c, [...p[i].powers], magnitudeOf(p[i]) / Math.abs(c)));
  }
  return out;
}

/** Supported monomial orderings for multivariate polynomial division and Gröbner bases. */
export type MonomialOrder = 'lex' | 'grlex' | 'grevlex';

/** Options for Buchberger's algorithm ({@link buchberger}) and {@link groebnerBasis}. */
export interface BuchbergerOptions {
  /** Monomial ordering: `'lex'` (default), `'grlex'`, or `'grevlex'`. */
  monomialOrder?: MonomialOrder;
  /** Optional prime integer modulus `p >= 2` to compute the basis over `F_p`. */
  modulus?: number;
}

/** Compare two exponent vectors under the chosen monomial ordering: positive when `a > b`. */
export function comparePowers(a: number[], b: number[], order: MonomialOrder = 'lex'): number {
  if (order === 'lex') return cmpPowers(a, b);
  let da = 0;
  let db = 0;
  for (let i = 0; i < a.length; i++) {
    da += a[i];
    db += b[i];
  }
  if (da !== db) return da - db;
  if (order === 'grlex') return cmpPowers(a, b);
  // grevlex: compare from the last variable backwards; smaller exponent wins!
  for (let i = a.length - 1; i >= 0; i--) {
    if (a[i] !== b[i]) return b[i] - a[i];
  }
  return 0;
}

/** Check primality of a positive integer `p >= 2` for finite-field Gröbner bases. */
function isPrimeInt(p: number): boolean {
  if (!Number.isSafeInteger(p) || p < 2) return false;
  if (p === 2 || p === 3) return true;
  if (p % 2 === 0 || p % 3 === 0) return false;
  for (let d = 5; d * d <= p; d += 6) {
    if (p % d === 0 || p % (d + 2) === 0) return false;
  }
  return true;
}

/** Reduce an integer modulo prime `p` into `[0, p)`. */
function modPNum(a: number, p: number): number {
  const r = Math.round(a) % p;
  return r < 0 ? r + p : r;
}

/** Multiplicative inverse of `a` mod prime `p` (`1 <= a < p`). */
function invModPrime(a: number, p: number): number {
  let t = 0;
  let newT = 1;
  let r = p;
  let newR = modPNum(a, p);
  if (newR === 0) throw new RangeError('Division by zero modulo prime');
  while (newR !== 0) {
    const q = Math.trunc(r / newR);
    [t, newT] = [newT, t - q * newT];
    [r, newR] = [newR, r - q * newR];
  }
  return t < 0 ? t + p : t;
}

/** Normalize a polynomial under an arbitrary monomial order (and optional prime modulus). */
function normalizeWithOrder(p: Poly, order: MonomialOrder, modulus?: number): Poly {
  if (modulus === undefined) {
    const base = normalize(p);
    if (order === 'lex') return base;
    return base.sort((a, b) => comparePowers(b.powers, a.powers, order));
  }
  const byKey = new Map<string, { coeff: number; powers: number[] }>();
  for (const t of p) {
    if (!Number.isFinite(t.coeff) || Math.abs(t.coeff - Math.round(t.coeff)) > 1e-9) {
      throw new RangeError(
        `groebnerBasis: modulus ${modulus} requires integer polynomial coefficients`
      );
    }
    const key = t.powers.join(',');
    const prev = byKey.get(key);
    const c = modPNum(t.coeff, modulus);
    if (prev) {
      prev.coeff = modPNum(prev.coeff + c, modulus);
    } else {
      byKey.set(key, { coeff: c, powers: [...t.powers] });
    }
  }
  const out: Poly = [];
  for (const { coeff, powers } of byKey.values()) {
    if (coeff !== 0) out.push({ coeff, powers });
  }
  return out.sort((a, b) => comparePowers(b.powers, a.powers, order));
}

function polyMulOrdered(a: Poly, b: Poly, order: MonomialOrder, modulus?: number): Poly {
  if (modulus === undefined) {
    const prod = polyMul(a, b);
    return order === 'lex' ? prod : prod.sort((x, y) => comparePowers(y.powers, x.powers, order));
  }
  const byKey = new Map<string, { coeff: number; powers: number[] }>();
  for (const ta of a) {
    for (const tb of b) {
      const powers = new Array<number>(ta.powers.length);
      for (let i = 0; i < ta.powers.length; i++) powers[i] = ta.powers[i] + tb.powers[i];
      const key = powers.join(',');
      const c = modPNum(ta.coeff * tb.coeff, modulus);
      const prev = byKey.get(key);
      if (prev) prev.coeff = modPNum(prev.coeff + c, modulus);
      else byKey.set(key, { coeff: c, powers });
      if (byKey.size > MAX_POLYNOMIAL_TERMS) throw new PolynomialSizeError();
    }
  }
  const out: Poly = [];
  for (const { coeff, powers } of byKey.values()) {
    if (coeff !== 0) out.push({ coeff, powers });
  }
  return out.sort((x, y) => comparePowers(y.powers, x.powers, order));
}

function polySubOrdered(a: Poly, b: Poly, order: MonomialOrder, modulus?: number): Poly {
  if (modulus === undefined) {
    const diff = polySub(a, b);
    return order === 'lex' ? diff : diff.sort((x, y) => comparePowers(y.powers, x.powers, order));
  }
  const negB = b.map((t) => ({ coeff: modPNum(-t.coeff, modulus), powers: [...t.powers] }));
  return normalizeWithOrder([...a, ...negB], order, modulus);
}

function monicOrdered(p: Poly, order: MonomialOrder, modulus?: number): Poly {
  if (p.length === 0) return p;
  if (modulus === undefined) return monic(p);
  const inv = invModPrime(p[0].coeff, modulus);
  return normalizeWithOrder(
    p.map((t) => ({ coeff: modPNum(t.coeff * inv, modulus), powers: [...t.powers] })),
    order,
    modulus
  );
}

function sPolyOrdered(f: Poly, g: Poly, order: MonomialOrder, modulus?: number): Poly {
  const l = lcmPowers(f[0].powers, g[0].powers);
  const mfPowers = new Array<number>(l.length);
  const mgPowers = new Array<number>(l.length);
  for (let i = 0; i < l.length; i++) {
    mfPowers[i] = l[i] - f[0].powers[i];
    mgPowers[i] = l[i] - g[0].powers[i];
  }
  const cf = modulus === undefined ? 1 / f[0].coeff : invModPrime(f[0].coeff, modulus);
  const cg = modulus === undefined ? 1 / g[0].coeff : invModPrime(g[0].coeff, modulus);
  const mf: Poly = [{ coeff: cf, powers: mfPowers }];
  const mg: Poly = [{ coeff: cg, powers: mgPowers }];
  return polySubOrdered(
    polyMulOrdered(mf, f, order, modulus),
    polyMulOrdered(mg, g, order, modulus),
    order,
    modulus
  );
}

function polyReduceOrdered(
  p: Poly,
  G: Poly[] | DivisorGeobucket,
  order: MonomialOrder,
  modulus?: number
): Poly {
  if (order === 'lex' && modulus === undefined) return polyReduce(p, G);
  const rem: Poly = [];
  let work = normalizeWithOrder(p, order, modulus);
  let guard = 0;
  const index = Array.isArray(G) ? new DivisorGeobucket(G) : G;
  while (work.length > 0) {
    if (++guard > 20_000) {
      throw new Error('polyReduce: iteration cap exceeded (system too large for this CAS)');
    }
    const lt = work[0];
    const g = index.find(lt.powers);
    if (g) {
      const powers = new Array<number>(lt.powers.length);
      for (let i = 0; i < lt.powers.length; i++) {
        powers[i] = lt.powers[i] - g[0].powers[i];
      }
      const scale =
        modulus === undefined
          ? lt.coeff / g[0].coeff
          : modPNum(lt.coeff * invModPrime(g[0].coeff, modulus), modulus);
      const factor: Poly = [{ coeff: scale, powers }];
      work = polySubOrdered(work, polyMulOrdered(factor, g, order, modulus), order, modulus);
    } else {
      rem.push(lt);
      work = work.slice(1);
    }
  }
  return normalizeWithOrder(rem, order, modulus);
}

/**
 * Buchberger's algorithm with honest caps: returns the REDUCED Gröbner basis
 * (monic, minimal, fully inter-reduced) in the requested monomial order
 * (`'lex'` by default, or `'grlex'` / `'grevlex'`), optionally modulo a prime
 * integer `modulus`, or throws if the caps are exceeded.
 */
export function buchberger(input: Poly[], options?: BuchbergerOptions): Poly[] {
  const order: MonomialOrder = options?.monomialOrder ?? 'lex';
  if (order !== 'lex' && order !== 'grlex' && order !== 'grevlex') {
    throw new TypeError(
      `groebnerBasis: unknown monomialOrder '${String(order)}' (expected 'lex', 'grlex', or 'grevlex')`
    );
  }
  const modulus = options?.modulus;
  if (modulus !== undefined && !isPrimeInt(modulus)) {
    throw new RangeError(
      `groebnerBasis: modulus must be a prime integer >= 2, got ${String(modulus)}`
    );
  }

  let G: Poly[] = [];
  for (let i = 0; i < input.length; i++) {
    const p = normalizeWithOrder(input[i], order, modulus);
    if (p.length > 0) {
      G.push(monicOrdered(p, order, modulus));
    }
  }
  if (G.length === 0) return [];

  const pairs: Array<[number, number]> = [];
  for (let i = 0; i < G.length; i++) {
    for (let j = i + 1; j < G.length; j++) pairs.push([i, j]);
  }

  let iter = 0;
  const index = new DivisorGeobucket(G);
  while (pairs.length > 0) {
    if (++iter > 2_000 || G.length > 64) {
      throw new Error('groebnerBasis: system too large (iteration/basis cap exceeded)');
    }
    const [i, j] = pairs.shift()!;
    const s = polyReduceOrdered(sPolyOrdered(G[i], G[j], order, modulus), index, order, modulus);
    if (s.length > 0) {
      const k = G.length;
      const newPoly = monicOrdered(s, order, modulus);
      G.push(newPoly);
      index.insert(newPoly);
      for (let t = 0; t < k; t++) pairs.push([t, k]);
    }
  }

  // Minimalize: drop g whose leading monomial is divisible by another's.
  const minimalG: Poly[] = [];
  for (let i = 0; i < G.length; i++) {
    const g = G[i];
    let isDivisible = false;
    for (let j = 0; j < G.length; j++) {
      if (i === j) continue;
      const h = G[j];
      if (
        h.length > 0 &&
        divides(h[0].powers, g[0].powers) &&
        (cmpPowers(h[0].powers, g[0].powers) !== 0 || j < i)
      ) {
        isDivisible = true;
        break;
      }
    }
    if (!isDivisible) minimalG.push(g);
  }
  G = minimalG;

  // Inter-reduce tails.
  const reducedG: Poly[] = [];
  for (let i = 0; i < G.length; i++) {
    const others: Poly[] = [];
    for (let j = 0; j < G.length; j++) {
      if (i !== j) others.push(G[j]);
    }
    const reduced = monicOrdered(polyReduceOrdered(G[i], others, order, modulus), order, modulus);
    if (reduced.length > 0) reducedG.push(reduced);
  }
  G = reducedG;

  // Deterministic order: by leading monomial, descending under the chosen order.
  G.sort((a, b) => comparePowers(b[0].powers, a[0].powers, order));
  return G;
}

// ---------------------------------------------------------------------------
// Formatting
// ---------------------------------------------------------------------------

/**
 * Format a Poly back to an expression string in the canonical polynomial form
 * ({@link renderPolynomial}): descending lexicographic order, no unit coefficient,
 * like `x^2 - y + 2`.
 *
 * The order does not depend on the order of `p`. A `Poly` from `polyFromExpression` is
 * lex-descending, and a `Poly` that a caller builds from dense coefficients is ascending;
 * both print the same.
 */
export function polyToString(p: Poly, vars: string[]): string {
  const texts = coefficientTexts(p.map((t) => t.coeff));
  return renderPolynomial(
    p.map((t, i) => ({ exps: t.powers, coeff: texts[i] })),
    vars
  );
}
