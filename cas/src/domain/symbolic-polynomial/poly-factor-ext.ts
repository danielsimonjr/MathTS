/**
 * Extended polynomial factorization: `Factor`, `FactorList`, and
 * `FactorSquareFree`.
 *
 * Adds:
 * - `FactorSquareFree(expr, variable?)`: public string front door to Yun's
 *   exact square-free decomposition (`squareFreeDecompose`)
 * - `Factor(expr, options?)`: supports `modulus` (exact finite-field
 *   Cantor-Zassenhaus over `F_p[x]` with char-`p` square-free splitting),
 *   `gaussianIntegers` (exact Trager norm factorization over `Q(i)[x]`), and
 *   `extension` (exact Trager norm factorization over any algebraic extension,
 *   with a short path for one quadratic extension `Q(sqrt(d))` / `Q(i)`)
 * - `FactorList(expr, options?)`: Mathematica-style `[factor, multiplicity]`
 *   list beginning with `[constant, 1]`
 *
 * @packageDocumentation
 */

import { factor as baseFactor } from '../../../../functions/src/typed/algebra/polynomial-cas.js';
import { variables } from '../../../../functions/src/typed/algebra/expressions.js';
import { squareFreeDecompose } from '../../../../functions/src/typed/factorization/square-free.js';
import { factorUnivariateZ } from '../../../../functions/src/typed/factorization/zassenhaus.js';
import {
  fromAlgebraExpr,
  toAlgebraString,
} from '../../../../functions/src/typed/factorization/multi-poly.js';
import { factorMultivariateKronecker } from '../../../../functions/src/typed/factorization/kronecker-factor.js';
import {
  distinctDegreeFactor,
  divmodP,
  equalDegreeFactor,
  gcdP,
  invModP,
  makeMonicP,
  reduceModP,
} from '../../../../functions/src/typed/factorization/finite-field.js';
import {
  degree as intPolyDegree,
  lc as intPolyLc,
  type IntPoly,
} from '../../../../functions/src/typed/factorization/integer-poly.js';
import {
  absBigInt,
  clearDenominators,
  formatMPoly,
  gcdBig,
  makeMPoly,
  makeRat,
  mpolyMul,
  mpolyZero,
  parseExactMPoly,
  RAT_ONE,
  MPOLY_RAT_ZERO,
  mpolyRatAdd,
  mpolyRatDiv,
  mpolyRatMul,
  ratNeg,
  mpolyRatSub,
  type ExactRat,
  tryParseExactMPoly,
  type MPoly,
} from './exact-mpoly.js';
import { perfectPower } from '../exact-expression/sx.js';
import { factorWithExtension } from '../number-fields/extension-factor.js';

/** Options for {@link Factor} and {@link FactorList}. */
export interface FactorOptions {
  /** Factor modulo a prime integer `p >= 2` over `F_p[x]`. */
  modulus?: number;
  /** Factor over the Gaussian integers/rationals `Q(i)[x]` (Mathematica `GaussianIntegers -> True`). */
  gaussianIntegers?: boolean;
  /**
   * Algebraic extension(s) to factor over, e.g. `'sqrt(2)'`, `'i'`, `'2^(1/3)'`,
   * `'Root([-1, -1, 0, 1], 1)'` or `['sqrt(2)', 'i']` (Mathematica `Extension -> ...`). `'auto'`
   * takes the algebraic numbers in the coefficients (`Extension -> Automatic`).
   */
  extension?: string | readonly string[];
}

/** One `[factor, multiplicity]` entry returned by {@link FactorList}. */
export type FactorListEntry = [string, number];

function isPrimeMod(p: number): boolean {
  if (!Number.isSafeInteger(p) || p < 2) return false;
  if (p === 2 || p === 3) return true;
  if (p % 2 === 0 || p % 3 === 0) return false;
  for (let d = 5; d * d <= p; d += 6) {
    if (p % d === 0 || p % (d + 2) === 0) return false;
  }
  return true;
}

function renderIntPolyBare(coeffs: IntPoly, v: string): string {
  const terms: Array<{ powers: number[]; coeff: ExactRat }> = [];
  for (let k = 0; k < coeffs.length; k++) {
    if (coeffs[k] !== 0n) terms.push({ powers: [k], coeff: makeRat(coeffs[k], 1n) });
  }
  return formatMPoly(makeMPoly([v], terms));
}

function mpolyToIntPoly(mp: MPoly): IntPoly {
  if (mp.terms.length === 0) return [];
  let maxD = 0;
  for (const t of mp.terms) {
    const d = t.powers[0] ?? 0;
    if (d > maxD) maxD = d;
  }
  const dense = new Array<bigint>(maxD + 1).fill(0n);
  for (const t of mp.terms) {
    if (t.coeff.d !== 1n) throw new RangeError('Expected integer polynomial coefficients');
    dense[t.powers[0] ?? 0] = t.coeff.n;
  }
  return dense;
}

function formatFactorListAsProduct(entries: readonly FactorListEntry[]): string {
  if (entries.length === 0) return '0';
  const [constStr] = entries[0];
  const factorEntries = entries.slice(1);
  if (factorEntries.length === 0) return constStr;

  const parts: string[] = [];
  if (constStr === '-1') {
    // Prefix minus sign cleanly
  } else if (constStr !== '1') {
    parts.push(constStr);
  }
  for (const [f, mult] of factorEntries) {
    const isAtom = /^[A-Za-z_][A-Za-z0-9_]*$/.test(f);
    const wrapped = isAtom ? f : `(${f})`;
    parts.push(mult > 1 ? `${wrapped}^${mult}` : wrapped);
  }
  const joined = parts.join('*');
  return constStr === '-1' ? `-${joined}` : joined;
}

// =============================================================================
// 1. Finite-field factorization over F_p[x] (with char-p square-free splitting)
// =============================================================================

function derivModP(f: IntPoly, p: bigint): IntPoly {
  if (f.length <= 1) return [];
  const out: bigint[] = new Array(f.length - 1);
  for (let i = 1; i < f.length; i++) {
    out[i - 1] = (((f[i] * BigInt(i)) % p) + p) % p;
  }
  return reduceModP(out, p);
}

/** Take exact `p`-th root of a polynomial whose nonzero powers are all multiples of `p`. */
function pthRootModP(f: IntPoly, p: bigint): IntPoly {
  const pNum = Number(p);
  const outLen = Math.floor((f.length - 1) / pNum) + 1;
  const out: bigint[] = new Array<bigint>(outLen).fill(0n);
  for (let i = 0; i < f.length; i += pNum) {
    out[i / pNum] = f[i];
  }
  return reduceModP(out, p);
}

/** Yun/Musser square-free factorization of a monic polynomial `f` over `F_p[x]`. */
function squareFreeModP(fIn: IntPoly, p: bigint): Array<{ factor: IntPoly; mult: number }> {
  const f = makeMonicP(fIn, p);
  if (intPolyDegree(f) <= 0) return [];
  const result: Array<{ factor: IntPoly; mult: number }> = [];
  const df = derivModP(f, p);
  let c = gcdP(f, df, p);
  let w = divmodP(f, c, p).q;
  let i = 1;
  while (intPolyDegree(w) > 0) {
    const y = gcdP(w, c, p);
    const z = divmodP(w, y, p).q;
    if (intPolyDegree(z) > 0) {
      result.push({ factor: makeMonicP(z, p), mult: i });
    }
    w = y;
    c = divmodP(c, y, p).q;
    i += 1;
  }
  if (intPolyDegree(c) > 0) {
    const root = pthRootModP(c, p);
    const sub = squareFreeModP(root, p);
    const pNum = Number(p);
    for (const item of sub) {
      result.push({ factor: item.factor, mult: item.mult * pNum });
    }
  }
  return result;
}

function factorListModP(expr: string, v: string, mod: number): FactorListEntry[] {
  if (!isPrimeMod(mod)) {
    throw new RangeError(`Factor: modulus must be a prime integer >= 2, got ${mod}`);
  }
  const p = BigInt(mod);
  const mp = parseExactMPoly(expr, [v]);
  if (mp.terms.length === 0) return [['0', 1]];
  // Reduce rational coefficients modulo p using modular inverse of denominator
  let maxD = 0;
  for (const t of mp.terms) if (t.powers[0] > maxD) maxD = t.powers[0];
  const dense = new Array<bigint>(maxD + 1).fill(0n);
  for (const t of mp.terms) {
    const dMod = ((t.coeff.d % p) + p) % p;
    if (dMod === 0n) {
      throw new RangeError(`Factor: denominator divisible by modulus ${mod}`);
    }
    const cMod = (((t.coeff.n % p) + p) * invModP(dMod, p)) % p;
    dense[t.powers[0]] = cMod;
  }
  const reduced = reduceModP(dense, p);
  if (reduced.length === 0) return [['0', 1]];
  const lead = intPolyLc(reduced);
  const monicPoly = makeMonicP(reduced, p);
  if (intPolyDegree(monicPoly) === 0) return [[lead.toString(), 1]];

  const sqf = squareFreeModP(monicPoly, p);
  const factorCounts = new Map<string, { poly: IntPoly; mult: number }>();
  for (const { factor: sf, mult } of sqf) {
    const ddf = distinctDegreeFactor(sf, p);
    for (const { deg, prod } of ddf) {
      const irreducibles = equalDegreeFactor(prod, deg, p);
      for (const irr of irreducibles) {
        const key = irr.map((c) => c.toString()).join(',');
        const prev = factorCounts.get(key);
        if (prev) prev.mult += mult;
        else factorCounts.set(key, { poly: irr, mult });
      }
    }
  }

  const sorted = [...factorCounts.values()].sort((a, b) => {
    const da = intPolyDegree(a.poly);
    const db = intPolyDegree(b.poly);
    if (da !== db) return da - db;
    for (let i = a.poly.length - 1; i >= 0; i--) {
      if (a.poly[i] !== b.poly[i]) return a.poly[i] < b.poly[i] ? -1 : 1;
    }
    return 0;
  });

  const entries: FactorListEntry[] = [[lead.toString(), 1]];
  for (const { poly, mult } of sorted) {
    entries.push([renderIntPolyBare(poly, v), mult]);
  }
  return entries;
}

// =============================================================================
// 2. Quadratic Extension Field Q(alpha) where alpha^2 = d (d in Q \ {0})
//    + Exact Trager Norm Factorization
// =============================================================================

/** Element `a + b * alpha` in `Q(alpha)` with `alpha^2 = d`. */
interface QuadExt {
  readonly a: ExactRat;
  readonly b: ExactRat;
}

type ExtPoly = QuadExt[];

const EXT_ZERO: QuadExt = { a: MPOLY_RAT_ZERO, b: MPOLY_RAT_ZERO };
const EXT_ONE: QuadExt = { a: RAT_ONE, b: MPOLY_RAT_ZERO };

function extIsZero(x: QuadExt): boolean {
  return x.a.n === 0n && x.b.n === 0n;
}

function extAdd(x: QuadExt, y: QuadExt): QuadExt {
  return { a: mpolyRatAdd(x.a, y.a), b: mpolyRatAdd(x.b, y.b) };
}

function extSub(x: QuadExt, y: QuadExt): QuadExt {
  return { a: mpolyRatSub(x.a, y.a), b: mpolyRatSub(x.b, y.b) };
}

function extMul(x: QuadExt, y: QuadExt, d: ExactRat): QuadExt {
  return {
    a: mpolyRatAdd(mpolyRatMul(x.a, y.a), mpolyRatMul(d, mpolyRatMul(x.b, y.b))),
    b: mpolyRatAdd(mpolyRatMul(x.a, y.b), mpolyRatMul(x.b, y.a)),
  };
}

function extInv(x: QuadExt, d: ExactRat): QuadExt {
  // 1 / (a + b*alpha) = (a - b*alpha) / (a^2 - d*b^2)
  const norm = mpolyRatSub(mpolyRatMul(x.a, x.a), mpolyRatMul(d, mpolyRatMul(x.b, x.b)));
  if (norm.n === 0n) throw new RangeError('Division by zero in quadratic extension');
  return { a: mpolyRatDiv(x.a, norm), b: mpolyRatDiv(ratNeg(x.b), norm) };
}

function trimExtPoly(p: ExtPoly): ExtPoly {
  let end = p.length - 1;
  while (end >= 0 && extIsZero(p[end])) end--;
  return p.slice(0, end + 1);
}

function makeMonicExtPoly(p: ExtPoly, d: ExactRat): ExtPoly {
  const t = trimExtPoly(p);
  if (t.length === 0) return [];
  const invLc = extInv(t[t.length - 1], d);
  return t.map((c) => extMul(c, invLc, d));
}

function divModExtPoly(a: ExtPoly, b: ExtPoly, d: ExactRat): { q: ExtPoly; r: ExtPoly } {
  const bt = trimExtPoly(b);
  if (bt.length === 0) throw new RangeError('Division by zero polynomial in extension field');
  const rem = [...trimExtPoly(a)];
  const db = bt.length - 1;
  if (rem.length - 1 < db) return { q: [], r: rem };
  const qLen = rem.length - db;
  const q: ExtPoly = new Array<QuadExt>(qLen).fill(EXT_ZERO);
  const invLc = extInv(bt[db], d);
  for (let i = qLen - 1; i >= 0; i--) {
    const c = extMul(rem[i + db], invLc, d);
    q[i] = c;
    if (!extIsZero(c)) {
      for (let j = 0; j <= db; j++) {
        rem[i + j] = extSub(rem[i + j], extMul(c, bt[j], d));
      }
    }
  }
  return { q: trimExtPoly(q), r: trimExtPoly(rem.slice(0, db)) };
}

function gcdExtPoly(a: ExtPoly, b: ExtPoly, d: ExactRat): ExtPoly {
  let x = trimExtPoly(a);
  let y = trimExtPoly(b);
  while (y.length > 0) {
    const { r } = divModExtPoly(x, y, d);
    x = y;
    y = r;
  }
  return makeMonicExtPoly(x, d);
}

/** Compose `p(x + c)` for `p in Q[x]` and `c = s * alpha` in `Q(alpha)[x]`. */
function shiftQPolyByExt(p: readonly ExactRat[], shift: QuadExt, d: ExactRat): ExtPoly {
  // Horner evaluation of p(x + shift) in Q(alpha)[x]
  let acc: ExtPoly = [];
  const lin: ExtPoly = [shift, EXT_ONE];
  for (let i = p.length - 1; i >= 0; i--) {
    // acc = acc * (x + shift) + p[i]
    if (acc.length === 0) {
      acc = p[i].n === 0n ? [] : [{ a: p[i], b: MPOLY_RAT_ZERO }];
    } else {
      const next: ExtPoly = new Array<QuadExt>(acc.length + 1).fill(EXT_ZERO);
      for (let k = 0; k < acc.length; k++) {
        next[k] = extAdd(next[k], extMul(acc[k], lin[0], d));
        next[k + 1] = extAdd(next[k + 1], acc[k]);
      }
      if (p[i].n !== 0n) {
        next[0] = extAdd(next[0], { a: p[i], b: MPOLY_RAT_ZERO });
      }
      acc = trimExtPoly(next);
    }
  }
  return acc;
}

/**
 * Compute Trager's norm `N(x) = Res_t(t^2 - d, f(x - s*t))` in `Q[x]` for an
 * irreducible `f in Q[x]` and shift `s in Z`.
 */
function tragerNorm(f: IntPoly, s: bigint, d: ExactRat): IntPoly {
  // Represent f(x - s*t) = A(x) + B(x)*t (mod t^2 - d)
  // Then Res_t(t^2 - d, A(x) + B(x)*t) = A(x)^2 - d * B(x)^2!
  const vars = ['x'];
  let A = mpolyZero(vars);
  let B = mpolyZero(vars);
  // Compute via Horner: (A + B*t) * (x - s*t) = (x*A - d*s*B) + (x*B - s*A)*t (mod t^2 = d)
  const xPoly = makeMPoly(vars, [{ powers: [1], coeff: RAT_ONE }]);
  const negS = makeRat(-s, 1n);
  const negDS = mpolyRatMul(d, negS);

  for (let i = f.length - 1; i >= 0; i--) {
    const newA = makeMPoly(vars, [
      ...mpolyMul(xPoly, A).terms,
      ...mpolyMul(makeMPoly(vars, [{ powers: [0], coeff: negDS }]), B).terms,
      ...(f[i] !== 0n ? [{ powers: [0], coeff: makeRat(f[i], 1n) }] : []),
    ]);
    const newB = makeMPoly(vars, [
      ...mpolyMul(xPoly, B).terms,
      ...mpolyMul(makeMPoly(vars, [{ powers: [0], coeff: negS }]), A).terms,
    ]);
    A = newA;
    B = newB;
  }

  // N(x) = A(x)^2 - d * B(x)^2
  const A2 = mpolyMul(A, A);
  const dB2 = makeMPoly(
    vars,
    mpolyMul(B, B).terms.map((t) => ({ powers: t.powers, coeff: mpolyRatMul(d, t.coeff) }))
  );
  const normMP = makeMPoly(vars, [
    ...A2.terms,
    ...dB2.terms.map((t) => ({ powers: t.powers, coeff: ratNeg(t.coeff) })),
  ]);
  const { poly: normInt } = clearDenominators(normMP);
  return mpolyToIntPoly(normInt);
}

/** Check if an IntPoly is square-free over Z (via Yun's squareFreeDecompose). */
function isSquareFreeIntPoly(p: IntPoly): boolean {
  if (intPolyDegree(p) <= 1) return true;
  const sqf = squareFreeDecompose(p);
  return sqf.every((entry) => entry.mult === 1);
}

/**
 * Factor a `Q`-irreducible integer polynomial `f` over `Q(alpha)` where
 * `alpha^2 = d` (`d` non-square rational, e.g. `-1` for `i`, `2` for `sqrt(2)`).
 * Returns monic irreducible factors in `Q(alpha)[x]`.
 */
function splitOverQuadExt(f: IntPoly, d: ExactRat): ExtPoly[] {
  const fExt: ExtPoly = f.map((c) => ({ a: makeRat(c, 1n), b: MPOLY_RAT_ZERO }));
  if (intPolyDegree(f) <= 1) return [makeMonicExtPoly(fExt, d)];

  // Choose small integer s so Trager norm N_s(x) = Res_t(t^2 - d, f(x - s*t)) is square-free.
  let chosenS = 0n;
  let normPoly: IntPoly = [];
  for (let trial = 0n; trial <= 12n; trial++) {
    const s = trial === 0n ? 0n : trial % 2n === 1n ? (trial + 1n) / 2n : -(trial / 2n);
    const cand = tragerNorm(f, s, d);
    if (intPolyDegree(cand) === 2 * intPolyDegree(f) && isSquareFreeIntPoly(cand)) {
      chosenS = s;
      normPoly = cand;
      break;
    }
  }
  if (normPoly.length === 0) {
    return [makeMonicExtPoly(fExt, d)];
  }

  const factNorm = factorUnivariateZ(normPoly);
  if (factNorm.factors.length === 1 && factNorm.factors[0].mult === 1) {
    // Irreducible over Q(alpha)
    return [makeMonicExtPoly(fExt, d)];
  }

  const result: ExtPoly[] = [];
  let rem = makeMonicExtPoly(fExt, d);
  const shiftVal: QuadExt = { a: MPOLY_RAT_ZERO, b: makeRat(chosenS, 1n) };

  for (const { poly: gi } of factNorm.factors) {
    const giRat = gi.map((c) => makeRat(c, 1n));
    const giShifted = shiftQPolyByExt(giRat, shiftVal, d);
    const g = gcdExtPoly(rem, giShifted, d);
    if (g.length > 1) {
      result.push(g);
      rem = makeMonicExtPoly(divModExtPoly(rem, g, d).q, d);
      if (rem.length <= 1) break;
    }
  }
  if (rem.length > 1) result.push(rem);
  return result;
}

/** True for an extension that the quadratic path handles: `i` or the root of a non-square. */
function isQuadExtension(spec: string): boolean {
  const m = /^\s*(?:i|I|sqrt\(\s*(-?\d+)(?:\s*\/\s*(\d+))?\s*\))\s*$/.exec(spec);
  if (m === null) return false;
  if (m[1] === undefined) return true;
  const r = makeRat(BigInt(m[1]), m[2] === undefined ? 1n : BigInt(m[2]));
  const square = (n: bigint): boolean => perfectPower(n).k % 2 === 0 || n === 1n;
  return r.n < 0n || (r.n > 0n && !(square(r.n) && square(r.d)));
}

/** Parse a quadratic extension spec like `'i'`, `'sqrt(2)'`, `'sqrt(-3)'`, `'sqrt(1/2)'`. */
function parseQuadExtension(spec: string): { d: ExactRat; symbol: string } {
  const s = spec.trim();
  if (s === 'i' || s === 'I' || s === 'sqrt(-1)') {
    return { d: makeRat(-1n), symbol: 'i' };
  }
  const m = s.match(/^sqrt\(\s*(-?\d+)(?:\s*\/\s*(\d+))?\s*\)$/);
  if (m) {
    const num = BigInt(m[1]);
    const den = m[2] ? BigInt(m[2]) : 1n;
    const d = makeRat(num, den);
    if (d.n === 0n) throw new RangeError(`Factor: trivial extension '${spec}'`);
    if (d.n === -1n && d.d === 1n) return { d, symbol: 'i' };
    const sym =
      d.d === 1n ? `sqrt(${d.n.toString()})` : `sqrt(${d.n.toString()}/${d.d.toString()})`;
    return { d, symbol: sym };
  }
  throw new RangeError(
    `Factor: unsupported algebraic extension '${spec}' (supported: 'i', 'sqrt(d)')`
  );
}

/** Format a single rational `r` as unsigned magnitude + sign flag. */
function fmtRatMag(r: ExactRat): { neg: boolean; text: string; isOne: boolean } {
  const neg = r.n < 0n;
  const absN = neg ? -r.n : r.n;
  const isOne = absN === 1n && r.d === 1n;
  const text = r.d === 1n ? absN.toString() : `${absN.toString()}/${r.d.toString()}`;
  return { neg, text, isOne };
}

/** Format a polynomial in `Q(alpha)[x]` cleanly into MathTS expression text. */
function formatExtPoly(poly: ExtPoly, v: string, alphaSym: string): string {
  const terms: Array<{ neg: boolean; body: string }> = [];
  for (let k = poly.length - 1; k >= 0; k--) {
    const c = poly[k];
    if (extIsZero(c)) continue;
    const mon = k === 0 ? '' : k === 1 ? v : `${v}^${k}`;
    // Emit real part (a) and radical part (b * alpha) as separate clean additive terms
    if (c.a.n !== 0n) {
      const m = fmtRatMag(c.a);
      let body: string;
      if (mon === '') body = m.text;
      else if (m.isOne) body = mon;
      else
        body =
          c.a.d === 1n
            ? `${m.text}*${mon}`
            : `${(m.neg ? -c.a.n : c.a.n).toString()}*${mon}/${c.a.d.toString()}`;
      terms.push({ neg: m.neg, body });
    }
    if (c.b.n !== 0n) {
      const m = fmtRatMag(c.b);
      const absN = m.neg ? -c.b.n : c.b.n;
      const radMon = mon === '' ? alphaSym : `${alphaSym}*${mon}`;
      let body: string;
      if (absN === 1n) {
        body = c.b.d === 1n ? radMon : `${radMon}/${c.b.d.toString()}`;
      } else {
        body =
          c.b.d === 1n
            ? `${absN.toString()}*${radMon}`
            : `${absN.toString()}*${radMon}/${c.b.d.toString()}`;
      }
      terms.push({ neg: m.neg, body });
    }
  }
  if (terms.length === 0) return '0';
  return terms
    .map((t, idx) => {
      if (idx === 0) return t.neg ? `-${t.body}` : t.body;
      return t.neg ? ` - ${t.body}` : ` + ${t.body}`;
    })
    .join('');
}

function factorListOverQuadExt(expr: string, v: string, extSpec: string): FactorListEntry[] {
  const { d, symbol } = parseQuadExtension(extSpec);
  const mp = parseExactMPoly(expr, [v]);
  if (mp.terms.length === 0) return [['0', 1]];
  const { poly: intMP, lcmDen } = clearDenominators(mp);
  const dense = mpolyToIntPoly(intMP);
  if (intPolyDegree(dense) <= 0) {
    return [[formatMPoly(mp), 1]];
  }
  const factQ = factorUnivariateZ(dense);
  // Overall rational leading coefficient (for monic extension factors):
  let leadNum = factQ.constant;
  for (const { poly, mult } of factQ.factors) {
    leadNum *= intPolyLc(poly) ** BigInt(mult);
  }
  const leadRat = makeRat(leadNum, lcmDen);
  const leadText =
    leadRat.d === 1n ? leadRat.n.toString() : `${leadRat.n.toString()}/${leadRat.d.toString()}`;

  const entries: FactorListEntry[] = [[leadText, 1]];
  for (const { poly, mult } of factQ.factors) {
    const pieces = splitOverQuadExt(poly, d);
    for (const piece of pieces) {
      entries.push([formatExtPoly(piece, v, symbol), mult]);
    }
  }
  return entries;
}

// =============================================================================
// 3. Public API: FactorSquareFree, FactorList, Factor
// =============================================================================

/**
 * Compute the square-free factorization of a polynomial expression over `Z`/`Q`.
 *
 * Exposes Yun's exact square-free decomposition (`squareFreeDecompose`) via a
 * clean expression-string front door, matching Mathematica `FactorSquareFree`.
 *
 * @param expr - Polynomial expression string
 * @param variable - Optional variable name (auto-detected for univariate input)
 * @returns Square-free factored expression string
 *
 * @example
 * FactorSquareFree('(x - 1)^2*(x + 2)^3') // => '(x - 1)^2*(x + 2)^3'
 * FactorSquareFree('x^4 - 2*x^2 + 1')     // => '(x^2 - 1)^2'
 */
export function FactorSquareFree(expr: string, variable?: string): string {
  if (typeof expr !== 'string' || expr.trim() === '') {
    throw new TypeError('FactorSquareFree: expr must be a non-empty string');
  }
  const src = expr.trim();
  const vars = variable !== undefined ? [variable] : variables(src);
  if (vars.length === 0) {
    return formatMPoly(parseExactMPoly(src, []));
  }
  if (vars.length > 1) {
    // Multivariate: delegate to Kronecker square-free / full factor
    const p = fromAlgebraExpr(src, vars);
    if (p === null) return src;
    const full = factorMultivariateKronecker(p);
    if (full === null) return src;
    // Group irreducible factors by multiplicity so same-multiplicity factors multiply back
    const byMult = new Map<number, string[]>();
    for (const f of full.factors) {
      const list = byMult.get(f.mult) ?? [];
      list.push(toAlgebraString(f.poly));
      byMult.set(f.mult, list);
    }
    const entries: FactorListEntry[] = [[full.constant.toString(), 1]];
    for (const [mult, list] of [...byMult.entries()].sort((a, b) => a[0] - b[0])) {
      let combined = parseExactMPoly(list[0], vars);
      for (let i = 1; i < list.length; i++) {
        combined = mpolyMul(combined, parseExactMPoly(list[i], vars));
      }
      entries.push([formatMPoly(combined), mult]);
    }
    return formatFactorListAsProduct(entries);
  }

  const v = vars[0];
  const mp = parseExactMPoly(src, [v]);
  if (mp.terms.length === 0) return '0';
  const { poly: intMP, lcmDen } = clearDenominators(mp);
  const dense = mpolyToIntPoly(intMP);
  if (intPolyDegree(dense) <= 0) return formatMPoly(mp);

  // Extract signed integer content
  let content = 0n;
  for (const c of dense) content = gcdBig(content, absBigInt(c));
  if (intPolyLc(dense) < 0n) content = -content;
  const constRat = makeRat(content, lcmDen);
  const constStr =
    constRat.d === 1n ? constRat.n.toString() : `${constRat.n.toString()}/${constRat.d.toString()}`;

  const sqf = squareFreeDecompose(dense);
  const entries: FactorListEntry[] = [[constStr, 1]];
  for (const { factor: f, mult } of sqf) {
    entries.push([renderIntPolyBare(f, v), mult]);
  }
  return formatFactorListAsProduct(entries);
}

/**
 * Return the complete factorization of a polynomial as a list of
 * `[factor, multiplicity]` pairs, starting with `[constant, 1]`.
 *
 * Matches Mathematica `FactorList[poly]` (and supports `modulus`,
 * `gaussianIntegers`, and `extension` options).
 *
 * @param expr - Polynomial expression string
 * @param options - Optional `{ modulus, gaussianIntegers, extension }`
 * @returns Array of `[factorString, multiplicity]` tuples
 *
 * @example
 * FactorList('2*x^2 - 2') // => [['2', 1], ['x - 1', 1], ['x + 1', 1]]
 * FactorList('x^2 + 1', { gaussianIntegers: true }) // => [['1', 1], ['x - i', 1], ['x + i', 1]]
 */
export function FactorList(expr: string, options?: FactorOptions): FactorListEntry[] {
  if (typeof expr !== 'string' || expr.trim() === '') {
    throw new TypeError('FactorList: expr must be a non-empty string');
  }
  const src = expr.trim();
  const vars = variables(src);

  if (options?.modulus !== undefined) {
    if (vars.length > 1) {
      throw new RangeError(
        'FactorList: modular factorization currently supports univariate polynomials'
      );
    }
    return factorListModP(src, vars[0] ?? 'x', options.modulus);
  }

  if (options?.gaussianIntegers) {
    if (vars.length !== 1) {
      throw new RangeError('FactorList: GaussianIntegers requires a univariate polynomial');
    }
    return factorListOverQuadExt(src, vars[0], 'i');
  }

  if (options?.extension !== undefined) {
    if (vars.length !== 1) {
      throw new RangeError('FactorList: algebraic Extension requires a univariate polynomial');
    }
    const spec = options.extension;
    if (typeof spec !== 'string' && spec.length === 0) return FactorList(src);
    const only = typeof spec === 'string' ? spec : spec.length === 1 ? spec[0] : null;
    const rational = tryParseExactMPoly(src, vars) !== null;
    if (rational && only !== null && isQuadExtension(only)) {
      return factorListOverQuadExt(src, vars[0], only);
    }
    const { constant, factors } = factorWithExtension(src, vars[0], spec, 'Factor');
    return [[constant, 1], ...factors];
  }

  if (vars.length === 0) {
    const mp = parseExactMPoly(src, []);
    return [[formatMPoly(mp), 1]];
  }

  if (vars.length === 1) {
    const v = vars[0];
    const mp = parseExactMPoly(src, [v]);
    if (mp.terms.length === 0) return [['0', 1]];
    const { poly: intMP, lcmDen } = clearDenominators(mp);
    const dense = mpolyToIntPoly(intMP);
    if (intPolyDegree(dense) <= 0) return [[formatMPoly(mp), 1]];
    const fact = factorUnivariateZ(dense);
    const constRat = makeRat(fact.constant, lcmDen);
    const constStr =
      constRat.d === 1n
        ? constRat.n.toString()
        : `${constRat.n.toString()}/${constRat.d.toString()}`;
    const entries: FactorListEntry[] = [[constStr, 1]];
    for (const { poly, mult } of fact.factors) {
      entries.push([renderIntPolyBare(poly, v), mult]);
    }
    return entries;
  }

  // Multivariate over Z/Q
  const mp = parseExactMPoly(src, vars);
  if (mp.terms.length === 0) return [['0', 1]];
  const { poly: intMP, lcmDen } = clearDenominators(mp);
  const intText = formatMPoly(intMP);
  const multi = fromAlgebraExpr(intText, vars);
  if (multi === null)
    return [
      ['1', 1],
      [formatMPoly(mp), 1],
    ];
  const fact = factorMultivariateKronecker(multi);
  if (fact === null)
    return [
      ['1', 1],
      [formatMPoly(mp), 1],
    ];
  const constRat = makeRat(fact.constant, lcmDen);
  const constStr =
    constRat.d === 1n ? constRat.n.toString() : `${constRat.n.toString()}/${constRat.d.toString()}`;
  const entries: FactorListEntry[] = [[constStr, 1]];
  for (const { poly, mult } of fact.factors) {
    entries.push([toAlgebraString(poly), mult]);
  }
  return entries;
}

/**
 * Factor a polynomial expression over `Z`/`Q`, over a finite field `F_p`
 * (`modulus`), over the Gaussian integers `Z[i]` (`gaussianIntegers: true`),
 * or over an algebraic extension (`extension: 'sqrt(2)'`).
 *
 * Matches Mathematica `Factor[poly, options]`. When `options` is omitted,
 * delegates to MathTS's exact `factor`.
 *
 * @param expr - Polynomial expression string
 * @param options - Optional `{ modulus, gaussianIntegers, extension }`
 * @returns Factored expression string
 *
 * @example
 * Factor('x^2 + 1', { modulus: 5 })         // => '(x + 2)*(x + 3)'
 * Factor('x^2 + 1', { gaussianIntegers: true }) // => '(x - i)*(x + i)'
 * Factor('x^2 - 2', { extension: 'sqrt(2)' })   // => '(x - sqrt(2))*(x + sqrt(2))'
 */
export function Factor(expr: string, options?: FactorOptions): string {
  if (typeof expr !== 'string' || expr.trim() === '') {
    throw new TypeError('Factor: expr must be a non-empty string');
  }
  if (
    options === undefined ||
    (options.modulus === undefined && !options.gaussianIntegers && options.extension === undefined)
  ) {
    return baseFactor(expr);
  }
  const list = FactorList(expr, options);
  return formatFactorListAsProduct(list);
}
