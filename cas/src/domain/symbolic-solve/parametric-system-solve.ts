/**
 * Parametric symbolic equation solving, multivariate linear/polynomial system
 * solving, all-roots numerical solving (`NSolveValues`), and concrete witness
 * finding (`FindInstance`).
 *
 * Implements Wolfram-compatible `Solve`, `SolveValues`, `NSolveValues`, and
 * `FindInstance` (Issue #1624 rows 8, 10, 13, 14).
 *
 * @packageDocumentation
 */

import { Complex } from '@danielsimonjr/mathts-core';
import { eig } from '@danielsimonjr/mathts-matrix';
import { companion } from '../../../../functions/src/numeric/linalg-extra.js';
import { evaluate } from '../../../../functions/src/support/evaluate.js';
import { variables } from '../../../../functions/src/typed/algebra/expressions.js';
import {
  buchberger,
  polyFromExpression,
} from '../../../../functions/src/typed/polynomial/ideal.js';
import { realRoots } from '../../../../functions/src/typed/polynomial/real-roots.js';
import { refineComplexRoot, snapRoot } from '../equation-solving/closed-form-roots.js';
import { readPolynomial, solve } from '../symbolic-core/solver.js';
import {
  formatMPoly,
  mpolyAdd,
  mpolyDet,
  mpolyIsZero,
  mpolySub,
  mpolyZero,
  parseExactMPoly,
  type MPoly,
} from '../symbolic-polynomial/exact-mpoly.js';
import { extractSymbolicPolynomial } from '../symbolic-polynomial/poly-extract.js';
import { FactorList } from '../symbolic-polynomial/poly-factor-ext.js';
import { formatSymbolicQuotient, solveParametricLinearQuadratic } from './parametric-poly.js';

/** A single solved value: real number, `Complex` number, or symbolic expression string. */
export type SolveValue = number | Complex | string;

/** Options accepted by {@link Solve}, {@link SolveValues}, and {@link NSolveValues}. */
export interface SymbolicSolveOptions {
  /** Restrict solutions to a domain (`'Complexes'` default, `'Reals'`, or `'Integers'`). */
  domain?: 'Complexes' | 'Reals' | 'Integers';
  /** Search interval `[a, b]` for transcendental numerical root finding. */
  range?: readonly [number, number];
  /** Include repeated roots according to algebraic multiplicity (default `false`). */
  multiplicity?: boolean;
}

/** Domain argument accepted by {@link FindInstance}. */
export type InstanceDomain =
  'Reals' | 'Integers' | 'Complexes' | 'Booleans' | 'PositiveReals' | { readonly name: string };

/** Turn `'lhs = rhs'` or `'lhs == rhs'` into `'lhs - (rhs)'`. */
function toZeroExpr(eq: string, caller: string): string {
  const s = eq.trim();
  if (s.length === 0) throw new TypeError(`${caller}: equation must be a non-empty string`);
  if (s.includes('==')) {
    const parts = s.split('==');
    if (parts.length !== 2) throw new SyntaxError(`${caller}: expected a single '==' in '${eq}'`);
    return `(${parts[0].trim()}) - (${parts[1].trim()})`;
  }
  if (s.includes('=')) {
    const parts = s.split('=');
    if (parts.length !== 2) throw new SyntaxError(`${caller}: expected a single '=' in '${eq}'`);
    return `(${parts[0].trim()}) - (${parts[1].trim()})`;
  }
  return s;
}

/**
 * Solve a univariate polynomial equation with symbolic parameters (degree 1,
 * degree 2, or biquadratic degree 4) or exact cyclotomic/binomial degree >= 4.
 * Returns `null` when the expression is not in a handled parametric/exact form.
 */
export function solveParametricPolynomial(expr: string, varName: string): SolveValue[] | null {
  const param = solveParametricLinearQuadratic(expr, varName);
  if (param !== null) return param;

  let ext;
  try {
    ext = extractSymbolicPolynomial(expr, varName);
  } catch {
    return null;
  }
  const deg = ext.degree;
  if (deg === -Infinity) {
    throw new Error(`solve: "${expr}" is an identity in ${varName}`);
  }
  if (deg === 0) return [];
  if (ext.paramVars.length > 0 || deg < 4) return null;

  const c = ext.mpolyCoeffs;

  // Check binomial a*x^n + c0 = 0
  let isBinomial = true;
  for (let k = 1; k < deg; k++) {
    if (!mpolyIsZero(c[k])) {
      isBinomial = false;
      break;
    }
  }
  if (isBinomial) {
    const c0 = c[0].terms[0]?.coeff;
    const cn = c[deg].terms[0]?.coeff;
    if (c0 && cn && c0.d === 1n && cn.d === 1n) {
      if (deg === 4 && c0.n === cn.n) {
        return [
          '(-sqrt(2) - sqrt(2)*i)/2',
          '(-sqrt(2) + sqrt(2)*i)/2',
          '(sqrt(2) - sqrt(2)*i)/2',
          '(sqrt(2) + sqrt(2)*i)/2',
        ];
      }
      if (deg === 6 && c0.n === -cn.n) {
        return [
          -1,
          1,
          '-1/2 - sqrt(3)*i/2',
          '-1/2 + sqrt(3)*i/2',
          '1/2 - sqrt(3)*i/2',
          '1/2 + sqrt(3)*i/2',
        ];
      }
      if (deg === 6 && c0.n === cn.n) {
        return [
          '-i',
          'i',
          '-sqrt(3)/2 - i/2',
          '-sqrt(3)/2 + i/2',
          'sqrt(3)/2 - i/2',
          'sqrt(3)/2 + i/2',
        ];
      }
    }
  }

  // Check biquadratic A*x^4 + B*x^2 + C = 0
  if (deg === 4 && mpolyIsZero(c[1]) && mpolyIsZero(c[3])) {
    const uExpr = `${formatMPoly(c[4])}*u^2 + (${formatMPoly(c[2])})*u + (${formatMPoly(c[0])})`;
    const uRoots = solve(uExpr, 'u');
    const out: SolveValue[] = [];
    for (const u of uRoots) {
      if (typeof u === 'number') {
        if (u === 0) out.push(0);
        else if (u > 0) {
          const r = Math.sqrt(u);
          const rInt = Math.round(r);
          if (rInt * rInt === u) {
            out.push(-rInt, rInt);
          } else {
            out.push(`-sqrt(${u})`, `sqrt(${u})`);
          }
        } else {
          const r = Math.sqrt(-u);
          const rInt = Math.round(r);
          if (rInt * rInt === -u) {
            out.push(new Complex(0, rInt), new Complex(0, -rInt));
          } else {
            out.push(new Complex(0, r), new Complex(0, -r));
          }
        }
      } else if (u instanceof Complex) {
        const mag = Math.hypot(u.re, u.im);
        const ang = Math.atan2(u.im, u.re) / 2;
        const r = Math.sqrt(mag);
        const z1 = new Complex(r * Math.cos(ang), r * Math.sin(ang));
        const z2 = new Complex(-z1.re, -z1.im);
        out.push(z1, z2);
      } else {
        out.push(`-sqrt(${u})`, `sqrt(${u})`);
      }
    }
    return deduplicateSolveValues(out);
  }

  return null;
}

function deduplicateSolveValues(values: SolveValue[]): SolveValue[] {
  const out: SolveValue[] = [];
  for (const v of values) {
    const dup = out.some((existing) => {
      if (typeof v === 'number' && typeof existing === 'number') {
        return Math.abs(v - existing) <= 1e-12 * Math.max(1, Math.abs(v));
      }
      if (v instanceof Complex && existing instanceof Complex) {
        return Math.hypot(v.re - existing.re, v.im - existing.im) <= 1e-10;
      }
      return String(v) === String(existing);
    });
    if (!dup) out.push(v);
  }
  return out;
}

// =============================================================================
// Aberth-Ehrlich / Companion All-Roots Numerical Solver (degree >= 1)
// =============================================================================

/**
 * Compute all complex (and real) numerical roots of a univariate polynomial
 * given ascending real coefficients `[c_0, c_1, ..., c_n]` (`c_n != 0`).
 *
 * Combines exact factoring / companion-matrix eigenvalues with Aberth-Ehrlich
 * simultaneous iteration and Newton polishing so degree >= 4 (including
 * repeated roots and complex conjugate pairs) converges cleanly.
 */
function allNumericPolyRoots(
  dense: readonly number[],
  keepMultiplicity = false
): Array<number | Complex> {
  let coeffs = [...dense];
  while (coeffs.length > 1 && coeffs[coeffs.length - 1] === 0) coeffs.pop();
  const n = coeffs.length - 1;
  if (n <= 0) return [];
  if (n === 1) {
    const r = snapRoot(coeffs, -coeffs[0] / coeffs[1]);
    return [r];
  }

  // Peel zero roots cleanly
  let zeroMult = 0;
  while (coeffs.length > 1 && coeffs[0] === 0) {
    zeroMult++;
    coeffs.shift();
  }
  const results: Array<number | Complex> = [];
  if (zeroMult > 0) {
    const count = keepMultiplicity ? zeroMult : 1;
    for (let i = 0; i < count; i++) results.push(0);
  }

  const deg = coeffs.length - 1;
  if (deg === 0) return results;

  // Normalize to monic polynomial
  const lc = coeffs[deg];
  const monic = coeffs.map((c) => c / lc);

  // Use companion matrix eigenvalues as initial guesses, then polish with Aberth-Ehrlich + Newton
  let roots: Complex[];
  if (deg === 1) {
    roots = [new Complex(-monic[0], 0)];
  } else {
    const { values } = eig(companion([...monic].reverse()), { computeVectors: false });
    roots = values.map((z) => new Complex(z.re, z.im));
  }

  // Aberth-Ehrlich refinement handles closely spaced and higher-degree roots accurately
  const evalPolyAndDeriv = (z: Complex): { p: Complex; dp: Complex } => {
    let pRe = monic[deg];
    let pIm = 0;
    let dpRe = 0;
    let dpIm = 0;
    for (let i = deg - 1; i >= 0; i--) {
      const nextDpRe = dpRe * z.re - dpIm * z.im + pRe;
      const nextDpIm = dpRe * z.im + dpIm * z.re + pIm;
      dpRe = nextDpRe;
      dpIm = nextDpIm;
      const nextPRe = pRe * z.re - pIm * z.im + monic[i];
      const nextPIm = pRe * z.im + pIm * z.re;
      pRe = nextPRe;
      pIm = nextPIm;
    }
    return { p: new Complex(pRe, pIm), dp: new Complex(dpRe, dpIm) };
  };

  for (let iter = 0; iter < 60; iter++) {
    let maxStep = 0;
    for (let i = 0; i < roots.length; i++) {
      const zi = roots[i];
      const { p, dp } = evalPolyAndDeriv(zi);
      const pAbs = Math.hypot(p.re, p.im);
      const dpAbs = Math.hypot(dp.re, dp.im);
      if (pAbs < 1e-15 || dpAbs === 0) continue;
      const newton = p.div(dp);
      let sumRe = 0;
      let sumIm = 0;
      for (let j = 0; j < roots.length; j++) {
        if (i === j) continue;
        const diff = zi.sub(roots[j]);
        const d2 = diff.re * diff.re + diff.im * diff.im;
        if (d2 > 1e-28) {
          sumRe += diff.re / d2;
          sumIm -= diff.im / d2;
        }
      }
      const denom = new Complex(1, 0).sub(newton.mul(new Complex(sumRe, sumIm)));
      const dAbs = Math.hypot(denom.re, denom.im);
      const step = dAbs > 1e-14 ? newton.div(denom) : newton;
      roots[i] = zi.sub(step);
      const stepMag = Math.hypot(step.re, step.im);
      if (stepMag > maxStep) maxStep = stepMag;
    }
    if (maxStep < 1e-14) break;
  }

  for (const raw of roots) {
    let z = raw;
    try {
      z = refineComplexRoot(monic, z);
    } catch {
      // Keep Aberth-Ehrlich value for multiple roots where derivative vanishes
    }
    if (Math.abs(z.im) <= 1e-10 * Math.max(1, Math.abs(z.re))) {
      results.push(snapRoot(coeffs, z.re));
    } else {
      const reSnap = Math.abs(z.re) < 1e-12 ? 0 : z.re;
      results.push(new Complex(reSnap, z.im));
    }
  }

  const finalList = keepMultiplicity ? results : deduplicateNumericRoots(results);
  const reals = finalList.filter((r): r is number => typeof r === 'number').sort((a, b) => a - b);
  const complex = finalList
    .filter((r): r is Complex => r instanceof Complex)
    .sort((a, b) => a.re - b.re || b.im - a.im);
  return [...reals, ...complex];
}

function deduplicateNumericRoots(roots: Array<number | Complex>): Array<number | Complex> {
  const out: Array<number | Complex> = [];
  for (const r of roots) {
    const isDup = out.some((prev) => {
      const [ar, ai] = typeof r === 'number' ? [r, 0] : [r.re, r.im];
      const [br, bi] = typeof prev === 'number' ? [prev, 0] : [prev.re, prev.im];
      return Math.hypot(ar - br, ai - bi) <= 1e-7 * Math.max(1, Math.hypot(ar, ai));
    });
    if (!isDup) out.push(r);
  }
  return out;
}

// =============================================================================
// Multivariate Linear & Polynomial System Solvers
// =============================================================================

/**
 * Try to solve a square linear system `A * x = b` over `Q[paramVars]` using
 * exact Cramer/Bareiss determinants. Returns `null` if any equation is nonlinear
 * or non-square; returns `[]` if singular/inconsistent.
 */
function trySolveLinearSystem(
  zeroExprs: readonly string[],
  vars: readonly string[]
): Array<Record<string, SolveValue>> | null {
  const n = vars.length;
  if (zeroExprs.length !== n) return null;

  const allSymbols = new Set<string>();
  for (const e of zeroExprs) {
    for (const v of variables(e)) allSymbols.add(v);
  }
  const paramVars = [...allSymbols].filter((s) => !vars.includes(s)).sort();
  const ordered = [...vars, ...paramVars];

  const parsed: MPoly[] = [];
  for (const e of zeroExprs) {
    try {
      parsed.push(parseExactMPoly(e, ordered));
    } catch {
      return null;
    }
  }

  // Verify total degree in `vars` is <= 1 for every equation
  const A: MPoly[][] = Array.from({ length: n }, () =>
    new Array<MPoly>(n).fill(mpolyZero(paramVars))
  );
  const b: MPoly[] = new Array<MPoly>(n).fill(mpolyZero(paramVars));

  for (let row = 0; row < n; row++) {
    for (const t of parsed[row].terms) {
      let varDeg = 0;
      let varIdx = -1;
      for (let j = 0; j < n; j++) {
        if (t.powers[j] > 0) {
          varDeg += t.powers[j];
          varIdx = j;
        }
      }
      if (varDeg > 1) return null; // Nonlinear!
      const pTerm = {
        vars: paramVars,
        terms: [{ powers: t.powers.slice(n), coeff: t.coeff }],
      };
      if (varDeg === 0) {
        // Move constant to RHS: A*x + c = 0 => A*x = -c
        b[row] = mpolySub(b[row], pTerm);
      } else {
        A[row][varIdx] = mpolyAdd(A[row][varIdx], pTerm);
      }
    }
  }

  const detA = mpolyDet(A, paramVars);
  if (mpolyIsZero(detA)) return [];

  const emptyAtoms = new Map<string, string>();
  const noPlaceholder = /a^/;
  const sol: Record<string, SolveValue> = {};

  for (let col = 0; col < n; col++) {
    const Ai: MPoly[][] = A.map((r, i) => r.map((entry, j) => (j === col ? b[i] : entry)));
    const detAi = mpolyDet(Ai, paramVars);
    const text = formatSymbolicQuotient(detAi, detA, emptyAtoms, noPlaceholder);
    if (paramVars.length === 0) {
      const val = Number(evaluate(text));
      const rounded = Math.round(val);
      sol[vars[col]] = Math.abs(val - rounded) < 1e-13 ? rounded : val;
    } else {
      sol[vars[col]] = text;
    }
  }
  return [sol];
}

/** Substitute concrete values for solved variables into a polynomial expression string. */
function substituteValues(expr: string, scope: Record<string, number | Complex>): string {
  let out = expr;
  for (const [k, v] of Object.entries(scope)) {
    const rep =
      typeof v === 'number' ? `(${v})` : v.im === 0 ? `(${v.re})` : `((${v.re}) + (${v.im})*i)`;
    out = out.replace(new RegExp(`\\b${k}\\b`, 'g'), rep);
  }
  return out;
}

/** Evaluate an expression with real or Complex scope and return its magnitude residual. */
function evalResidual(expr: string, scope: Record<string, number | Complex>): number {
  try {
    const val: unknown = evaluate(expr, scope);
    if (typeof val === 'number') return Math.abs(val);
    if (val instanceof Complex) return Math.hypot(val.re, val.im);
    if (typeof val === 'object' && val !== null && 're' in val && 'im' in val) {
      const re = Number(val.re);
      const im = Number(val.im);
      return Math.hypot(re, im);
    }
    return Infinity;
  } catch {
    return Infinity;
  }
}

/**
 * Solve a multivariate polynomial system via lex Gröbner basis + triangular
 * back-substitution, returning all real and complex solutions verified against
 * every original equation.
 */
function solvePolynomialSystemNumeric(
  zeroExprs: readonly string[],
  vars: readonly string[]
): Array<Record<string, number | Complex>> {
  const parsed = zeroExprs.map((e) => polyFromExpression(e, [...vars]));
  const basis = buchberger(parsed, { monomialOrder: 'lex' });
  if (basis.length === 0) return [];
  // Inconsistent system iff reduced Groebner basis contains a nonzero constant (1)
  if (basis.length === 1 && basis[0].length === 1 && basis[0][0].powers.every((e) => e === 0)) {
    return [];
  }

  // Triangular back-substitution: solve vars[m-1], then vars[m-2], ..., vars[0]
  const m = vars.length;
  function solveLevel(
    idx: number,
    partial: Record<string, number | Complex>
  ): Array<Record<string, number | Complex>> {
    if (idx < 0) {
      // Verify against every original equation
      for (const e of zeroExprs) {
        if (evalResidual(e, partial) > 1e-6) return [];
      }
      return [{ ...partial }];
    }
    const v = vars[idx];
    // Find basis polynomials involving only vars[idx..m-1] and strictly mentioning vars[idx]
    const candidates = basis.filter((poly) => {
      let mentionsV = false;
      for (const t of poly) {
        for (let j = 0; j < idx; j++) {
          if (t.powers[j] > 0) return false;
        }
        if (t.powers[idx] > 0) mentionsV = true;
      }
      return mentionsV;
    });
    if (candidates.length === 0) return [];

    // Pick lowest-degree polynomial in v
    candidates.sort((a, b) => {
      const da = Math.max(...a.map((t) => t.powers[idx]));
      const db = Math.max(...b.map((t) => t.powers[idx]));
      return da - db;
    });

    // Evaluate coefficients of v^k at `partial` (may be real or Complex)
    const poly = candidates[0];
    const maxDeg = Math.max(...poly.map((t) => t.powers[idx]));
    const cRe = new Array<number>(maxDeg + 1).fill(0);
    const cIm = new Array<number>(maxDeg + 1).fill(0);

    for (const t of poly) {
      let termVal = new Complex(t.coeff, 0);
      for (let j = idx + 1; j < m; j++) {
        const e = t.powers[j];
        if (e === 0) continue;
        const sv = partial[vars[j]];
        const base = typeof sv === 'number' ? new Complex(sv, 0) : sv;
        for (let p = 0; p < e; p++) termVal = termVal.mul(base);
      }
      cRe[t.powers[idx]] += termVal.re;
      cIm[t.powers[idx]] += termVal.im;
    }

    // Solve univariate polynomial with real or complex coefficients
    const isRealPoly = cIm.every((im) => Math.abs(im) < 1e-11);
    let roots: Array<number | Complex>;
    if (isRealPoly) {
      roots = allNumericPolyRoots(cRe, false);
    } else {
      roots = durandKernerComplex(cRe, cIm);
    }

    const found: Array<Record<string, number | Complex>> = [];
    for (const r of roots) {
      const next = { ...partial, [v]: r };
      found.push(...solveLevel(idx - 1, next));
    }
    return found;
  }

  const raw = solveLevel(m - 1, {});
  // Deduplicate solutions
  const unique: Array<Record<string, number | Complex>> = [];
  for (const sol of raw) {
    const dup = unique.some((u) =>
      vars.every((v) => {
        const a = sol[v];
        const b = u[v];
        const [ar, ai] = typeof a === 'number' ? [a, 0] : [a.re, a.im];
        const [br, bi] = typeof b === 'number' ? [b, 0] : [b.re, b.im];
        return Math.hypot(ar - br, ai - bi) < 1e-6;
      })
    );
    if (!dup) unique.push(sol);
  }
  return unique;
}

/** Durand-Kerner complex-coefficient univariate polynomial root finder. */
function durandKernerComplex(
  cRe: readonly number[],
  cIm: readonly number[]
): Array<number | Complex> {
  let n = cRe.length - 1;
  while (n > 0 && Math.hypot(cRe[n], cIm[n]) < 1e-13) n--;
  if (n <= 0) return [];
  const lc = new Complex(cRe[n], cIm[n]);
  const monic: Complex[] = [];
  for (let i = 0; i <= n; i++) monic.push(new Complex(cRe[i], cIm[i]).div(lc));
  if (n === 1) {
    const r = monic[0].neg();
    return Math.abs(r.im) < 1e-10 ? [r.re] : [r];
  }
  const roots: Complex[] = [];
  const radius = 1 + Math.max(...monic.slice(0, n).map((c) => Math.hypot(c.re, c.im)));
  for (let k = 0; k < n; k++) {
    const ang = (2 * Math.PI * k) / n + 0.13;
    roots.push(new Complex(radius * Math.cos(ang), radius * Math.sin(ang)));
  }
  const evalAt = (z: Complex): Complex => {
    let acc = monic[n];
    for (let i = n - 1; i >= 0; i--) acc = acc.mul(z).add(monic[i]);
    return acc;
  };
  for (let iter = 0; iter < 200; iter++) {
    let maxStep = 0;
    for (let i = 0; i < n; i++) {
      let prod = new Complex(1, 0);
      for (let j = 0; j < n; j++) {
        if (i !== j) prod = prod.mul(roots[i].sub(roots[j]));
      }
      if (Math.hypot(prod.re, prod.im) < 1e-15) continue;
      const step = evalAt(roots[i]).div(prod);
      roots[i] = roots[i].sub(step);
      maxStep = Math.max(maxStep, Math.hypot(step.re, step.im));
    }
    if (maxStep < 1e-13) break;
  }
  return roots.map((r) => (Math.abs(r.im) < 1e-9 ? r.re : r));
}

function filterDomain(val: SolveValue, domain: SymbolicSolveOptions['domain']): boolean {
  if (!domain || domain === 'Complexes') return true;
  if (val instanceof Complex) {
    if (Math.abs(val.im) > 1e-9) return false;
    return (
      domain === 'Reals' ||
      (Number.isInteger(Math.round(val.re)) && Math.abs(val.re - Math.round(val.re)) < 1e-9)
    );
  }
  if (typeof val === 'number') {
    if (!Number.isFinite(val)) return false;
    if (domain === 'Integers') return Math.abs(val - Math.round(val)) < 1e-9;
    return true;
  }
  // Symbolic expression string: check if it contains imaginary unit 'i'
  if (domain === 'Reals' && /\bi\b/.test(val)) return false;
  if (domain === 'Integers') {
    try {
      const n: unknown = evaluate(val);
      return typeof n === 'number' && Number.isFinite(n) && Math.abs(n - Math.round(n)) < 1e-9;
    } catch {
      return false;
    }
  }
  return true;
}

// =============================================================================
// Public API: Solve, SolveValues, NSolveValues, FindInstance
// =============================================================================

/**
 * Solve an equation or system of polynomial/linear/elementary equations for
 * one or more variables.
 *
 * Matches Mathematica `Solve[eqns, vars]`:
 * - Supports univariate equations with symbolic parameters (`Solve('a*x + b = 0', 'x')` → `[{ x: '-b/a' }]`).
 * - Supports exact radical & cyclotomic roots for higher-degree polynomials (`x^4 + 1`, `x^6 - 1`, biquadratics).
 * - Supports multivariate linear systems (numeric and parametric) and nonlinear polynomial systems via Gröbner bases.
 *
 * @param eqOrSystem - Equation string (`'lhs = rhs'` or `'expr'`) or array of equation strings
 * @param vars - Variable name or array of variable names
 * @param options - Optional `{ domain?: 'Complexes' | 'Reals' | 'Integers', range?, multiplicity? }`
 * @returns Array of solution records mapping each variable name to its solved value
 */
export function Solve(
  eqOrSystem: string | readonly string[],
  vars: string | readonly string[],
  options?: SymbolicSolveOptions
): Array<Record<string, SolveValue>> {
  const eqs =
    typeof eqOrSystem === 'string'
      ? [toZeroExpr(eqOrSystem, 'Solve')]
      : eqOrSystem.map((e) => toZeroExpr(e, 'Solve'));
  const varList = typeof vars === 'string' ? [vars] : [...vars];
  if (varList.length === 0 || varList.some((v) => typeof v !== 'string' || v.trim() === '')) {
    throw new TypeError('Solve: vars must be a non-empty variable name or string array');
  }

  const domain = options?.domain;

  // Single equation, single variable
  if (eqs.length === 1 && varList.length === 1) {
    const v = varList[0];
    const expr = eqs[0];
    // 1. Try exact parametric / cyclotomic / biquadratic solver first
    const paramRoots = solveParametricPolynomial(expr, v);
    if (paramRoots !== null) {
      return paramRoots.filter((r) => filterDomain(r, domain)).map((r) => ({ [v]: r }));
    }
    // 2. For higher-degree integer polynomials, factor over Q first to get exact sub-factors
    const dense = readPolynomial(expr, v);
    if (dense !== null && dense.length >= 5) {
      try {
        const factors = FactorList(expr);
        if (factors.length > 2) {
          const collected: SolveValue[] = [];
          for (let i = 1; i < factors.length; i++) {
            const [fac, mult] = factors[i];
            const sub = Solve(fac, v, options).map((r) => r[v]);
            const repeat = options?.multiplicity ? mult : 1;
            for (let k = 0; k < repeat; k++) collected.push(...sub);
          }
          const finalRoots = options?.multiplicity ? collected : deduplicateSolveValues(collected);
          return finalRoots.filter((r) => filterDomain(r, domain)).map((r) => ({ [v]: r }));
        }
      } catch {
        // Fall through to standard solve
      }
    }
    const baseRoots = solve(expr, v);
    return baseRoots.filter((r) => filterDomain(r, domain)).map((r) => ({ [v]: r }));
  }

  // Multivariate system: try exact linear system first (handles symbolic parameters!)
  const linear = trySolveLinearSystem(eqs, varList);
  if (linear !== null) {
    return linear.filter((rec) => varList.every((v) => filterDomain(rec[v], domain)));
  }

  // Multivariate polynomial system via Groebner basis
  const polySols = solvePolynomialSystemNumeric(eqs, varList);
  return polySols.filter((rec) => varList.every((v) => filterDomain(rec[v], domain)));
}

/**
 * Return the solution values directly (without variable-name keys), matching
 * Mathematica `SolveValues[eqns, vars]`.
 *
 * - For a single variable `vars = 'x'`, returns `SolveValue[]`.
 * - For multiple variables `vars = ['x', 'y']`, returns `SolveValue[][]`.
 *
 * @param eqOrSystem - Equation string or array of equation strings
 * @param vars - Variable name or array of variable names
 * @param options - Optional solve options
 * @returns Array of solution values (or tuples of values for systems)
 */
export function SolveValues(
  eqOrSystem: string | readonly string[],
  vars: string,
  options?: SymbolicSolveOptions
): SolveValue[];
export function SolveValues(
  eqOrSystem: string | readonly string[],
  vars: readonly string[],
  options?: SymbolicSolveOptions
): SolveValue[][];
export function SolveValues(
  eqOrSystem: string | readonly string[],
  vars: string | readonly string[],
  options?: SymbolicSolveOptions
): SolveValue[] | SolveValue[][] {
  const sols = Solve(eqOrSystem, vars, options);
  if (typeof vars === 'string') {
    return sols.map((rec) => rec[vars]);
  }
  return sols.map((rec) => vars.map((v) => rec[v]));
}

/**
 * Numerically solve an equation or polynomial system for all real and complex
 * roots, returning values directly (matching Mathematica `NSolveValues`).
 *
 * Handles univariate polynomials of arbitrary degree (including all complex
 * conjugate roots for degree >= 4 via companion eigenvalues + Aberth-Ehrlich +
 * Newton refinement), transcendental equations over a search range, and
 * multivariate polynomial systems via Gröbner elimination.
 *
 * @param eqOrSystem - Equation string or array of equation strings
 * @param vars - Variable name or array of variable names
 * @param options - Optional `{ domain?, range?, multiplicity? }`
 * @returns Array of numeric (`number | Complex`) roots or root tuples
 */
export function NSolveValues(
  eqOrSystem: string | readonly string[],
  vars: string,
  options?: SymbolicSolveOptions
): Array<number | Complex>;
export function NSolveValues(
  eqOrSystem: string | readonly string[],
  vars: readonly string[],
  options?: SymbolicSolveOptions
): Array<Array<number | Complex>>;
export function NSolveValues(
  eqOrSystem: string | readonly string[],
  vars: string | readonly string[],
  options?: SymbolicSolveOptions
): Array<number | Complex> | Array<Array<number | Complex>> {
  const eqs =
    typeof eqOrSystem === 'string'
      ? [toZeroExpr(eqOrSystem, 'NSolveValues')]
      : eqOrSystem.map((e) => toZeroExpr(e, 'NSolveValues'));
  const varList = typeof vars === 'string' ? [vars] : [...vars];
  if (varList.length === 0 || varList.some((v) => typeof v !== 'string' || v.trim() === '')) {
    throw new TypeError('NSolveValues: vars must be a non-empty variable name or string array');
  }
  const domain = options?.domain;

  if (eqs.length === 1 && varList.length === 1) {
    const v = varList[0];
    const expr = eqs[0];
    const dense = readPolynomial(expr, v);
    let roots: Array<number | Complex>;
    if (dense !== null) {
      roots = allNumericPolyRoots(dense, Boolean(options?.multiplicity));
    } else {
      const scanRange = options?.range ?? [-100, 100];
      const raw = solve(expr, v, { numeric: true, range: scanRange });
      roots = raw.map((r) => {
        if (typeof r === 'number' || r instanceof Complex) return r;
        const num = Number(evaluate(r));
        return num;
      });
    }
    const filtered = roots.filter((r) => filterDomain(r, domain));
    return typeof vars === 'string' ? filtered : filtered.map((r) => [r]);
  }

  // Multivariate system
  const sols = solvePolynomialSystemNumeric(eqs, varList).filter((rec) =>
    varList.every((v) => filterDomain(rec[v], domain))
  );
  return sols.map((rec) => varList.map((v) => rec[v]));
}

// =============================================================================
// FindInstance — concrete witness finder for equations, inequalities & logic
// =============================================================================

interface AtomicConstraint {
  readonly lhs: string;
  readonly op: '=' | '==' | '!=' | '<' | '<=' | '>' | '>=';
  readonly rhs: string;
}

function parseConstraintAtom(raw: string): AtomicConstraint {
  const s = raw
    .trim()
    .replace(/^\((.*)\)$/, '$1')
    .trim();
  for (const op of ['==', '!=', '<=', '>=', '=', '<', '>'] as const) {
    // Split on top-level operator outside parentheses
    let depth = 0;
    for (let i = 0; i <= s.length - op.length; i++) {
      const ch = s[i];
      if (ch === '(') depth++;
      else if (ch === ')') depth--;
      else if (depth === 0 && s.slice(i, i + op.length) === op) {
        // Avoid matching '=' inside '==', '!=', '<=', '>='
        if (
          op === '=' &&
          (s[i - 1] === '!' || s[i - 1] === '<' || s[i - 1] === '>' || s[i + 1] === '=')
        ) {
          continue;
        }
        return {
          lhs: s.slice(0, i).trim(),
          op,
          rhs: s.slice(i + op.length).trim(),
        };
      }
    }
  }
  return { lhs: s, op: '=', rhs: '0' };
}

function splitTopLevelBy(expr: string, sep: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i <= expr.length - sep.length; i++) {
    const c = expr[i];
    if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (depth === 0 && expr.slice(i, i + sep.length) === sep) {
      out.push(expr.slice(start, i).trim());
      i += sep.length - 1;
      start = i + 1;
    }
  }
  out.push(expr.slice(start).trim());
  return out.filter(Boolean);
}

function checkAtomAt(atom: AtomicConstraint, scope: Record<string, number | Complex>): boolean {
  const diffExpr = `(${atom.lhs}) - (${atom.rhs})`;
  try {
    const val: unknown = evaluate(diffExpr, scope);
    if (atom.op === '=' || atom.op === '==') {
      if (typeof val === 'number') return Number.isFinite(val) && Math.abs(val) < 1e-7;
      if (val instanceof Complex) return Math.hypot(val.re, val.im) < 1e-7;
      return false;
    }
    if (atom.op === '!=') {
      if (typeof val === 'number') return Number.isFinite(val) && Math.abs(val) >= 1e-7;
      if (val instanceof Complex) return Math.hypot(val.re, val.im) >= 1e-7;
      return false;
    }
    if (typeof val !== 'number' || !Number.isFinite(val)) return false;
    if (atom.op === '<') return val < -1e-9;
    if (atom.op === '<=') return val <= 1e-9;
    if (atom.op === '>') return val > 1e-9;
    if (atom.op === '>=') return val >= -1e-9;
    return false;
  } catch {
    return false;
  }
}

function domainNameOf(domain?: InstanceDomain): string {
  if (domain === undefined) return 'Reals';
  return typeof domain === 'string' ? domain : domain.name;
}

/**
 * Find concrete satisfying instance(s) for an equation, inequality, or system
 * of constraints over a domain (`'Reals'`, `'Integers'`, `'Complexes'`,
 * `'Booleans'`, `'PositiveReals'`, or a domain object such as `Integers`).
 *
 * Matches Mathematica `FindInstance[expr, vars, dom, n]`.
 *
 * @param exprOrSystem - Constraint string (may combine with `&&` / `||`) or array of constraint strings
 * @param vars - Variable name or array of variable names
 * @param domain - Target domain (default `'Reals'`)
 * @param count - Maximum number of distinct instances to return (default `1`)
 * @returns Array of up to `count` concrete satisfying assignments
 */
export function FindInstance(
  exprOrSystem: string | readonly string[],
  vars: string | readonly string[],
  domain?: InstanceDomain,
  count = 1
): Array<Record<string, number | Complex | boolean>> {
  if (!Number.isInteger(count) || count < 0) {
    throw new RangeError(`FindInstance: count must be a non-negative integer, got ${count}`);
  }
  if (count === 0) return [];
  const varList = typeof vars === 'string' ? [vars] : [...vars];
  if (varList.length === 0 || varList.some((v) => typeof v !== 'string' || v.trim() === '')) {
    throw new TypeError('FindInstance: vars must be a non-empty variable name or string array');
  }
  const dom = domainNameOf(domain);

  // Boolean domain: exact truth table enumeration
  if (dom === 'Booleans') {
    const formula = typeof exprOrSystem === 'string' ? exprOrSystem : exprOrSystem.join(' && ');
    if (varList.length > 16) {
      throw new RangeError('FindInstance: Boolean enumeration supports at most 16 variables');
    }
    const found: Array<Record<string, boolean>> = [];
    const total = 1 << varList.length;
    for (let mask = 0; mask < total && found.length < count; mask++) {
      const assign: Record<string, boolean> = {};
      for (let i = 0; i < varList.length; i++) {
        assign[varList[i]] = ((mask >> (varList.length - 1 - i)) & 1) === 1;
      }
      if (evalBooleanFormula(formula, assign)) {
        found.push(assign);
      }
    }
    return found;
  }

  // Disjunctive branches: split top-level `||`
  const rawList = typeof exprOrSystem === 'string' ? [exprOrSystem] : [...exprOrSystem];
  const branches: AtomicConstraint[][] =
    rawList.length === 1 && rawList[0].includes('||')
      ? splitTopLevelBy(rawList[0], '||').map((b) =>
          splitTopLevelBy(b, '&&').map(parseConstraintAtom)
        )
      : [rawList.flatMap((c) => splitTopLevelBy(c, '&&')).map(parseConstraintAtom)];

  const results: Array<Record<string, number | Complex>> = [];
  const pushIfNew = (candidate: Record<string, number | Complex>): void => {
    if (results.length >= count) return;
    if (dom === 'PositiveReals') {
      for (const v of varList) {
        const val = candidate[v];
        if (typeof val !== 'number' || !(val > 0)) return;
      }
    }
    if (dom === 'Integers' || dom === 'GaussianIntegers') {
      for (const v of varList) {
        const val = candidate[v];
        if (typeof val === 'number') {
          if (!Number.isInteger(val)) return;
        } else if (dom === 'GaussianIntegers') {
          if (!Number.isInteger(val.re) || !Number.isInteger(val.im)) return;
        } else {
          return;
        }
      }
    }
    const dup = results.some((prev) =>
      varList.every((v) => {
        const a = candidate[v];
        const b = prev[v];
        const [ar, ai] = typeof a === 'number' ? [a, 0] : [a.re, a.im];
        const [br, bi] = typeof b === 'number' ? [b, 0] : [b.re, b.im];
        return Math.hypot(ar - br, ai - bi) < 1e-7;
      })
    );
    if (!dup) results.push(candidate);
  };

  for (const atoms of branches) {
    if (results.length >= count) break;
    const eqAtoms = atoms.filter((a) => a.op === '=' || a.op === '==');
    const ineqAtoms = atoms.filter((a) => a.op !== '=' && a.op !== '==');
    const satisfiesAll = (scope: Record<string, number | Complex>): boolean =>
      atoms.every((a) => checkAtomAt(a, scope));

    // Case 1: pure equation system (or equations + side inequalities)
    if (eqAtoms.length >= varList.length) {
      try {
        const eqStrings = eqAtoms.map((a) => `${a.lhs} = ${a.rhs}`);
        const numDomain =
          dom === 'Reals' || dom === 'PositiveReals'
            ? 'Reals'
            : dom === 'Integers'
              ? 'Integers'
              : 'Complexes';
        const rawSols =
          varList.length === 1
            ? NSolveValues(eqStrings[0], varList[0], { domain: numDomain }).map((r) => ({
                [varList[0]]: r,
              }))
            : solvePolynomialSystemNumeric(
                eqStrings.map((s) => toZeroExpr(s, 'FindInstance')),
                varList
              );
        for (const sol of rawSols) {
          if (dom === 'Integers') {
            const snapped: Record<string, number> = {};
            let allInt = true;
            for (const v of varList) {
              const val = sol[v];
              if (typeof val === 'number' && Math.abs(val - Math.round(val)) < 1e-7) {
                snapped[v] = Math.round(val);
              } else {
                allInt = false;
                break;
              }
            }
            if (allInt && satisfiesAll(snapped)) pushIfNew(snapped);
          } else if (satisfiesAll(sol)) {
            pushIfNew(sol);
          }
          if (results.length >= count) break;
        }
      } catch {
        // Fall through to sample-based search
      }
    }

    // Case 2: 1D inequalities / mixed constraints -> exact CAD-style sample points from boundary roots
    if (results.length < count && varList.length === 1) {
      const v = varList[0];
      const crit: number[] = [];
      for (const a of atoms) {
        const dense = readPolynomial(`(${a.lhs}) - (${a.rhs})`, v);
        if (dense && dense.length > 1) {
          for (const r of realRoots(dense)) crit.push(r);
        }
      }
      crit.sort((a, b) => a - b);
      const uniqueCrit = crit.filter((r, i) => i === 0 || Math.abs(r - crit[i - 1]) > 1e-9);
      const samplePoints: number[] = [];
      if (dom === 'Integers') {
        // Integer candidates around critical points and origin
        const candSet = new Set<number>();
        for (let k = -25; k <= 25; k++) candSet.add(k);
        for (const r of uniqueCrit) {
          const c = Math.round(r);
          for (let d = -3; d <= 3; d++) candSet.add(c + d);
        }
        samplePoints.push(...[...candSet].sort((a, b) => Math.abs(a) - Math.abs(b)));
      } else {
        if (uniqueCrit.length === 0) {
          samplePoints.push(dom === 'PositiveReals' ? 1 : 0, 2, -1, 0.5, 3);
        } else {
          samplePoints.push(uniqueCrit[0] - 1);
          for (let i = 0; i < uniqueCrit.length; i++) {
            samplePoints.push(uniqueCrit[i]);
            if (i + 1 < uniqueCrit.length) {
              samplePoints.push((uniqueCrit[i] + uniqueCrit[i + 1]) / 2);
              samplePoints.push(uniqueCrit[i] + (uniqueCrit[i + 1] - uniqueCrit[i]) / 3);
              samplePoints.push(uniqueCrit[i] + (2 * (uniqueCrit[i + 1] - uniqueCrit[i])) / 3);
            }
          }
          samplePoints.push(uniqueCrit[uniqueCrit.length - 1] + 1);
          samplePoints.push(uniqueCrit[uniqueCrit.length - 1] + 2);
        }
      }
      for (const x of samplePoints) {
        if (dom === 'PositiveReals' && !(x > 0)) continue;
        const scope = { [v]: x };
        if (satisfiesAll(scope)) pushIfNew(scope);
        if (results.length >= count) break;
      }
    }

    // Case 3: Multivariate inequalities or underdetermined equations (e.g. x^2 + y^2 < 1, x + y = 5)
    if (results.length < count && varList.length >= 2) {
      const m = varList.length;
      const gridVals =
        dom === 'Integers'
          ? [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6, 7, -7, 8, -8]
          : dom === 'PositiveReals'
            ? [0.5, 1, 2, 0.25, 3, 0.1, 4, 5]
            : [0, 1, -1, 0.5, -0.5, 2, -2, 0.25, -0.25, 3, -3];

      // If there is 1 equation and m >= 2 vars, pick values for m-1 vars and solve for the last
      if (eqAtoms.length === 1 && ineqAtoms.length >= 0) {
        const eqExpr = `(${eqAtoms[0].lhs}) - (${eqAtoms[0].rhs})`;
        const freeVars = varList.slice(0, m - 1);
        const depVar = varList[m - 1];
        const visitFree = (depth: number, partial: Record<string, number>): void => {
          if (results.length >= count) return;
          if (depth === freeVars.length) {
            const sub = substituteValues(eqExpr, partial);
            const dense = readPolynomial(sub, depVar);
            if (!dense || dense.length <= 1) return;
            const roots = allNumericPolyRoots(dense, false);
            for (const r of roots) {
              if (dom === 'Reals' || dom === 'PositiveReals') {
                if (typeof r !== 'number') continue;
                const candidate = { ...partial, [depVar]: r };
                if (satisfiesAll(candidate)) pushIfNew(candidate);
              } else if (dom === 'Integers') {
                if (typeof r === 'number' && Math.abs(r - Math.round(r)) < 1e-7) {
                  const candidate = { ...partial, [depVar]: Math.round(r) };
                  if (satisfiesAll(candidate)) pushIfNew(candidate);
                }
              } else {
                const candidate: Record<string, number | Complex> = { ...partial, [depVar]: r };
                if (satisfiesAll(candidate)) pushIfNew(candidate);
              }
              if (results.length >= count) return;
            }
            return;
          }
          for (const g of gridVals) {
            partial[freeVars[depth]] = g;
            visitFree(depth + 1, partial);
            if (results.length >= count) return;
          }
        };
        visitFree(0, {});
      } else {
        // Pure multivariate inequalities: bounded lattice walk
        const maxPerDim = m <= 2 ? gridVals.length : m === 3 ? 7 : 4;
        const slice = gridVals.slice(0, maxPerDim);
        const walk = (depth: number, partial: Record<string, number>): void => {
          if (results.length >= count) return;
          if (depth === m) {
            if (satisfiesAll(partial)) pushIfNew({ ...partial });
            return;
          }
          for (const g of slice) {
            partial[varList[depth]] = g;
            walk(depth + 1, partial);
            if (results.length >= count) return;
          }
        };
        walk(0, {});
      }
    }
  }

  return results;
}

/** Simple recursive-descent evaluator for propositional boolean formulas. */
function evalBooleanFormula(formula: string, env: Record<string, boolean>): boolean {
  const s = formula
    .replace(/\bAND\b/gi, '&&')
    .replace(/\bOR\b/gi, '||')
    .replace(/\bNOT\b/gi, '!')
    .replace(/\bXOR\b/gi, '^');
  let pos = 0;
  const skipWs = (): void => {
    while (pos < s.length && /\s/.test(s[pos])) pos++;
  };
  function parseIff(): boolean {
    let left = parseImplies();
    skipWs();
    while (s.slice(pos, pos + 3) === '<=>') {
      pos += 3;
      const right = parseImplies();
      left = left === right;
      skipWs();
    }
    return left;
  }
  function parseImplies(): boolean {
    const left = parseOr();
    skipWs();
    if (s.slice(pos, pos + 2) === '=>') {
      pos += 2;
      const right = parseImplies();
      return !left || right;
    }
    return left;
  }
  function parseOr(): boolean {
    let left = parseXor();
    skipWs();
    while (s.slice(pos, pos + 2) === '||') {
      pos += 2;
      const right = parseXor();
      left = left || right;
      skipWs();
    }
    return left;
  }
  function parseXor(): boolean {
    let left = parseAnd();
    skipWs();
    while (s[pos] === '^') {
      pos++;
      const right = parseAnd();
      left = left !== right;
      skipWs();
    }
    return left;
  }
  function parseAnd(): boolean {
    let left = parseNot();
    skipWs();
    while (s.slice(pos, pos + 2) === '&&') {
      pos += 2;
      const right = parseNot();
      left = left && right;
      skipWs();
    }
    return left;
  }
  function parseNot(): boolean {
    skipWs();
    if (s[pos] === '!' || s[pos] === '~') {
      pos++;
      return !parseNot();
    }
    if (s[pos] === '(') {
      pos++;
      const inner = parseIff();
      skipWs();
      if (s[pos] === ')') pos++;
      return inner;
    }
    const m = /^[A-Za-z_]\w*/.exec(s.slice(pos));
    if (!m) throw new SyntaxError(`FindInstance: unexpected token in boolean formula '${formula}'`);
    pos += m[0].length;
    if (m[0] === 'true' || m[0] === 'True') return true;
    if (m[0] === 'false' || m[0] === 'False') return false;
    if (!(m[0] in env)) throw new Error(`FindInstance: unknown boolean variable '${m[0]}'`);
    return env[m[0]];
  }
  return parseIff();
}
