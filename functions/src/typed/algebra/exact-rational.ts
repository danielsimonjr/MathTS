/**
 * Exact-Q rational function cancellation (univariate & multivariate),
 * common-denominator combination (`together`), numerator/denominator extraction
 * (`numden`), exact partial-fraction decomposition (`apart`, `partialFractions`,
 * `partialFractionElements`), and polynomial divisor enumeration (`divisors`).
 *
 * Built strictly over `typed/factorization/` (`bigint` polynomials, Zassenhaus,
 * Kronecker multivariate factorization) and `expr-ast.ts` with zero imports
 * from `cas/` or `factories/`.
 *
 * @packageDocumentation
 */

import { NumericError } from '@danielsimonjr/mathts-core/internal';
import {
  bigintGcd,
  degree as intPolyDeg,
  exactDivide as exactDivideIntPoly,
  mul as mulIntPoly,
  polyGcdZ,
  trim as trimIntPoly,
  type IntPoly,
} from '../factorization/integer-poly.js';
import { factorUnivariateZ } from '../factorization/zassenhaus.js';
import {
  addMP,
  canonicalCompare,
  degreeIn,
  fromTerms,
  integerContentMP,
  isZero as isZeroMP,
  key as mpKey,
  leadingTerm,
  mulMP,
  multiExactDivide,
  negMP,
  primitivePartMP,
  toAlgebraString,
  totalDegree,
  unkey as mpUnkey,
  type MultiPoly,
} from '../factorization/multi-poly.js';
import { factorMultivariateKronecker } from '../factorization/kronecker-factor.js';
import { renderDescendingUnivariate } from '../factorization/render-univariate.js';
import {
  type BigRat,
  type Expr,
  bigRat,
  bigRatDiv,
  bigRatMul,
  bigRatSub,
  exprVars,
  extractInteger,
  formatBigRat,
  parseExpr,
  renderExpr,
  tryParseExpr,
} from './expr-ast.js';

/** Exact rational fraction represented as a pair of sparse integer multivariate polynomials. */
export interface MultiRat {
  num: MultiPoly;
  den: MultiPoly;
}

/** One partial-fraction summand `numer(x) / factor(x)^power` with exact rational coefficients. */
export interface PartialFractionTerm {
  /** Irreducible denominator factor polynomial (ascending bigint coefficients). */
  factor: bigint[];
  /** Multiplicity exponent `k >= 1` of `factor` in this term's denominator. */
  power: number;
  /** Exact rational numerator polynomial coefficients (ascending, deg < deg(factor)). */
  numer: BigRat[];
  /** Rendered expression string for this term (e.g. `'1/(3*(x - 1))'`). */
  text: string;
}

/** Complete exact partial-fraction decomposition of a univariate rational function over Q. */
export interface PartialFractionDecomposition {
  /** Variable of decomposition. */
  variable: string;
  /** Exact rational polynomial quotient part (ascending `BigRat[]`, empty if proper). */
  polynomialPart: BigRat[];
  /** Rendered polynomial quotient string (or `'0'` when proper). */
  polynomialText: string;
  /** Non-zero proper partial fraction terms with exact `BigRat` numerators. */
  terms: PartialFractionTerm[];
  /** Full reconstructed partial fraction expression string. */
  text: string;
}

// =============================================================================
// Multivariate Polynomial Helpers & Exact GCD
// =============================================================================

function constMP(vars: string[], c: bigint): MultiPoly {
  if (c === 0n) return { vars: vars.slice(), terms: new Map() };
  return fromTerms(vars, [[new Array<number>(vars.length).fill(0), c]]);
}

function varMP(vars: string[], idx: number): MultiPoly {
  const exps = new Array<number>(vars.length).fill(0);
  exps[idx] = 1;
  return fromTerms(vars, [[exps, 1n]]);
}

function scaleMP(p: MultiPoly, factor: bigint): MultiPoly {
  if (factor === 0n || isZeroMP(p)) return { vars: p.vars.slice(), terms: new Map() };
  if (factor === 1n) return { vars: p.vars.slice(), terms: new Map(p.terms) };
  const terms = new Map<string, bigint>();
  for (const [k, v] of p.terms) {
    terms.set(k, v * factor);
  }
  return { vars: p.vars.slice(), terms };
}

function powMP(base: MultiPoly, exp: number): MultiPoly {
  if (exp === 0) return constMP(base.vars, 1n);
  let res = constMP(base.vars, 1n);
  let cur = base;
  let e = exp;
  while (e > 0) {
    if ((e & 1) === 1) res = mulMP(res, cur);
    e >>= 1;
    if (e > 0) cur = mulMP(cur, cur);
  }
  return res;
}

function isConstantMP(p: MultiPoly): bigint | null {
  if (isZeroMP(p)) return 0n;
  if (totalDegree(p) > 0) return null;
  const zeroKey = mpKey(new Array<number>(p.vars.length).fill(0));
  return p.terms.get(zeroKey) ?? 0n;
}

function mpToIntPoly(p: MultiPoly): IntPoly {
  if (p.vars.length !== 1) throw new Error('Expected univariate MultiPoly');
  const d = degreeIn(p, 0);
  if (d < 0) return [];
  const out = new Array<bigint>(d + 1).fill(0n);
  for (const [k, v] of p.terms) {
    out[mpUnkey(k)[0]] = v;
  }
  return trimIntPoly(out);
}

function intPolyToMP(p: IntPoly, v: string): MultiPoly {
  const entries: Array<[number[], bigint]> = [];
  for (let i = 0; i < p.length; i += 1) {
    if (p[i] !== 0n) entries.push([[i], p[i]]);
  }
  return fromTerms([v], entries);
}

/** Extract the common monomial GCD of two multivariate polynomials (component-wise min exponent). */
function commonMonomialExps(a: MultiPoly, b: MultiPoly): number[] {
  const n = a.vars.length;
  const minA = new Array<number>(n).fill(Infinity);
  for (const k of a.terms.keys()) {
    const e = mpUnkey(k);
    for (let i = 0; i < n; i += 1) minA[i] = Math.min(minA[i], e[i]);
  }
  const minB = new Array<number>(n).fill(Infinity);
  for (const k of b.terms.keys()) {
    const e = mpUnkey(k);
    for (let i = 0; i < n; i += 1) minB[i] = Math.min(minB[i], e[i]);
  }
  return minA.map((ea, i) => {
    const m = Math.min(ea, minB[i]);
    return Number.isFinite(m) ? m : 0;
  });
}

function divideByMonomial(p: MultiPoly, mon: number[]): MultiPoly {
  const terms = new Map<string, bigint>();
  for (const [k, v] of p.terms) {
    const e = mpUnkey(k);
    terms.set(mpKey(e.map((ei, i) => ei - mon[i])), v);
  }
  return { vars: p.vars.slice(), terms };
}

/**
 * Exact GCD of two multivariate integer polynomials over Z.
 *
 * Uses integer GCD for constants, primitive PRS (`polyGcdZ`) for univariate
 * inputs, and exact Kronecker factorization + `multiExactDivide` confirmation
 * for multivariate inputs (`n >= 2`). Every emitted factor is verified by exact
 * bigint division.
 */
export function gcdMultiPoly(a: MultiPoly, b: MultiPoly): MultiPoly {
  if (isZeroMP(a)) return primitivePartMP(b);
  if (isZeroMP(b)) return primitivePartMP(a);

  const cA = integerContentMP(a);
  const cB = integerContentMP(b);
  const cG = bigintGcd(cA, cB);

  const pA = primitivePartMP(a);
  const pB = primitivePartMP(b);

  if (totalDegree(pA) === 0 || totalDegree(pB) === 0) {
    return constMP(a.vars, cG);
  }

  // Exact divisibility fast paths (O(terms) — avoids factorization when one divides the other)
  if (multiExactDivide(pA, pB) !== null) {
    return scaleMP(pB, cG);
  }
  if (multiExactDivide(pB, pA) !== null) {
    return scaleMP(pA, cG);
  }

  // Univariate exact path via Zassenhaus / PRS
  if (a.vars.length === 1) {
    const gInt = polyGcdZ(mpToIntPoly(pA), mpToIntPoly(pB));
    return scaleMP(primitivePartMP(intPolyToMP(gInt, a.vars[0])), cG);
  }

  // Extract common monomial first
  const mon = commonMonomialExps(pA, pB);
  const hasMon = mon.some((e) => e > 0);
  const remA = hasMon ? divideByMonomial(pA, mon) : pA;
  const remB = hasMon ? divideByMonomial(pB, mon) : pB;

  let gcdFactor = hasMon ? fromTerms(a.vars, [[mon, cG]]) : constMP(a.vars, cG);

  if (totalDegree(remA) === 0 || totalDegree(remB) === 0) {
    return gcdFactor;
  }

  // Check if remaining part depends on only 1 active variable
  const activeIndices: number[] = [];
  for (let i = 0; i < a.vars.length; i += 1) {
    if (degreeIn(remA, i) > 0 || degreeIn(remB, i) > 0) activeIndices.push(i);
  }
  if (activeIndices.length === 1) {
    const idx = activeIndices[0];
    const vName = a.vars[idx];
    const toUni = (p: MultiPoly): IntPoly => {
      const deg = degreeIn(p, idx);
      const arr = new Array<bigint>(Math.max(deg + 1, 0)).fill(0n);
      for (const [k, v] of p.terms) {
        arr[mpUnkey(k)[idx]] = v;
      }
      return trimIntPoly(arr);
    };
    const gInt = polyGcdZ(toUni(remA), toUni(remB));
    if (intPolyDeg(gInt) >= 1) {
      const liftedEntries: Array<[number[], bigint]> = [];
      for (let d = 0; d < gInt.length; d += 1) {
        if (gInt[d] !== 0n) {
          const exps = new Array<number>(a.vars.length).fill(0);
          exps[idx] = d;
          liftedEntries.push([exps, gInt[d]]);
        }
      }
      const gLifted = primitivePartMP(fromTerms(a.vars, liftedEntries));
      return mulMP(gcdFactor, gLifted);
    }
    void vName;
    return gcdFactor;
  }

  // Multivariate path: factor the smaller-degree polynomial via Kronecker and
  // confirm every factor by exact multivariate division into the other.
  const [smaller, larger] = totalDegree(remA) <= totalDegree(remB) ? [remA, remB] : [remB, remA];

  if (multiExactDivide(larger, smaller) !== null) {
    return mulMP(gcdFactor, smaller);
  }

  const factored = factorMultivariateKronecker(smaller);
  if (factored === null) {
    return gcdFactor;
  }

  let curLarger = larger;
  for (const { poly: fac, mult } of factored.factors) {
    for (let m = 0; m < mult; m += 1) {
      const q = multiExactDivide(curLarger, fac);
      if (q === null) break;
      gcdFactor = mulMP(gcdFactor, fac);
      curLarger = q;
    }
  }
  return gcdFactor;
}

// =============================================================================
// AST <-> Exact MultiRat Conversion
// =============================================================================

/** Convert an exact decimal literal (like `0.5`, `1.25`) into a `BigRat`, or null if unsafe. */
function decimalTextToBigRat(raw: string): BigRat | null {
  if (/^[+-]?\d+$/.test(raw)) {
    return bigRat(BigInt(raw), 1n);
  }
  const m = /^([+-]?)(\d*)\.(\d+)$/.exec(raw);
  if (m && m[3].length <= 12) {
    const sign = m[1] === '-' ? -1n : 1n;
    const whole = m[2] || '0';
    const frac = m[3];
    const den = 10n ** BigInt(frac.length);
    const num = sign * (BigInt(whole) * den + BigInt(frac));
    return bigRat(num, den);
  }
  return null;
}

/**
 * Convert an AST into an exact multivariate rational fraction `num / den` over `vars`,
 * or return `null` if the expression is not a rational function of `vars` (e.g., contains
 * transcendental calls, fractional powers, or non-rational coefficients).
 */
export function exprToMultiRat(expr: Expr, vars: string[], allowDecimals = false): MultiRat | null {
  const varIdx = new Map<string, number>(vars.map((v, i) => [v, i]));
  const MAX_POW = 64;

  function convert(node: Expr): MultiRat | null {
    switch (node.kind) {
      case 'num': {
        if (node.exact !== undefined) {
          return {
            num: constMP(vars, node.exact.num),
            den: constMP(vars, node.exact.den),
          };
        }
        if (allowDecimals && node.raw !== undefined) {
          const r = decimalTextToBigRat(node.raw);
          if (r !== null) {
            return { num: constMP(vars, r.num), den: constMP(vars, r.den) };
          }
        }
        if (Number.isSafeInteger(node.value)) {
          return { num: constMP(vars, BigInt(node.value)), den: constMP(vars, 1n) };
        }
        return null;
      }
      case 'sym': {
        const idx = varIdx.get(node.name);
        if (idx === undefined) return null;
        return { num: varMP(vars, idx), den: constMP(vars, 1n) };
      }
      case 'neg': {
        const inner = convert(node.arg);
        if (inner === null) return null;
        return { num: negMP(inner.num), den: inner.den };
      }
      case 'add': {
        let acc: MultiRat = { num: constMP(vars, 0n), den: constMP(vars, 1n) };
        for (const t of node.terms) {
          const r = convert(t);
          if (r === null) return null;
          // a/b + c/d = (a*d + c*b)/(b*d)
          const num = addMP(mulMP(acc.num, r.den), mulMP(r.num, acc.den));
          const den = mulMP(acc.den, r.den);
          acc = reduceLight(num, den);
        }
        return acc;
      }
      case 'mul': {
        let acc: MultiRat = { num: constMP(vars, 1n), den: constMP(vars, 1n) };
        for (const f of node.factors) {
          const r = convert(f);
          if (r === null) return null;
          acc = reduceLight(mulMP(acc.num, r.num), mulMP(acc.den, r.den));
        }
        return acc;
      }
      case 'div': {
        const n = convert(node.num);
        const d = convert(node.den);
        if (n === null || d === null || isZeroMP(d.num)) return null;
        return reduceLight(mulMP(n.num, d.den), mulMP(n.den, d.num));
      }
      case 'pow': {
        const e = extractInteger(node.exp);
        if (e === null || Math.abs(e) > MAX_POW) return null;
        const b = convert(node.base);
        if (b === null) return null;
        if (e === 0) {
          if (isZeroMP(b.num)) return null;
          return { num: constMP(vars, 1n), den: constMP(vars, 1n) };
        }
        if (e > 0) {
          return { num: powMP(b.num, e), den: powMP(b.den, e) };
        }
        if (isZeroMP(b.num)) return null;
        return { num: powMP(b.den, -e), den: powMP(b.num, -e) };
      }
      case 'call':
        return null;
    }
  }

  /** Fast constant-content & sign normalization without expensive full GCD at every intermediate step. */
  function reduceLight(num: MultiPoly, den: MultiPoly): MultiRat {
    if (isZeroMP(num)) return { num, den: constMP(vars, 1n) };
    const cN = integerContentMP(num);
    const cD = integerContentMP(den);
    const g = bigintGcd(cN, cD);
    let rN = g > 1n ? divideByConst(num, g) : num;
    let rD = g > 1n ? divideByConst(den, g) : den;
    const dLead = leadingTerm(rD);
    if (dLead !== null && dLead.coeff < 0n) {
      rN = negMP(rN);
      rD = negMP(rD);
    }
    return { num: rN, den: rD };
  }

  return convert(expr);
}

function divideByConst(p: MultiPoly, c: bigint): MultiPoly {
  const terms = new Map<string, bigint>();
  for (const [k, v] of p.terms) {
    terms.set(k, v / c);
  }
  return { vars: p.vars.slice(), terms };
}

/** Fully cancel a `MultiRat` by dividing both numerator and denominator by their exact GCD. */
export function reduceMultiRat(mr: MultiRat): MultiRat {
  if (isZeroMP(mr.num)) {
    return { num: constMP(mr.num.vars, 0n), den: constMP(mr.num.vars, 1n) };
  }
  const g = gcdMultiPoly(mr.num, mr.den);
  let num = multiExactDivide(mr.num, g) ?? mr.num;
  let den = multiExactDivide(mr.den, g) ?? mr.den;

  // Normalize denominator leading sign to positive
  const dLead = leadingTerm(den);
  if (dLead !== null && dLead.coeff < 0n) {
    num = negMP(num);
    den = negMP(den);
  }
  return { num, den };
}

/** Render a `MultiPoly` using clean canonical polynomial syntax. */
export function renderMultiPoly(p: MultiPoly): string {
  if (isZeroMP(p)) return '0';
  if (p.vars.length === 0) {
    const c = isConstantMP(p);
    return (c ?? 0n).toString();
  }
  return toAlgebraString(p);
}

/** Format a reduced `MultiRat` into a clean rational string (`p`, `p/q`, `(p)/(q)`). */
export function formatMultiRat(mr: MultiRat): string {
  const numStr = renderMultiPoly(mr.num);
  const denConst = isConstantMP(mr.den);
  if (denConst === 1n) return numStr;
  if (denConst !== null && denConst > 0n) {
    const needsNumParen = mr.num.terms.size > 1;
    return needsNumParen
      ? `(${numStr})/${denConst.toString()}`
      : `${numStr}/${denConst.toString()}`;
  }
  const denStr = renderMultiPoly(mr.den);
  const isSingleAtom = (p: MultiPoly): boolean => {
    if (p.terms.size !== 1) return false;
    const [[k, coeff]] = [...p.terms.entries()];
    const exps = mpUnkey(k);
    const nonZeroVars = exps.filter((e) => e > 0).length;
    if (nonZeroVars === 0) return coeff > 0n;
    if (nonZeroVars === 1 && coeff === 1n) return true;
    return false;
  };
  const nPart = isSingleAtom(mr.num) ? numStr : `(${numStr})`;
  const dPart = isSingleAtom(mr.den) ? denStr : `(${denStr})`;
  return `${nPart}/${dPart}`;
}

/**
 * Exact univariate and multivariate rational cancellation via polynomial GCD.
 *
 * Returns `null` if `expr` is not an exact rational function of its variables.
 */
export function cancelRationalExpr(expr: string): string | null {
  const ast = tryParseExpr(expr);
  if (ast === null) return null;
  const vars = exprVars(ast);
  const mr = exprToMultiRat(ast, vars);
  if (mr === null) return null;
  const reduced = reduceMultiRat(mr);
  return formatMultiRat(reduced);
}

/**
 * Combine an exact univariate or multivariate rational sum over a common denominator.
 *
 * Returns `null` if `expr` is not a rational expression.
 */
export function togetherRationalExpr(expr: string): string | null {
  const ast = tryParseExpr(expr);
  if (ast === null) return null;
  const vars = exprVars(ast);
  const mr = exprToMultiRat(ast, vars);
  if (mr === null) return null;
  const reduced = reduceMultiRat(mr);
  return formatMultiRat(reduced);
}

/**
 * Extract the `[numerator, denominator]` pair of a symbolic expression after
 * combining fractions over a common denominator and cancelling common factors.
 *
 * Handles exact univariate & multivariate rational expressions as well as
 * non-rational expressions with symbolic denominators (e.g. `'sin(x)/cos(x)'`,
 * `'a/b + c/d'`).
 */
export function numdenRationalExpr(expr: string): [string, string] {
  if (typeof expr !== 'string') {
    throw new TypeError(`numden expects a string expression, got ${typeof expr}`);
  }
  const ast = parseExpr(expr);
  const vars = exprVars(ast);
  const mr = exprToMultiRat(ast, vars);
  if (mr !== null) {
    const reduced = reduceMultiRat(mr);
    return [renderMultiPoly(reduced.num), renderMultiPoly(reduced.den)];
  }

  // General AST fraction combination for non-rational expressions (e.g. sin(x)/cos(x), 1/sin(x) + 1/cos(x))
  function toPair(node: Expr): { num: Expr; den: Expr } {
    switch (node.kind) {
      case 'div': {
        const a = toPair(node.num);
        const b = toPair(node.den);
        return {
          num: mulSimple(a.num, b.den),
          den: mulSimple(a.den, b.num),
        };
      }
      case 'neg': {
        const a = toPair(node.arg);
        return { num: { kind: 'neg', arg: a.num }, den: a.den };
      }
      case 'mul': {
        let num: Expr = { kind: 'num', value: 1, exact: { num: 1n, den: 1n } };
        let den: Expr = { kind: 'num', value: 1, exact: { num: 1n, den: 1n } };
        for (const f of node.factors) {
          const p = toPair(f);
          num = mulSimple(num, p.num);
          den = mulSimple(den, p.den);
        }
        return { num, den };
      }
      case 'add': {
        let num: Expr = { kind: 'num', value: 0, exact: { num: 0n, den: 1n } };
        let den: Expr = { kind: 'num', value: 1, exact: { num: 1n, den: 1n } };
        for (let i = 0; i < node.terms.length; i += 1) {
          const p = toPair(node.terms[i]);
          if (i === 0) {
            num = p.num;
            den = p.den;
          } else if (renderExpr(den) === renderExpr(p.den)) {
            num = { kind: 'add', terms: [num, p.num] };
          } else {
            num = {
              kind: 'add',
              terms: [mulSimple(num, p.den), mulSimple(p.num, den)],
            };
            den = mulSimple(den, p.den);
          }
        }
        return { num, den };
      }
      case 'pow': {
        const e = extractInteger(node.exp);
        if (e !== null && e < 0) {
          const posExp: Expr = { kind: 'num', value: -e, exact: { num: BigInt(-e), den: 1n } };
          return {
            num: { kind: 'num', value: 1, exact: { num: 1n, den: 1n } },
            den: e === -1 ? node.base : { kind: 'pow', base: node.base, exp: posExp },
          };
        }
        return { num: node, den: { kind: 'num', value: 1, exact: { num: 1n, den: 1n } } };
      }
      default:
        return { num: node, den: { kind: 'num', value: 1, exact: { num: 1n, den: 1n } } };
    }
  }

  function mulSimple(a: Expr, b: Expr): Expr {
    if (a.kind === 'num' && a.exact?.num === 1n && a.exact.den === 1n) return b;
    if (b.kind === 'num' && b.exact?.num === 1n && b.exact.den === 1n) return a;
    return { kind: 'mul', factors: [a, b] };
  }

  const pair = toPair(ast);
  return [renderExpr(pair.num), renderExpr(pair.den)];
}

// =============================================================================
// Exact-Q Partial Fraction Decomposition (Any Multiplicity, Any Degree over Q)
// =============================================================================

function trimRatPoly(p: BigRat[]): BigRat[] {
  let n = p.length;
  while (n > 0 && p[n - 1].num === 0n) n -= 1;
  return p.slice(0, n);
}

/** Exact-Q polynomial long division `numer = quotient * denom + remainder`. */
function ratPolyDivMod(
  numer: readonly BigRat[],
  denom: readonly BigRat[]
): { quotient: BigRat[]; remainder: BigRat[] } {
  const d = trimRatPoly([...denom]);
  if (d.length === 0) throw new RangeError('Division by zero polynomial');
  const db = d.length - 1;
  const lb = d[db];
  let rem = trimRatPoly([...numer]);
  const dq = rem.length - 1 - db;
  const quotient: BigRat[] = new Array<BigRat>(Math.max(dq + 1, 0)).fill({ num: 0n, den: 1n });
  while (rem.length > 0 && rem.length - 1 >= db) {
    const dr = rem.length - 1;
    const shift = dr - db;
    const coeff = bigRatDiv(rem[dr], lb);
    quotient[shift] = coeff;
    const next = rem.slice();
    for (let i = 0; i <= db; i += 1) {
      next[shift + i] = bigRatSub(next[shift + i], bigRatMul(coeff, d[i]));
    }
    rem = trimRatPoly(next);
  }
  return { quotient: trimRatPoly(quotient), remainder: rem };
}

/** Solve `matrix * x = rhs` exactly over Q via Gauss-Jordan elimination. */
function solveLinearRat(matrix: readonly BigRat[][], rhs: readonly BigRat[]): BigRat[] {
  const n = rhs.length;
  const rows: BigRat[][] = matrix.map((row, r) => [...row, rhs[r]]);
  for (let col = 0; col < n; col += 1) {
    let pivotRow = -1;
    for (let r = col; r < n; r += 1) {
      if (rows[r][col].num !== 0n) {
        pivotRow = r;
        break;
      }
    }
    if (pivotRow === -1) {
      throw new NumericError({
        reason: 'singular',
        fn: 'partialFractions',
        message: 'partialFractions: singular linear system',
      });
    }
    if (pivotRow !== col) {
      const tmp = rows[col];
      rows[col] = rows[pivotRow];
      rows[pivotRow] = tmp;
    }
    const pivot = rows[col][col];
    rows[col] = rows[col].map((v) => bigRatDiv(v, pivot));
    for (let r = 0; r < n; r += 1) {
      if (r === col) continue;
      const factor = rows[r][col];
      if (factor.num === 0n) continue;
      const pivotVals = rows[col];
      rows[r] = rows[r].map((v, c) => bigRatSub(v, bigRatMul(factor, pivotVals[c])));
    }
  }
  return rows.map((row) => row[n]);
}

/** Render an ascending `BigRat[]` polynomial in descending degree order. */
function renderRatPoly(coeffs: readonly BigRat[], v: string): string {
  const trimmed = trimRatPoly([...coeffs]);
  if (trimmed.length === 0) return '0';
  const parts: string[] = [];
  for (let i = trimmed.length - 1; i >= 0; i -= 1) {
    const c = trimmed[i];
    if (c.num === 0n) continue;
    const neg = c.num < 0n;
    const absC: BigRat = neg ? { num: -c.num, den: c.den } : c;
    let term: string;
    if (i === 0) {
      term = formatBigRat(absC);
    } else {
      const varPart = i === 1 ? v : `${v}^${i}`;
      if (absC.num === 1n && absC.den === 1n) {
        term = varPart;
      } else if (absC.den === 1n) {
        term = `${absC.num.toString()}*${varPart}`;
      } else if (absC.num === 1n) {
        term = `${varPart}/${absC.den.toString()}`;
      } else {
        term = `${absC.num.toString()}*${varPart}/${absC.den.toString()}`;
      }
    }
    if (parts.length === 0) {
      parts.push(neg ? `-${term}` : term);
    } else {
      parts.push(neg ? `- ${term}` : `+ ${term}`);
    }
  }
  return parts.join(' ');
}

function renderIntPolyBare(poly: IntPoly, v: string): string {
  return renderDescendingUnivariate(
    poly.length,
    (i) => {
      const c = poly[i];
      const abs = c < 0n ? -c : c;
      return {
        zero: c === 0n,
        negative: c < 0n,
        absText: abs.toString(),
        absIsOne: abs === 1n,
      };
    },
    v
  );
}

/** Render one non-zero partial fraction term `numer(v) / factor(v)^power` cleanly. */
function renderPFTerm(numer: readonly BigRat[], factor: IntPoly, power: number, v: string): string {
  // Compute LCM of numerator denominators to write `(A*x + B) / (L * (factor)^power)` cleanly
  let lcmDen = 1n;
  for (const r of numer) {
    const g = bigintGcd(lcmDen, r.den);
    lcmDen = (lcmDen / g) * r.den;
  }
  const intNumer: IntPoly = numer.map((r) => (r.num * lcmDen) / r.den);
  const trimmedNum = trimIntPoly(intNumer);
  if (trimmedNum.length === 0) return '0';

  const factorBare = renderIntPolyBare(factor, v);
  const isSingleVar = factor.length === 2 && factor[0] === 0n && factor[1] === 1n;
  const factorAtom = isSingleVar ? v : `(${factorBare})`;
  const powDen = power === 1 ? factorAtom : `${factorAtom}^${power}`;

  const isSingleConst = trimmedNum.length === 1;
  if (isSingleConst) {
    const c = trimmedNum[0];
    const denExpr = lcmDen === 1n ? powDen : `(${lcmDen.toString()}*${powDen})`;
    return `${c.toString()}/${denExpr}`;
  }

  // Multi-term numerator (e.g. over irreducible quadratic)
  const leadNeg = trimmedNum[trimmedNum.length - 1] < 0n;
  const posNumer = leadNeg ? trimmedNum.map((c) => -c) : trimmedNum;
  const numStr = `(${renderIntPolyBare(posNumer, v)})`;
  const denExpr = lcmDen === 1n ? powDen : `(${lcmDen.toString()}*${powDen})`;
  return leadNeg ? `-${numStr}/${denExpr}` : `${numStr}/${denExpr}`;
}

/**
 * Compute the exact partial-fraction decomposition of a univariate rational
 * expression over Q, supporting repeated linear factors, irreducible quadratics
 * (of any discriminant and multiplicity), higher-degree irreducible factors over Q,
 * non-monic denominators, and improper rational functions.
 *
 * @param expr - Univariate rational expression string
 * @param variable - Optional variable name (inferred if omitted)
 * @returns Exact partial-fraction decomposition structure
 * @throws TypeError if `expr` is not a string
 * @throws Error if `expr` is not a univariate rational function in `variable`
 */
export function exactPartialFractions(
  expr: string,
  variable?: string
): PartialFractionDecomposition {
  if (typeof expr !== 'string') {
    throw new TypeError(`partialFractions expects a string expression, got ${typeof expr}`);
  }
  const ast = parseExpr(expr);
  const vars = exprVars(ast);
  const v = variable ?? (vars.length === 1 ? vars[0] : (vars[0] ?? 'x'));
  if (vars.length > 1 || (vars.length === 1 && vars[0] !== v)) {
    throw new Error(
      `partialFractions: expression must be a univariate rational function in '${v}'`
    );
  }

  const mr = exprToMultiRat(ast, [v]);
  if (mr === null) {
    throw new Error(`partialFractions: '${expr}' is not a rational function of '${v}'`);
  }
  const reduced = reduceMultiRat(mr);
  const N = mpToIntPoly(reduced.num);
  const D = mpToIntPoly(reduced.den);

  if (D.length === 0) {
    throw new RangeError('partialFractions: division by zero');
  }

  // Exact-Q long division: N/D = Q + R/D with deg(R) < deg(D)
  const { quotient, remainder } = ratPolyDivMod(
    N.map((c) => bigRat(c, 1n)),
    D.map((c) => bigRat(c, 1n))
  );
  const polyText = renderRatPoly(quotient, v);

  if (intPolyDeg(D) <= 0 || remainder.length === 0) {
    return {
      variable: v,
      polynomialPart: quotient,
      polynomialText: polyText,
      terms: [],
      text: polyText,
    };
  }

  // Factor denominator D = constant * prod(q_i^m_i)
  const fact = factorUnivariateZ(D);
  const denConst = fact.constant;
  const factors = fact.factors;

  // Divide remainder by denConst so we decompose (R / denConst) / prod(q_i^m_i)
  const scaledRem: BigRat[] = remainder.map((r) => bigRatDiv(r, bigRat(denConst, 1n)));

  // Precompute q_i^p for p = 0..m_i and products of other factors
  const factorPowers: IntPoly[][] = factors.map((f) => {
    const powers: IntPoly[] = [[1n]];
    let acc: IntPoly = [1n];
    for (let p = 1; p <= f.mult; p += 1) {
      acc = mulIntPoly(acc, f.poly);
      powers.push(acc);
    }
    return powers;
  });

  const othersProduct: IntPoly[] = factors.map((_f, fi) => {
    let acc: IntPoly = [1n];
    for (let fj = 0; fj < factors.length; fj += 1) {
      if (fj === fi) continue;
      acc = mulIntPoly(acc, factorPowers[fj][factors[fj].mult]);
    }
    return acc;
  });

  const degOf = (fi: number): number => trimIntPoly(factors[fi].poly).length - 1;
  const unknowns: Array<{ fi: number; k: number; j: number }> = [];
  for (let fi = 0; fi < factors.length; fi += 1) {
    const di = degOf(fi);
    for (let k = 1; k <= factors[fi].mult; k += 1) {
      for (let j = 0; j < di; j += 1) {
        unknowns.push({ fi, k, j });
      }
    }
  }
  const n = unknowns.length;

  const columns: BigRat[][] = unknowns.map(({ fi, k, j }) => {
    const remPow = factors[fi].mult - k;
    const coPoly = mulIntPoly(othersProduct[fi], factorPowers[fi][remPow]);
    const col: BigRat[] = new Array<BigRat>(n).fill({ num: 0n, den: 1n });
    for (let i = 0; i < coPoly.length; i += 1) {
      const row = i + j;
      if (row < n) col[row] = bigRat(coPoly[i], 1n);
    }
    return col;
  });

  const matrix: BigRat[][] = [];
  for (let r = 0; r < n; r += 1) {
    matrix.push(columns.map((col) => col[r]));
  }
  const rhs: BigRat[] = new Array<BigRat>(n)
    .fill({ num: 0n, den: 1n })
    .map((_, idx) => (idx < scaledRem.length ? scaledRem[idx] : { num: 0n, den: 1n }));

  const solution = n === 0 ? [] : solveLinearRat(matrix, rhs);

  const terms: PartialFractionTerm[] = [];
  let idx = 0;
  for (let fi = 0; fi < factors.length; fi += 1) {
    const di = degOf(fi);
    for (let k = 1; k <= factors[fi].mult; k += 1) {
      const numer: BigRat[] = [];
      for (let j = 0; j < di; j += 1) {
        numer.push(solution[idx]);
        idx += 1;
      }
      if (numer.some((r) => r.num !== 0n)) {
        const text = renderPFTerm(numer, factors[fi].poly, k, v);
        terms.push({
          factor: factors[fi].poly.slice(),
          power: k,
          numer,
          text,
        });
      }
    }
  }

  const pieces: string[] = [];
  if (quotient.length > 0) pieces.push(polyText);
  for (const t of terms) pieces.push(t.text);

  let fullText = '0';
  if (pieces.length > 0) {
    fullText = pieces[0];
    for (let i = 1; i < pieces.length; i += 1) {
      const p = pieces[i];
      fullText += p.startsWith('-') ? ` - ${p.slice(1)}` : ` + ${p}`;
    }
  }

  return {
    variable: v,
    polynomialPart: quotient,
    polynomialText: polyText,
    terms,
    text: fullText,
  };
}

// =============================================================================
// Polynomial Divisor Enumeration (Row 11: MATLAB `divisors(poly)`)
// =============================================================================

/** Positive integer divisors of a nonzero bigint, sorted ascending. */
function positiveBigintDivisors(n: bigint): bigint[] {
  const absN = n < 0n ? -n : n;
  if (absN === 0n) throw new Error('divisors: zero has infinitely many divisors');
  const small: bigint[] = [];
  const large: bigint[] = [];
  for (let d = 1n; d * d <= absN; d += 1n) {
    if (absN % d === 0n) {
      small.push(d);
      if (d !== absN / d) large.push(absN / d);
    }
  }
  return small.concat(large.reverse());
}

/**
 * Enumerate all polynomial (and integer content) divisors of an integer
 * polynomial expression string (univariate or multivariate), sorted by total
 * degree ascending and then canonically.
 *
 * Matches MATLAB `divisors(p)` (e.g., `divisors('x^2 - 1')` -> `['1', 'x - 1', 'x + 1', 'x^2 - 1']`).
 *
 * @param expr - Polynomial expression string
 * @param variable - Optional primary variable name
 * @returns Sorted array of divisor expression strings
 */
export function polynomialDivisors(expr: string, variable?: string): string[] {
  if (typeof expr !== 'string') {
    throw new TypeError(`divisors expects a number, bigint, Fraction, or polynomial string`);
  }
  const ast = parseExpr(expr);
  const vars =
    variable !== undefined
      ? [variable, ...exprVars(ast).filter((w) => w !== variable)]
      : exprVars(ast);

  const mr = exprToMultiRat(ast, vars);
  if (mr === null) {
    throw new Error(`divisors: '${expr}' is not an integer polynomial`);
  }
  const reduced = reduceMultiRat(mr);
  const denConst = isConstantMP(reduced.den);
  if (denConst !== 1n) {
    throw new Error(`divisors: '${expr}' is not an integer polynomial`);
  }
  if (isZeroMP(reduced.num)) {
    throw new Error('divisors: zero polynomial has infinitely many divisors');
  }

  // Pure integer constant
  const cVal = isConstantMP(reduced.num);
  if (cVal !== null) {
    return positiveBigintDivisors(cVal).map((d) => d.toString());
  }

  // Factor into constant * prod(factor_i^mult_i)
  let constant: bigint;
  let factors: Array<{ poly: MultiPoly; mult: number }>;

  if (vars.length === 1) {
    const fact = factorUnivariateZ(mpToIntPoly(reduced.num));
    constant = fact.constant;
    factors = fact.factors.map((f) => ({
      poly: intPolyToMP(f.poly, vars[0]),
      mult: f.mult,
    }));
  } else {
    const fact = factorMultivariateKronecker(reduced.num);
    if (fact === null) {
      constant = integerContentMP(reduced.num);
      factors = [{ poly: primitivePartMP(reduced.num), mult: 1 }];
    } else {
      constant = fact.constant;
      factors = fact.factors;
    }
  }

  const intDivs = positiveBigintDivisors(constant);
  // Cartesian product over exponents 0..mult_i
  let polyDivs: MultiPoly[] = [constMP(vars, 1n)];
  for (const { poly, mult } of factors) {
    const next: MultiPoly[] = [];
    for (const acc of polyDivs) {
      let cur = acc;
      next.push(cur);
      for (let m = 1; m <= mult; m += 1) {
        cur = mulMP(cur, poly);
        next.push(cur);
      }
    }
    polyDivs = next;
  }

  // Multiply by positive integer content divisors
  const allDivs: MultiPoly[] = [];
  for (const p of polyDivs) {
    for (const d of intDivs) {
      allDivs.push(scaleMP(p, d));
    }
  }

  // Sort by total degree ascending, then leading monomial, then string
  allDivs.sort((a, b) => {
    const da = totalDegree(a);
    const db = totalDegree(b);
    if (da !== db) return da - db;
    const la = leadingTerm(a);
    const lb = leadingTerm(b);
    if (la !== null && lb !== null) {
      const cmp = canonicalCompare(lb.exps, la.exps);
      if (cmp !== 0) return cmp;
      if (la.coeff !== lb.coeff) return la.coeff < lb.coeff ? -1 : 1;
    }
    return renderMultiPoly(a).localeCompare(renderMultiPoly(b));
  });

  // Deduplicate rendered strings
  const seen = new Set<string>();
  const out: string[] = [];
  for (const d of allDivs) {
    const s = renderMultiPoly(d);
    if (!seen.has(s)) {
      seen.add(s);
      out.push(s);
    }
  }
  return out;
}

// Re-export exactDivideIntPoly reference check helper for callers if needed
export { exactDivideIntPoly };
