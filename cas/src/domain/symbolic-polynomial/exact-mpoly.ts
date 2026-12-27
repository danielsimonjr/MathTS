/**
 * Exact BigInt-rational multivariate polynomial ring `Q[v_0, ..., v_{k-1}]`
 * and integer polynomial ring `Z[v_0, ..., v_{k-1}]`.
 *
 * Powers exact symbolic `Resultant`, `Discriminant`, `PolynomialGCD`,
 * `Decompose`, `Factor` (Trager norm over extensions), and exact Bareiss
 * symbolic matrix determinants without floating-point drift.
 *
 * @packageDocumentation
 */

import { polyFromExpression, type Poly } from '../../../../functions/src/typed/polynomial/ideal.js';
import {
  polyGcdZ,
  primitivePart,
  type IntPoly,
} from '../../../../functions/src/typed/factorization/integer-poly.js';
import { abstractCalls, variables } from '../../../../functions/src/typed/algebra/expressions.js';

/** Exact reduced rational `n / d` (`d > 0n`). */
export interface ExactRat {
  readonly n: bigint;
  readonly d: bigint;
}

/** Exact multivariate polynomial over `Q`: exponent-key -> `{ powers, coeff }`. */
export interface MPoly {
  readonly vars: readonly string[];
  readonly terms: ReadonlyArray<{ readonly powers: readonly number[]; readonly coeff: ExactRat }>;
}

export const MPOLY_RAT_ZERO: ExactRat = { n: 0n, d: 1n };
export const RAT_ONE: ExactRat = { n: 1n, d: 1n };
export const RAT_NEG_ONE: ExactRat = { n: -1n, d: 1n };

/** Non-negative BigInt GCD. */
export function absBigInt(a: bigint): bigint {
  return a < 0n ? -a : a;
}

/** Exact GCD of two BigInts (always non-negative). */
export function gcdBig(a: bigint, b: bigint): bigint {
  let x = absBigInt(a);
  let y = absBigInt(b);
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x;
}

/** Exact LCM of two positive BigInts. */
export function lcmBig(a: bigint, b: bigint): bigint {
  if (a === 0n || b === 0n) return 0n;
  return (absBigInt(a) / gcdBig(a, b)) * absBigInt(b);
}

/** Construct a reduced exact rational `n / d`. */
export function makeRat(n: bigint, d: bigint = 1n): ExactRat {
  if (d === 0n) throw new RangeError('Division by zero in exact rational arithmetic');
  if (n === 0n) return MPOLY_RAT_ZERO;
  let num = n;
  let den = d;
  if (den < 0n) {
    num = -num;
    den = -den;
  }
  const g = gcdBig(num, den);
  return { n: num / g, d: den / g };
}

/** Convert a finite JS number to an exact `ExactRat` via continued fractions. */
export function floatToRat(x: number): ExactRat {
  if (!Number.isFinite(x)) {
    throw new RangeError(`Expected finite number for exact polynomial coefficient, got ${x}`);
  }
  if (Number.isSafeInteger(x)) return makeRat(BigInt(x), 1n);
  const sign = x < 0 ? -1n : 1n;
  const ax = Math.abs(x);
  const maxDen = 1_000_000n;
  let p0 = 0n;
  let q0 = 1n;
  let p1 = 1n;
  let q1 = 0n;
  let rem = ax;
  for (let i = 0; i < 40; i++) {
    const a = BigInt(Math.floor(rem));
    const p2 = a * p1 + p0;
    const q2 = a * q1 + q0;
    if (q2 > maxDen) break;
    p0 = p1;
    q0 = q1;
    p1 = p2;
    q1 = q2;
    if (Math.abs(ax - Number(p1) / Number(q1)) <= 1e-12 * Math.max(1, ax)) {
      return makeRat(sign * p1, q1);
    }
    const frac = rem - Number(a);
    if (frac === 0) break;
    rem = 1 / frac;
  }
  const scaled = Math.round(ax * 1e12);
  return makeRat(sign * BigInt(scaled), 1_000_000_000_000n);
}

/** Add two exact rationals `a + b`. */
export function mpolyRatAdd(a: ExactRat, b: ExactRat): ExactRat {
  if (a.n === 0n) return b;
  if (b.n === 0n) return a;
  return makeRat(a.n * b.d + b.n * a.d, a.d * b.d);
}

/** Subtract two exact rationals `a - b`. */
export function mpolyRatSub(a: ExactRat, b: ExactRat): ExactRat {
  if (b.n === 0n) return a;
  if (a.n === 0n) return { n: -b.n, d: b.d };
  return makeRat(a.n * b.d - b.n * a.d, a.d * b.d);
}

/** Multiply two exact rationals `a * b`. */
export function mpolyRatMul(a: ExactRat, b: ExactRat): ExactRat {
  if (a.n === 0n || b.n === 0n) return MPOLY_RAT_ZERO;
  return makeRat(a.n * b.n, a.d * b.d);
}

/** Divide two exact rationals `a / b`. */
export function mpolyRatDiv(a: ExactRat, b: ExactRat): ExactRat {
  if (b.n === 0n) throw new RangeError('Division by zero in exact rational arithmetic');
  if (a.n === 0n) return MPOLY_RAT_ZERO;
  return makeRat(a.n * b.d, a.d * b.n);
}

/** Negate an exact rational `-a`. */
export function ratNeg(a: ExactRat): ExactRat {
  return a.n === 0n ? MPOLY_RAT_ZERO : { n: -a.n, d: a.d };
}

/** Raise an exact rational `a` to integer power `e`. */
export function ratPow(a: ExactRat, e: number): ExactRat {
  if (e === 0) return RAT_ONE;
  if (e < 0) return ratPow(mpolyRatDiv(RAT_ONE, a), -e);
  let base = a;
  let acc = RAT_ONE;
  let k = e;
  while (k > 0) {
    if ((k & 1) === 1) acc = mpolyRatMul(acc, base);
    base = mpolyRatMul(base, base);
    k >>= 1;
  }
  return acc;
}

/** Lexicographic compare on exponent vectors (positive when `a > b`). */
function cmpLex(a: readonly number[], b: readonly number[]): number {
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return 0;
}

/** Normalize raw terms into a canonical lex-descending `MPoly` with no zero terms. */
export function makeMPoly(
  vars: readonly string[],
  rawTerms: ReadonlyArray<{ readonly powers: readonly number[]; readonly coeff: ExactRat }>
): MPoly {
  const byKey = new Map<string, { powers: number[]; coeff: ExactRat }>();
  for (const t of rawTerms) {
    if (t.coeff.n === 0n) continue;
    const key = t.powers.join(',');
    const prev = byKey.get(key);
    if (prev) {
      prev.coeff = mpolyRatAdd(prev.coeff, t.coeff);
    } else {
      byKey.set(key, { powers: [...t.powers], coeff: t.coeff });
    }
  }
  const terms: Array<{ powers: number[]; coeff: ExactRat }> = [];
  for (const entry of byKey.values()) {
    if (entry.coeff.n !== 0n) terms.push(entry);
  }
  terms.sort((a, b) => cmpLex(b.powers, a.powers));
  return { vars: [...vars], terms };
}

/** Construct the zero polynomial over `vars`. */
export function mpolyZero(vars: readonly string[]): MPoly {
  return { vars: [...vars], terms: [] };
}

/** Construct a constant polynomial `c` over `vars`. */
export function mpolyConst(vars: readonly string[], c: ExactRat): MPoly {
  if (c.n === 0n) return mpolyZero(vars);
  return { vars: [...vars], terms: [{ powers: new Array<number>(vars.length).fill(0), coeff: c }] };
}

/** Construct a single variable polynomial `vars[varIndex]`. */
export function mpolyVar(vars: readonly string[], varIndex: number): MPoly {
  const powers = new Array<number>(vars.length).fill(0);
  powers[varIndex] = 1;
  return { vars: [...vars], terms: [{ powers, coeff: RAT_ONE }] };
}

/** Test whether `p` is the zero polynomial. */
export function mpolyIsZero(p: MPoly): boolean {
  return p.terms.length === 0;
}

/** Test whether `p` is a constant polynomial (including zero). */
export function mpolyIsConst(p: MPoly): boolean {
  return p.terms.length === 0 || (p.terms.length === 1 && p.terms[0].powers.every((e) => e === 0));
}

/** Return the rational constant value of `p`, or `null` if `p` depends on a variable. */
export function mpolyConstValue(p: MPoly): ExactRat | null {
  if (p.terms.length === 0) return MPOLY_RAT_ZERO;
  if (p.terms.length === 1 && p.terms[0].powers.every((e) => e === 0)) return p.terms[0].coeff;
  return null;
}

/** Negate a multivariate polynomial `-p`. */
export function mpolyNeg(p: MPoly): MPoly {
  return {
    vars: p.vars,
    terms: p.terms.map((t) => ({ powers: t.powers, coeff: ratNeg(t.coeff) })),
  };
}

/** Multiply a multivariate polynomial `p` by rational scalar `c`. */
export function mpolyScale(p: MPoly, c: ExactRat): MPoly {
  if (c.n === 0n) return mpolyZero(p.vars);
  return {
    vars: p.vars,
    terms: p.terms.map((t) => ({ powers: t.powers, coeff: mpolyRatMul(t.coeff, c) })),
  };
}

/** Add two multivariate polynomials `a + b` over the same variable ring. */
export function mpolyAdd(a: MPoly, b: MPoly): MPoly {
  return makeMPoly(a.vars, [...a.terms, ...b.terms]);
}

/** Subtract two multivariate polynomials `a - b` over the same variable ring. */
export function mpolySub(a: MPoly, b: MPoly): MPoly {
  return makeMPoly(a.vars, [...a.terms, ...mpolyNeg(b).terms]);
}

/** Multiply two multivariate polynomials `a * b` over the same variable ring. */
export function mpolyMul(a: MPoly, b: MPoly): MPoly {
  if (a.terms.length === 0 || b.terms.length === 0) return mpolyZero(a.vars);
  const raw: Array<{ powers: number[]; coeff: ExactRat }> = [];
  for (const ta of a.terms) {
    for (const tb of b.terms) {
      const powers = new Array<number>(a.vars.length);
      for (let i = 0; i < a.vars.length; i++) powers[i] = ta.powers[i] + tb.powers[i];
      raw.push({ powers, coeff: mpolyRatMul(ta.coeff, tb.coeff) });
    }
  }
  return makeMPoly(a.vars, raw);
}

/** Raise a multivariate polynomial `a` to non-negative integer power `e`. */
export function mpolyPow(a: MPoly, e: number): MPoly {
  if (!Number.isInteger(e) || e < 0) {
    throw new RangeError(`mpolyPow: exponent must be a non-negative integer, got ${e}`);
  }
  let res = mpolyConst(a.vars, RAT_ONE);
  let base = a;
  let k = e;
  while (k > 0) {
    if ((k & 1) === 1) res = mpolyMul(res, base);
    k >>= 1;
    if (k > 0) base = mpolyMul(base, base);
  }
  return res;
}

/**
 * Exact division `a / b` in `Q[vars]`, or `null` when `b` does not divide `a` evenly.
 */
export function mpolyExactDiv(a: MPoly, b: MPoly): MPoly | null {
  if (b.terms.length === 0) throw new RangeError('mpolyExactDiv: division by zero polynomial');
  if (a.terms.length === 0) return mpolyZero(a.vars);
  const nVars = a.vars.length;
  const ltB = b.terms[0];
  let rem = a;
  const qTerms: Array<{ powers: number[]; coeff: ExactRat }> = [];
  let guard = 0;
  while (rem.terms.length > 0) {
    if (++guard > 50_000) return null;
    const ltR = rem.terms[0];
    const diffPow = new Array<number>(nVars);
    for (let i = 0; i < nVars; i++) {
      if (ltR.powers[i] < ltB.powers[i]) return null;
      diffPow[i] = ltR.powers[i] - ltB.powers[i];
    }
    const qCoeff = mpolyRatDiv(ltR.coeff, ltB.coeff);
    const qTerm = { powers: diffPow, coeff: qCoeff };
    qTerms.push(qTerm);
    const prod = mpolyMul({ vars: a.vars, terms: [qTerm] }, b);
    rem = mpolySub(rem, prod);
  }
  return makeMPoly(a.vars, qTerms);
}

/**
 * Exact parser from expression string to `MPoly` over `vars` using exact
 * BigInt rational arithmetic (never rounds integer/fraction coefficients).
 */
export function parseExactMPoly(expr: string, vars: readonly string[]): MPoly {
  const nVars = vars.length;
  const varMap = new Map<string, number>();
  for (let i = 0; i < vars.length; i++) varMap.set(vars[i], i);
  let pos = 0;

  const skipWs = (): void => {
    while (pos < expr.length && /\s/.test(expr[pos])) pos++;
  };
  const peek = (): string => {
    skipWs();
    return expr[pos] ?? '';
  };
  function fail(msg: string): never {
    throw new Error(`polynomial parse: ${msg} (at position ${pos} in '${expr}')`);
  }

  function parseNumberRat(): ExactRat {
    skipWs();
    const m = /^\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/.exec(expr.slice(pos));
    if (!m) return fail('expected number');
    pos += m[0].length;
    const tok = m[0];
    if (/^\d+$/.test(tok)) return makeRat(BigInt(tok), 1n);
    if (/^\d+\.\d+$/.test(tok)) {
      const [intPart, fracPart] = tok.split('.');
      const den = 10n ** BigInt(fracPart.length);
      return makeRat(BigInt(intPart + fracPart), den);
    }
    return floatToRat(Number(tok));
  }

  function parseAtom(): MPoly {
    const c = peek();
    if (c === '(') {
      pos++;
      const inner = parseExpr();
      if (peek() !== ')') fail("expected ')'");
      pos++;
      return inner;
    }
    if (/[0-9.]/.test(c)) return mpolyConst(vars, parseNumberRat());
    const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(expr.slice(pos));
    if (m) {
      pos += m[0].length;
      const idx = varMap.get(m[0]);
      if (idx === undefined) fail(`unknown symbol '${m[0]}'`);
      return mpolyVar(vars, idx);
    }
    return fail(`unexpected character '${c}'`);
  }

  function parseFactor(): MPoly {
    let sign = 1;
    while (peek() === '+' || peek() === '-') {
      if (expr[pos] === '-') sign = -sign;
      pos++;
    }
    let base = parseAtom();
    if (peek() === '^') {
      pos++;
      let e: number;
      if (peek() === '(') {
        pos++;
        const innerVal = mpolyConstValue(parseExpr());
        if (peek() !== ')') fail("expected ')' after exponent");
        pos++;
        if (innerVal === null || innerVal.d !== 1n) {
          fail('exponent must be an integer constant');
        }
        e = Number(innerVal.n);
      } else {
        const expRat = parseNumberRat();
        if (expRat.d !== 1n) fail('exponent must be an integer constant');
        e = Number(expRat.n);
      }
      if (!Number.isInteger(e) || e < 0) fail('exponent must be a non-negative integer');
      if (e > 500) throw new RangeError(`polynomial exponent ${e} exceeds limit 500`);
      base = mpolyPow(base, e);
    }
    return sign === 1 ? base : mpolyNeg(base);
  }

  function parseTerm(): MPoly {
    let p = parseFactor();
    for (;;) {
      const c = peek();
      if (c === '*') {
        pos++;
        p = mpolyMul(p, parseFactor());
      } else if (c === '/') {
        pos++;
        const denom = mpolyConstValue(parseFactor());
        if (denom === null || denom.n === 0n) {
          fail('division only by a nonzero numeric constant');
        }
        p = mpolyScale(p, mpolyRatDiv(RAT_ONE, denom));
      } else {
        break;
      }
    }
    return p;
  }

  function parseExpr(): MPoly {
    let p = parseTerm();
    for (;;) {
      const c = peek();
      if (c === '+') {
        pos++;
        p = mpolyAdd(p, parseTerm());
      } else if (c === '-') {
        pos++;
        p = mpolySub(p, parseTerm());
      } else {
        break;
      }
    }
    return p;
  }

  const out = parseExpr();
  skipWs();
  if (pos !== expr.length) fail(`unexpected trailing input '${expr.slice(pos)}'`);
  void nVars;
  return out;
}

/**
 * Format an exact `MPoly` into canonical descending-lex MathTS expression text.
 */
export function formatMPoly(p: MPoly): string {
  if (p.terms.length === 0) return '0';
  const rendered: Array<{ neg: boolean; body: string }> = [];
  for (const t of p.terms) {
    const neg = t.coeff.n < 0n;
    const absN = neg ? -t.coeff.n : t.coeff.n;
    const d = t.coeff.d;
    const varParts: string[] = [];
    for (let i = 0; i < p.vars.length; i++) {
      const e = t.powers[i];
      if (e === 1) varParts.push(p.vars[i]);
      else if (e > 1) varParts.push(`${p.vars[i]}^${e}`);
    }
    const mon = varParts.join('*');
    let body: string;
    if (mon === '') {
      body = d === 1n ? absN.toString() : `${absN.toString()}/${d.toString()}`;
    } else if (absN === 1n) {
      body = d === 1n ? mon : `${mon}/${d.toString()}`;
    } else {
      body = d === 1n ? `${absN.toString()}*${mon}` : `${absN.toString()}*${mon}/${d.toString()}`;
    }
    rendered.push({ neg, body });
  }
  return rendered
    .map((item, idx) => {
      if (idx === 0) return item.neg ? `-${item.body}` : item.body;
      return item.neg ? ` - ${item.body}` : ` + ${item.body}`;
    })
    .join('');
}

/**
 * Abstract function calls that do NOT contain `excludeVar` (or all constant
 * calls when `excludeVar` is undefined) into synthetic variable placeholders
 * so polynomial extraction treats `sin(a)` as a symbolic parameter in `x`.
 */
export function abstractParameters(
  expr: string,
  excludeVar?: string
): { text: string; atoms: Map<string, string>; placeholder: RegExp } {
  if (excludeVar === undefined) return abstractCalls(expr, false);
  let prefix = '__p';
  while (expr.includes(prefix)) prefix += '_';
  const atoms = new Map<string, string>();
  const known = new Map<string, string>();
  const place = (source: string): string => {
    let name = known.get(source);
    if (name === undefined) {
      name = `${prefix}${atoms.size}__`;
      known.set(source, name);
      atoms.set(name, source);
    }
    return name;
  };
  let text = '';
  let i = 0;
  while (i < expr.length) {
    const word = /^[A-Za-z_]\w*/.exec(expr.slice(i));
    if (!word || (i > 0 && /[\w.]/.test(expr[i - 1]))) {
      text += expr[i++];
      continue;
    }
    const end = i + word[0].length;
    let after = end;
    while (after < expr.length && expr[after] === ' ') after++;
    if (expr[after] === '(') {
      let depth = 0;
      let close = after;
      for (; close < expr.length; close++) {
        if (expr[close] === '(') depth++;
        else if (expr[close] === ')' && --depth === 0) break;
      }
      if (close < expr.length) {
        const call = expr
          .slice(i, close + 1)
          .replace(/\s+/g, ' ')
          .replace(/ ?([(),]) ?/g, '$1');
        const callVars = variables(call);
        if (!callVars.includes(excludeVar)) {
          text += place(call);
          i = close + 1;
          continue;
        }
      }
    } else if ((word[0] === 'pi' || word[0] === 'e' || word[0] === 'i') && word[0] !== excludeVar) {
      text += place(word[0]);
      i = end;
      continue;
    }
    text += word[0];
    i = end;
  }
  return { text, atoms, placeholder: new RegExp(`${prefix}\\d+__`, 'g') };
}

/** Restore placeholder names back to original source atoms. */
export function restoreParameters(
  text: string,
  atoms: Map<string, string>,
  placeholder: RegExp
): string {
  if (atoms.size === 0) return text;
  return text.replace(placeholder, (name) => atoms.get(name) ?? name);
}

/**
 * Exact fraction-free Bareiss determinant of a square matrix of `MPoly` entries.
 * Works over `Q[vars]` with zero division-by-zero blowup (pivots on any nonzero entry).
 */
export function mpolyDet(matrix: readonly (readonly MPoly[])[], vars: readonly string[]): MPoly {
  const n = matrix.length;
  if (n === 0) return mpolyConst(vars, RAT_ONE);
  if (n === 1) return matrix[0][0];
  if (n === 2) {
    return mpolySub(mpolyMul(matrix[0][0], matrix[1][1]), mpolyMul(matrix[0][1], matrix[1][0]));
  }
  // Clone mutable working copy
  const M: MPoly[][] = matrix.map((row) => [...row]);
  let sign = 1;
  let prevPivot = mpolyConst(vars, RAT_ONE);

  for (let k = 0; k < n - 1; k++) {
    let pivotRow = -1;
    for (let i = k; i < n; i++) {
      if (!mpolyIsZero(M[i][k])) {
        pivotRow = i;
        break;
      }
    }
    if (pivotRow === -1) return mpolyZero(vars);
    if (pivotRow !== k) {
      [M[k], M[pivotRow]] = [M[pivotRow], M[k]];
      sign = -sign;
    }
    const pivot = M[k][k];
    for (let i = k + 1; i < n; i++) {
      for (let j = k + 1; j < n; j++) {
        const num = mpolySub(mpolyMul(pivot, M[i][j]), mpolyMul(M[i][k], M[k][j]));
        if (k === 0) {
          M[i][j] = num;
        } else {
          const divided = mpolyExactDiv(num, prevPivot);
          if (divided === null) {
            // Bareiss identity guarantees exact divisibility over integral domains;
            // fall back to cofactor expansion if a degenerate edge case occurs.
            return cofactorDet(matrix, vars);
          }
          M[i][j] = divided;
        }
      }
      M[i][k] = mpolyZero(vars);
    }
    prevPivot = pivot;
  }

  const res = M[n - 1][n - 1];
  return sign === 1 ? res : mpolyNeg(res);
}

function cofactorDet(matrix: readonly (readonly MPoly[])[], vars: readonly string[]): MPoly {
  const n = matrix.length;
  if (n === 0) return mpolyConst(vars, RAT_ONE);
  if (n === 1) return matrix[0][0];
  if (n === 2) {
    return mpolySub(mpolyMul(matrix[0][0], matrix[1][1]), mpolyMul(matrix[0][1], matrix[1][0]));
  }
  let acc = mpolyZero(vars);
  for (let j = 0; j < n; j++) {
    const entry = matrix[0][j];
    if (mpolyIsZero(entry)) continue;
    const sub: MPoly[][] = [];
    for (let r = 1; r < n; r++) {
      const row: MPoly[] = [];
      for (let c = 0; c < n; c++) if (c !== j) row.push(matrix[r][c]);
      sub.push(row);
    }
    const minor = mpolyMul(entry, cofactorDet(sub, vars));
    acc = j % 2 === 0 ? mpolyAdd(acc, minor) : mpolySub(acc, minor);
  }
  return acc;
}

// =============================================================================
// Exact Multivariate Polynomial GCD over Z[v_0, ..., v_{k-1}]
// =============================================================================

/** Clear denominators of an `MPoly` to get an integer-coefficient `MPoly` + its common denominator. */
export function clearDenominators(p: MPoly): { poly: MPoly; lcmDen: bigint } {
  let lcmDen = 1n;
  for (const t of p.terms) lcmDen = lcmBig(lcmDen, t.coeff.d);
  if (lcmDen === 1n) return { poly: p, lcmDen: 1n };
  return { poly: mpolyScale(p, makeRat(lcmDen, 1n)), lcmDen };
}

/** Integer content (positive GCD of integer numerators) of an integer-coefficient `MPoly`. */
function integerContent(p: MPoly): bigint {
  let g = 0n;
  for (const t of p.terms) {
    g = gcdBig(g, t.coeff.n);
    if (g === 1n) return 1n;
  }
  return g;
}

/** View `p` in `Q[v_0, ..., v_{k-1}]` as ascending array of `MPoly` coefficients in `Q[v_1, ..., v_{k-1}]`. */
function splitLeadVar(p: MPoly): MPoly[] {
  const restVars = p.vars.slice(1);
  if (p.terms.length === 0) return [];
  let maxDeg = 0;
  for (const t of p.terms) if (t.powers[0] > maxDeg) maxDeg = t.powers[0];
  const buckets: Array<Array<{ powers: number[]; coeff: ExactRat }>> = Array.from(
    { length: maxDeg + 1 },
    () => []
  );
  for (const t of p.terms) {
    buckets[t.powers[0]].push({ powers: t.powers.slice(1), coeff: t.coeff });
  }
  return buckets.map((terms) => makeMPoly(restVars, terms));
}

/** Reassemble ascending coefficients in `Q[restVars]` back into `Q[leadVar, ...restVars]`. */
function joinLeadVar(
  leadVar: string,
  restVars: readonly string[],
  coeffs: readonly MPoly[]
): MPoly {
  const vars = [leadVar, ...restVars];
  const terms: Array<{ powers: number[]; coeff: ExactRat }> = [];
  for (let k = 0; k < coeffs.length; k++) {
    for (const t of coeffs[k].terms) {
      terms.push({ powers: [k, ...t.powers], coeff: t.coeff });
    }
  }
  return makeMPoly(vars, terms);
}

function trimUniMPoly(coeffs: MPoly[]): MPoly[] {
  let end = coeffs.length - 1;
  while (end >= 0 && mpolyIsZero(coeffs[end])) end--;
  return coeffs.slice(0, end + 1);
}

/** Pseudo-remainder of `a` divided by `b` in `R[x]` where `R = Q[restVars]`. */
function pseudoRemainderUni(
  a: readonly MPoly[],
  b: readonly MPoly[],
  restVars: readonly string[]
): MPoly[] {
  let r = trimUniMPoly([...a]);
  const db = b.length - 1;
  if (db < 0) throw new RangeError('pseudoRemainderUni: division by zero');
  const lcB = b[db];
  while (r.length - 1 >= db && r.length > 0) {
    const dr = r.length - 1;
    const shift = dr - db;
    const lcR = r[dr];
    const next: MPoly[] = new Array(r.length);
    for (let i = 0; i < r.length; i++) {
      const scaled = mpolyMul(lcB, r[i]);
      const subIdx = i - shift;
      if (subIdx >= 0 && subIdx <= db) {
        next[i] = mpolySub(scaled, mpolyMul(lcR, b[subIdx]));
      } else {
        next[i] = scaled;
      }
    }
    r = trimUniMPoly(next);
  }
  void restVars;
  return r;
}

/** Normalize sign so the leading term (lex) has positive coefficient. */
function positiveLead(p: MPoly): MPoly {
  if (p.terms.length === 0) return p;
  return p.terms[0].coeff.n < 0n ? mpolyNeg(p) : p;
}

/**
 * Exact GCD of two multivariate integer/rational polynomials over `Z[vars]`
 * (preserving integer content GCD when both inputs have integer coefficients,
 * matching Mathematica `PolynomialGCD` and SymPy `gcd`).
 */
export function mpolyGcd(aIn: MPoly, bIn: MPoly): MPoly {
  if (mpolyIsZero(aIn)) return positiveLead(bIn);
  if (mpolyIsZero(bIn)) return positiveLead(aIn);

  const bothInt =
    aIn.terms.every((t) => t.coeff.d === 1n) && bIn.terms.every((t) => t.coeff.d === 1n);
  const { poly: aInt } = clearDenominators(aIn);
  const { poly: bInt } = clearDenominators(bIn);

  const rawGcd = mpolyGcdInt(aInt, bInt);
  if (!bothInt) {
    // Make monic over Q
    if (rawGcd.terms.length === 0) return rawGcd;
    return mpolyScale(rawGcd, mpolyRatDiv(RAT_ONE, rawGcd.terms[0].coeff));
  }
  return positiveLead(rawGcd);
}

function mpolyGcdInt(a: MPoly, b: MPoly): MPoly {
  if (mpolyIsZero(a)) return positiveLead(b);
  if (mpolyIsZero(b)) return positiveLead(a);
  const vars = a.vars;
  if (vars.length === 0) {
    const ga = a.terms[0].coeff.n;
    const gb = b.terms[0].coeff.n;
    return mpolyConst(vars, makeRat(gcdBig(ga, gb), 1n));
  }
  if (vars.length === 1) {
    const ca = integerContent(a);
    const cb = integerContent(b);
    const cg = gcdBig(ca, cb);
    const toDense = (p: MPoly): IntPoly => {
      let maxD = 0;
      for (const t of p.terms) if (t.powers[0] > maxD) maxD = t.powers[0];
      const d = new Array<bigint>(maxD + 1).fill(0n);
      for (const t of p.terms) d[t.powers[0]] = t.coeff.n;
      return d;
    };
    const g = primitivePart(polyGcdZ(toDense(a), toDense(b)));
    const terms: Array<{ powers: number[]; coeff: ExactRat }> = [];
    for (let k = 0; k < g.length; k++) {
      if (g[k] !== 0n) terms.push({ powers: [k], coeff: makeRat(g[k] * cg, 1n) });
    }
    return makeMPoly(vars, terms);
  }

  // Recursive primitive PRS in R[v_0] where R = Z[v_1, ..., v_{k-1}]
  const restVars = vars.slice(1);
  const contentOf = (coeffs: readonly MPoly[]): MPoly => {
    let acc = mpolyZero(restVars);
    for (const c of coeffs) {
      if (!mpolyIsZero(c)) {
        acc = mpolyGcdInt(acc, c);
        if (mpolyIsConst(acc) && acc.terms[0]?.coeff.n === 1n) return acc;
      }
    }
    return acc;
  };
  const divideByContent = (coeffs: readonly MPoly[], cont: MPoly): MPoly[] => {
    if (mpolyIsZero(cont)) return [];
    return coeffs.map((c) => {
      if (mpolyIsZero(c)) return c;
      const q = mpolyExactDiv(c, cont);
      if (q === null) throw new Error('mpolyGcd: content division failed');
      return q;
    });
  };

  let ua = trimUniMPoly(splitLeadVar(a));
  let ub = trimUniMPoly(splitLeadVar(b));
  const contA = contentOf(ua);
  const contB = contentOf(ub);
  const contGcd = mpolyGcdInt(contA, contB);
  ua = divideByContent(ua, contA);
  ub = divideByContent(ub, contB);

  if (ua.length < ub.length) [ua, ub] = [ub, ua];

  let primGcd: MPoly[];
  if (ub.length === 1) {
    primGcd = [mpolyConst(restVars, RAT_ONE)];
  } else {
    let r0 = ua;
    let r1 = ub;
    let guard = 0;
    while (r1.length > 1) {
      if (++guard > 200) throw new Error('mpolyGcd: PRS iteration cap exceeded');
      const rem = pseudoRemainderUni(r0, r1, restVars);
      if (rem.length === 0) break;
      const remCont = contentOf(rem);
      r0 = r1;
      r1 = divideByContent(rem, remCont);
    }
    primGcd = r1.length === 1 ? [mpolyConst(restVars, RAT_ONE)] : r1;
  }

  const scaled = primGcd.map((c) => mpolyMul(c, contGcd));
  return positiveLead(joinLeadVar(vars[0], restVars, scaled));
}

/** Convert a `Poly` from `typed/polynomial/ideal.ts` to an exact `MPoly`. */
export function idealPolyToMPoly(p: Poly, vars: readonly string[]): MPoly {
  return makeMPoly(
    vars,
    p.map((t) => ({ powers: t.powers, coeff: floatToRat(t.coeff) }))
  );
}

/** Check whether an expression parses as a polynomial in `vars`. */
export function tryParseExactMPoly(expr: string, vars: readonly string[]): MPoly | null {
  try {
    return parseExactMPoly(expr, vars);
  } catch {
    try {
      return idealPolyToMPoly(polyFromExpression(expr, [...vars]), vars);
    } catch {
      return null;
    }
  }
}
