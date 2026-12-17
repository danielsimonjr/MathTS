import { evaluate, parse } from '../../factories/evaluate.js';
import { euclidSnap } from '@danielsimonjr/mathts-arithmetic/internal';
import {
  polyFromExpression,
  buchberger,
  polyToString as idealPolyToString,
} from '../../typed/polynomial/ideal.js';
import { Complex } from '@danielsimonjr/mathts-core';
import { renderPolynomial } from '../../typed/polynomial/render.js';
import { gcdNumber } from '@danielsimonjr/mathts-core/internal';
import { evalAt, formatCoeff, evalWith, type ParsedNode as MathNode } from './helpers.js';
import { limit, partialDerivative } from './calculus.js';
import { hasInseparablePoles } from './transforms.js';
import { solve, readPolynomial } from './solver.js';
import { parseTree } from './internal.js';

/** Double-precision numeric value used by the CAS. */
type f64 = number;

// =============================================================================
// ADVANCED (8 functions)
// =============================================================================

/**
 * Compute the asymptotic expansion of an expression.
 *
 * Finds the leading-order behavior as the variable approaches
 * the specified limit (typically infinity).
 *
 * @param expr - Expression string
 * @param varName - Variable name
 * @param towards - Limit point (default: Infinity)
 * @returns Object with leadingTerm and order
 *
 * @example
 * asymptotic('(x^2 + 1) / x', 'x', Infinity)
 * // => { leadingTerm: 'x', order: 1 }
 */
export function asymptotic(
  expr: string,
  varName: string,
  towards: f64 = Infinity
): { leadingTerm: string; order: f64; coefficient: f64 } {
  if (towards === Infinity || towards === -Infinity) {
    // Find the growth rate by evaluating at large values
    const x1 = 100;
    const x2 = 1000;
    const x3 = 10000;

    const f1 = evalAt(expr, varName, x1);
    const f2 = evalAt(expr, varName, x2);
    const f3 = evalAt(expr, varName, x3);

    // Estimate order: f(x) ~ c * x^n => log(f) ~ log(c) + n*log(x)
    // n ~ (log(f2) - log(f1)) / (log(x2) - log(x1))
    if (Math.abs(f1) < 1e-15 || Math.abs(f2) < 1e-15) {
      return { leadingTerm: '0', order: -Infinity, coefficient: 0 };
    }

    const logRatio1 = Math.log(Math.abs(f2) / Math.abs(f1)) / Math.log(x2 / x1);
    const logRatio2 = Math.log(Math.abs(f3) / Math.abs(f2)) / Math.log(x3 / x2);

    // Average and round to nearest half-integer
    const avgOrder = (logRatio1 + logRatio2) / 2;
    const roundedOrder = Math.round(avgOrder * 2) / 2;
    const coefficient = f3 / Math.pow(x3, roundedOrder);

    let leadingTerm: string;
    if (roundedOrder === 0) {
      leadingTerm = formatCoeff(coefficient);
    } else if (roundedOrder === 1) {
      leadingTerm = `${formatCoeff(coefficient)}*${varName}`;
    } else {
      leadingTerm = `${formatCoeff(coefficient)}*${varName}^${roundedOrder}`;
    }

    return { leadingTerm, order: roundedOrder, coefficient };
  }

  // Near a finite point: compute the limit
  const lim = limit(expr, varName, towards);
  return { leadingTerm: formatCoeff(lim), order: 0, coefficient: lim };
}

/**
 * Compute a Groebner basis for a system of polynomial equations.
 *
 * Implements Buchberger's algorithm for small systems (up to 3 variables,
 * low degree). Polynomials are represented as expression strings set to 0.
 *
 * This is a simplified implementation that works with monomials represented
 * internally as coefficient maps.
 *
 * @param polys - Array of polynomial expression strings
 * @param vars - Variable names
 * @returns Array of Groebner basis polynomial strings
 *
 * @example
 * groebnerBasis(['x^2 + y - 1', 'x + y^2 - 1'], ['x', 'y'])
 */
export function groebnerBasis(polys: string[], vars: string[]): string[] {
  // B-5: real Buchberger over an EXACT AST-parsed representation. The former
  // implementation returned the inputs "normalized" (no S-polynomials at all)
  // through an evaluation-based coefficient extractor that could not tell x
  // from x² — ⟨x²+y²−1, x−y⟩ came back containing x+y−1, which does not even
  // vanish on the system's solutions. See typed/polynomial/ideal.ts.
  const parsed = polys.map((s) => polyFromExpression(s, vars));
  const basis = buchberger(parsed);
  return basis.map((b) => idealPolyToString(b, vars));
}

/**
 * Compute the minimal polynomial of a numerical algebraic expression.
 *
 * Given a numerical value (expressed as a string that evaluates to a number),
 * attempts to find a polynomial with integer coefficients that has this
 * value as a root.
 *
 * Uses the LLL-like approach of checking polynomials of increasing degree.
 *
 * @param expr - Expression string that evaluates to a number
 * @param varName - Variable name for the resulting polynomial
 * @returns Minimal polynomial as a string, or null if not found
 *
 * @example
 * minimalPolynomial('sqrt(2)', 'x')  // => 'x^2 - 2'
 * minimalPolynomial('1.618033988749895', 'x') // => 'x^2 - x - 1' (golden ratio)
 */
export function minimalPolynomial(expr: string, varName: string): string | null {
  const alpha = evaluate(expr) as f64;
  if (!isFinite(alpha)) return null;

  // Check if alpha is rational (integer or simple fraction)
  for (let den = 1; den <= 100; den++) {
    const num = Math.round(alpha * den);
    if (Math.abs(alpha - num / den) < 1e-12) {
      // alpha = num/den, so den*x - num = 0
      return renderPolynomial(
        [
          { exps: [1], coeff: String(den) },
          { exps: [0], coeff: String(-num) },
        ],
        [varName]
      );
    }
  }

  // Try degree 2: a*x^2 + b*x + c = 0
  // alpha^2, alpha, 1 should be linearly dependent over Q
  const powers = [1, alpha, alpha * alpha, alpha * alpha * alpha, alpha ** 4];

  // Integer relation detection (simplified PSLQ-like)
  for (let deg = 2; deg <= 6; deg++) {
    const maxCoeff = 20;
    // Brute force search for small integer coefficients
    const found = findIntegerRelation(powers.slice(0, deg + 1), maxCoeff);
    if (found) {
      // The search returns the first relation it meets, a multiple of the minimal polynomial
      // (`10*x^2 - 20` for sqrt(2)). Divide by the content: the minimal polynomial is primitive.
      const content = found.reduce((g, c) => gcdNumber(g, c), 0) || 1;
      return renderPolynomial(
        found.map((c, k) => ({ exps: [k], coeff: String(c / content) })),
        [varName]
      );
    }
  }

  return null;
}

/**
 * Find an integer relation among the given real numbers.
 * Returns coefficients [a0, a1, ..., an] such that a0*vals[0] + ... + an*vals[n] ~ 0.
 */
function findIntegerRelation(vals: f64[], maxCoeff: number): number[] | null {
  const n = vals.length;
  if (n <= 1) return null;

  // For degree 2 (3 values: 1, alpha, alpha^2)
  if (n <= 3 && maxCoeff <= 20) {
    for (let a = -maxCoeff; a <= maxCoeff; a++) {
      for (let b = -maxCoeff; b <= maxCoeff; b++) {
        for (let c = n > 2 ? -maxCoeff : 0; c <= (n > 2 ? maxCoeff : 0); c++) {
          if (a === 0 && b === 0 && c === 0) continue;
          if (n === 2 && c !== 0) continue;
          const sum = a * vals[0] + b * vals[1] + (n > 2 ? c * vals[2] : 0);
          if (Math.abs(sum) < 1e-9) {
            const coeffs = [a, b];
            if (n > 2) coeffs.push(c);
            // Ensure leading coefficient is positive
            const leading = coeffs[coeffs.length - 1];
            if (leading < 0) return coeffs.map((x) => -x);
            return coeffs;
          }
        }
      }
    }
  }

  // General case: try small coefficients
  if (n > 3) {
    // Simplified search for small coefficients
    const limit = Math.min(maxCoeff, 10);
    const coeffs = new Array(n).fill(0);

    function search(idx: number): number[] | null {
      if (idx === n) {
        if (coeffs.every((c: number) => c === 0)) return null;
        let sum = 0;
        for (let i = 0; i < n; i++) sum += coeffs[i] * vals[i];
        if (Math.abs(sum) < 1e-9) {
          const result = [...coeffs];
          const lastNonZero = result.findLastIndex((c: number) => c !== 0);
          if (lastNonZero >= 0 && result[lastNonZero] < 0) {
            return result.map((c: number) => -c);
          }
          return result;
        }
        return null;
      }
      for (let c = -limit; c <= limit; c++) {
        coeffs[idx] = c;
        const found = search(idx + 1);
        if (found) return found;
      }
      coeffs[idx] = 0;
      return null;
    }

    return search(0);
  }

  return null;
}

// =============================================================================
// Cubic and Quartic radical-form solvers (internal helpers for toRadicals)
// =============================================================================

/**
 * Solve the depressed cubic t³ + pt + q = 0 and return real roots.
 * Uses Cardano's formula when Δ < 0 (one real root) and the trigonometric
 * (Viète) method when Δ > 0 (three distinct real roots).
 *
 * Returns roots sorted ascending.
 */
function depressedCubicRoots(p: f64, q: f64): f64[] {
  // Discriminant: Δ = -4p³ - 27q² (positive → 3 real roots)
  const Delta = -4 * p * p * p - 27 * q * q;

  if (Math.abs(Delta) < 1e-10) {
    // Repeated-root case
    if (Math.abs(q) < 1e-12) {
      // Triple root at 0
      return [0];
    }
    // Double root: t = 3q/p  and simple root: t = -6q/p
    const t1 = (3 * q) / p;
    const t2 = (-6 * q) / p;
    return [t1, t2].sort((a, b) => a - b);
  }

  if (Delta > 0) {
    // Three distinct real roots — trigonometric form (Viète / Cardano-trig)
    // t_k = 2√(-p/3) · cos(⅓ · arccos((3q)/(2p) · √(-3/p)) − 2πk/3)
    const m = 2 * Math.sqrt(-p / 3);
    // clamp to [-1, 1] to guard against tiny floating-point overshoot
    const acosArg = Math.max(-1, Math.min(1, ((3 * q) / (2 * p)) * Math.sqrt(-3 / p)));
    const theta = Math.acos(acosArg) / 3;
    const roots: f64[] = [
      m * Math.cos(theta),
      m * Math.cos(theta - (2 * Math.PI) / 3),
      m * Math.cos(theta - (4 * Math.PI) / 3),
    ];
    return roots.sort((a, b) => a - b);
  }

  // Delta < 0: one real root, two complex conjugates — Cardano's formula
  const sqrtArg = (q / 2) * (q / 2) + (p / 3) * (p / 3) * (p / 3);
  const sqrtVal = Math.sqrt(Math.abs(sqrtArg));
  const u = Math.cbrt(-q / 2 + sqrtVal);
  const v = Math.cbrt(-q / 2 - sqrtVal);
  return [u + v];
}

/**
 * Solve cubic Ax³ + Bx² + Cx + D = 0 and return real roots as radical strings.
 * The five pre-evaluated samples fm2…f2 are used for a fast integer-root
 * short-circuit (rational-roots check on {-2,-1,0,1,2}) before calling the
 * closed-form solver.
 */
function solveCubicRadicals(
  A: f64,
  B: f64,
  C: f64,
  D: f64,
  fm2: f64,
  fm1: f64,
  f0: f64,
  f1: f64,
  f2: f64
): string[] {
  // Fast rational-root short-circuit: if a sample point is an exact root,
  // factor it out and solve the resulting quadratic.
  const candidates: [f64, f64][] = [
    [-2, fm2],
    [-1, fm1],
    [0, f0],
    [1, f1],
    [2, f2],
  ];

  for (const [r, fr] of candidates) {
    if (Math.abs(fr) < 1e-8) {
      // r is a root; divide out (x - r) via synthetic division
      // Ax³ + Bx² + Cx + D = (x - r)(Ax² + (B + rA)x + (C + r(B + rA)))
      const qa = A;
      const qb = B + r * A;
      const qc = C + r * qb;
      // Solve quadratic qa*x² + qb*x + qc = 0
      const disc = qb * qb - 4 * qa * qc;
      const roots: string[] = [formatCoeff(r)];
      if (Math.abs(disc) < 1e-10) {
        roots.push(formatCoeff(-qb / (2 * qa)));
      } else if (disc > 0) {
        const s = Math.sqrt(disc);
        roots.push(formatCoeff((-qb + s) / (2 * qa)));
        roots.push(formatCoeff((-qb - s) / (2 * qa)));
      }
      // disc < 0: complex conjugate pair — omit
      return roots;
    }
  }

  // Depress: x = t - B/(3A)
  const shift = B / (3 * A);
  const p = C / A - (B * B) / (3 * A * A);
  const q = D / A - (B * C) / (3 * A * A) + (2 * B * B * B) / (27 * A * A * A);

  const tRoots = depressedCubicRoots(p, q);
  return tRoots.map((t) => formatCoeff(t - shift));
}

/**
 * Solve quartic Ax⁴ + Bx³ + Cx² + Dx + E = 0 and return real roots as
 * radical strings.
 * Uses Ferrari's method (resolvent cubic) after depressing the quartic.
 * The five pre-evaluated samples fm2…f2 provide a fast integer-root
 * short-circuit before the closed-form path.
 */
function solveQuarticRadicals(
  A: f64,
  B: f64,
  C: f64,
  D: f64,
  E: f64,
  fm2: f64,
  fm1: f64,
  f0: f64,
  f1: f64,
  f2: f64
): string[] {
  // Fast rational-root short-circuit (same set as cubic)
  const candidates: [f64, f64][] = [
    [-2, fm2],
    [-1, fm1],
    [0, f0],
    [1, f1],
    [2, f2],
  ];

  for (const [r, fr] of candidates) {
    if (Math.abs(fr) < 1e-8) {
      // Factor out (x - r) via synthetic division: quartic → cubic
      const c1 = B + r * A;
      const c2 = C + r * c1;
      const c3 = D + r * c2;
      // Resulting cubic: A·x³ + c1·x² + c2·x + c3
      // Use depressed-cubic path (we don't have the cubic evaluations here
      // so we can't use the short-circuit; just call the closed-form directly)
      const shift2 = c1 / (3 * A);
      const p2 = c2 / A - (c1 * c1) / (3 * A * A);
      const q2 = c3 / A - (c1 * c2) / (3 * A * A) + (2 * c1 * c1 * c1) / (27 * A * A * A);
      const tRoots2 = depressedCubicRoots(p2, q2);
      const cubicRoots = tRoots2.map((t) => t - shift2);

      // Combine integer root with cubic roots
      const allRoots = [r, ...cubicRoots];
      return allRoots.map(formatCoeff);
    }
  }

  // Depress the quartic: x = t - B/(4A)
  // Depressed form: t⁴ + p4·t² + q4·t + r4  (no cubic term, leading coeff 1)
  const shift4 = B / (4 * A);
  const p4 = C / A - (6 * B * B) / (16 * A * A);
  const q4 = D / A - (3 * B * C) / (8 * A * A) + (B * B * B) / (8 * A * A * A);
  const r4 =
    E / A -
    (B * D) / (4 * A * A) +
    (B * B * C) / (16 * A * A * A) -
    (3 * B * B * B * B) / (256 * A * A * A * A);

  // Ferrari's method: resolve via the resolvent cubic
  // t⁴ + p4·t² + q4·t + r4 = 0
  // Resolvent cubic: 8m³ + 8p4·m² + (2p4² - 8r4)·m - q4² = 0
  const rA = 8;
  const rB = 8 * p4;
  const rC = 2 * p4 * p4 - 8 * r4;
  const rD = -(q4 * q4);

  // Solve resolvent cubic for m (we need any real root; take the first one)
  const rShift = rB / (3 * rA);
  const rp = rC / rA - (rB * rB) / (3 * rA * rA);
  const rq = rD / rA - (rB * rC) / (3 * rA * rA) + (2 * rB * rB * rB) / (27 * rA * rA * rA);
  const mRoots = depressedCubicRoots(rp, rq);
  const m = mRoots[mRoots.length - 1] - rShift; // pick largest for stability

  // With m known, factor the depressed quartic into two quadratics:
  // (t² + sqrt(2m + p4)·t + (m - q4/(2*sqrt(2m+p4))))
  // (t² - sqrt(2m + p4)·t + (m + q4/(2*sqrt(2m+p4))))
  const inner = 2 * m + p4;
  if (inner < -1e-10) {
    // No real factorisation found from this m; fall back to numerical
    return realRootCoefficients(solve(`${A}*x^4 + ${B}*x^3 + ${C}*x^2 + ${D}*x + ${E}`, 'x'));
  }

  const sqrtInner = Math.sqrt(Math.max(0, inner));
  const real: f64[] = [];

  // Quadratic 1: t² + sqrtInner·t + (m - q4/(2*sqrtInner))
  const offset1 = Math.abs(sqrtInner) < 1e-12 ? 0 : -q4 / (2 * sqrtInner);
  const disc1 = sqrtInner * sqrtInner - 4 * (m + offset1);
  if (disc1 >= -1e-10) {
    const s1 = Math.sqrt(Math.max(0, disc1));
    real.push(-sqrtInner / 2 + s1 / 2 - shift4);
    if (Math.abs(disc1) > 1e-10) real.push(-sqrtInner / 2 - s1 / 2 - shift4);
  }

  // Quadratic 2: t² - sqrtInner·t + (m + q4/(2*sqrtInner))
  const offset2 = Math.abs(sqrtInner) < 1e-12 ? 0 : q4 / (2 * sqrtInner);
  const disc2 = sqrtInner * sqrtInner - 4 * (m + offset2);
  if (disc2 >= -1e-10) {
    const s2 = Math.sqrt(Math.max(0, disc2));
    real.push(sqrtInner / 2 + s2 / 2 - shift4);
    if (Math.abs(disc2) > 1e-10) real.push(sqrtInner / 2 - s2 / 2 - shift4);
  }

  real.sort((a, b) => a - b);
  return real.map(formatCoeff);
}

/**
 * Express a polynomial solution in radical form.
 *
 * Applies the quadratic formula, Cardano's formula (cubic), and
 * Ferrari's method (quartic) to express roots using radicals.
 *
 * @param expr - Polynomial expression string (set equal to 0)
 * @returns Array of root expressions in radical form
 *
 * @example
 * toRadicals('x^2 - 2')  // => ['sqrt(2)', '-sqrt(2)']
 * toRadicals('x^2 + x - 1') // => ['(-1 + sqrt(5))/2', '(-1 - sqrt(5))/2']
 */
export function toRadicals(expr: string): string[] {
  // Only a polynomial has roots in radical form. The fits below read sampled values, and a
  // function such as `sin(x)` also passes a polynomial fit at five points and gets wrong roots.
  try {
    if (readPolynomial(expr, 'x') === null) return [];
  } catch {
    return []; // a degree above the limit
  }
  // Parse polynomial coefficients by evaluating at specific points
  // For ax^2 + bx + c: evaluate at x=0, 1, -1, 2
  const f = (x: f64) => evalAt(expr, 'x', x);

  // Detect degree by testing
  const f0 = f(0);
  const f1 = f(1);
  const fm1 = f(-1);
  const f2 = f(2);
  const fm2 = f(-2);

  // ── Coefficient extraction helpers ──────────────────────────────────────────
  // For a polynomial p(x) = a_n x^n + … evaluated at x ∈ {-2,-1,0,1,2}:
  //
  // Even-part sums cancel odd-degree terms:
  //   f(1)+f(-1) = 2*(a_2 + a_0)          [for quad] or 2*(a_3-terms cancel)
  //   f(2)+f(-2) = 2*(16*a_4 + 4*a_2 + a_0)
  //
  // Odd-part differences cancel even-degree terms:
  //   f(1)-f(-1) = 2*(a_1)                [for linear] or 2*(a_3 + a_1)
  //   f(2)-f(-2) = 2*(8*a_3 + 2*a_1)

  const sumP1 = (f1 + fm1) / 2; // even part at ±1  (cancels odd-degree)
  const sumP2 = (f2 + fm2) / 2; // even part at ±2
  const difP1 = (f1 - fm1) / 2; // odd part at ±1   (cancels even-degree)
  const difP2 = (f2 - fm2) / 2; // odd part at ±2

  // Check if linear: ax + b
  // f(0)=b, f(1)=a+b => a = f(1)-f(0)
  const b_lin = f0;
  const a_lin = f1 - f0;
  if (Math.abs(a_lin * 2 + b_lin - f2) < 1e-8 && Math.abs(-a_lin + b_lin - fm1) < 1e-8) {
    if (Math.abs(a_lin) < 1e-12) return [];
    const root = -b_lin / a_lin;
    return [formatCoeff(root)];
  }

  // Check if quadratic: ax^2 + bx + c
  // f(0)=c, f(1)=a+b+c, f(-1)=a-b+c
  const c = f0;
  const a_plus_b = f1 - c;
  const a_minus_b = fm1 - c;
  const a = (a_plus_b + a_minus_b) / 2;
  const b = (a_plus_b - a_minus_b) / 2;

  // Verify it's quadratic
  if (Math.abs(a * 4 + b * 2 + c - f2) < 1e-6) {
    const disc = b * b - 4 * a * c;
    if (disc < 0) return []; // Complex roots — caller uses polynomialRoot

    if (Math.abs(disc) < 1e-12) {
      return [formatCoeff(-b / (2 * a))];
    }

    if (Math.abs(b) < 1e-12 && Math.abs(a - 1) < 1e-12 && c < 0) {
      const n = -c;
      if (Number.isInteger(n) && n > 0) {
        const sr = Math.sqrt(n);
        if (sr !== Math.floor(sr)) {
          return [`-sqrt(${n})`, `sqrt(${n})`];
        }
      }
    }

    const sqrtDisc = Math.sqrt(disc);
    if (Number.isInteger(disc)) {
      const sdisc = Math.sqrt(disc);
      if (sdisc === Math.floor(sdisc)) {
        const r1 = (-b + sdisc) / (2 * a);
        const r2 = (-b - sdisc) / (2 * a);
        return [formatCoeff(r1), formatCoeff(r2)].sort((x, y) => Number(x) - Number(y));
      }
    }
    const sqrtDiscStr = Number.isInteger(disc) ? `sqrt(${disc})` : formatCoeff(sqrtDisc);

    if (Math.abs(disc) < 1e-12) {
      // Double root
      return [formatCoeff(-b / (2 * a))];
    }

    const denom = 2 * a;
    if (Math.abs(denom - 2) < 1e-12) {
      return [`(${formatCoeff(-b)} + ${sqrtDiscStr})/2`, `(${formatCoeff(-b)} - ${sqrtDiscStr})/2`];
    }
    return [
      `(${formatCoeff(-b)} + ${sqrtDiscStr})/${formatCoeff(denom)}`,
      `(${formatCoeff(-b)} - ${sqrtDiscStr})/${formatCoeff(denom)}`,
    ];
  }

  // ── Cubic: Ax³ + Bx² + Cx + D ──────────────────────────────────────────────
  // Extract coefficients using the 5 evaluation points.
  // Even parts: sumP1 = B + D,  sumP2 = 4B + D  =>  B = (sumP2 - D)/4 - ...
  //   sumP2 - sumP1 = 3B  =>  B = (sumP2 - sumP1) / 3
  //   D = sumP1 - B
  // Odd parts:  difP1 = A + C,  difP2 = 8A + 2C
  //   difP2 - 2*difP1 = 6A  =>  A = (difP2 - 2*difP1) / 6
  //   C = difP1 - A
  const cub_B = (sumP2 - sumP1) / 3;
  const cub_D = sumP1 - cub_B;
  const cub_A = (difP2 - 2 * difP1) / 6;
  const cub_C = difP1 - cub_A;

  // Verify it's cubic: check f(0)=D and that f(2) matches (already encoded in
  // the extraction, but we also ensure it's not actually quartic+).
  // A quartic would show a residual when we subtract our cubic fit.
  const cubicFit2 = cub_A * 8 + cub_B * 4 + cub_C * 2 + cub_D;
  const cubicFitM2 = -cub_A * 8 + cub_B * 4 - cub_C * 2 + cub_D;

  if (
    Math.abs(cub_D - f0) < 1e-6 &&
    Math.abs(cubicFit2 - f2) < 1e-6 &&
    Math.abs(cubicFitM2 - fm2) < 1e-6 &&
    Math.abs(cub_A) > 1e-8
  ) {
    return solveCubicRadicals(cub_A, cub_B, cub_C, cub_D, fm2, fm1, f0, f1, f2);
  }

  // ── Quartic: Ax⁴ + Bx³ + Cx² + Dx + E ─────────────────────────────────────
  // Extract coefficients using all 5 evaluation points.
  // Even parts: sumP1 = A + C + E,   sumP2 = 16A + 4C + E
  //   sumP2 - 4*sumP1 = 12A  =>  A = (sumP2 - 4*sumP1 + 3*E) / 12
  // Odd parts:  difP1 = B + D,        difP2 = 8B + 2D
  //   difP2 - 2*difP1 = 6B  =>  B = (difP2 - 2*difP1) / 6
  const qrt_E = f0;
  const qrt_A = (sumP2 - 4 * sumP1 + 3 * qrt_E) / 12;
  const qrt_C = sumP1 - qrt_A - qrt_E;
  const qrt_B = (difP2 - 2 * difP1) / 6;
  const qrt_D = difP1 - qrt_B;

  const quarticFit2 = qrt_A * 16 + qrt_B * 8 + qrt_C * 4 + qrt_D * 2 + qrt_E;
  const quarticFitM2 = qrt_A * 16 - qrt_B * 8 + qrt_C * 4 - qrt_D * 2 + qrt_E;

  if (
    Math.abs(quarticFit2 - f2) < 1e-6 &&
    Math.abs(quarticFitM2 - fm2) < 1e-6 &&
    Math.abs(qrt_A) > 1e-8
  ) {
    return solveQuarticRadicals(qrt_A, qrt_B, qrt_C, qrt_D, qrt_E, fm2, fm1, f0, f1, f2);
  }

  // Higher degree: the real roots of the polynomial, as numbers. An input that is no polynomial
  // has no radical form, and `solve` throws for it: the answer is then no roots.
  try {
    return realRootCoefficients(solve(expr, 'x'));
  } catch {
    return [];
  }
}

/** The real numeric roots of a `solve` result, written as coefficients. */
function realRootCoefficients(roots: ReadonlyArray<f64 | Complex | string>): string[] {
  return roots.filter((r): r is f64 => typeof r === 'number').map(formatCoeff);
}

/**
 * Construct a piecewise function.
 *
 * Returns a function that evaluates the appropriate expression based
 * on the condition that is satisfied.
 *
 * @param conditions - Array of condition expression strings
 * @param values - Array of value expression strings (one more than conditions for default)
 * @returns A function that evaluates the piecewise expression
 *
 * @example
 * const f = piecewise(
 *   ['x < 0', 'x >= 0'],
 *   ['-x', 'x']
 * );
 * f({ x: -3 }); // => 3
 * f({ x: 5 });  // => 5
 */
export function piecewise(
  conditions: string[],
  values: string[]
): (scope: Record<string, f64>) => f64 {
  if (values.length < conditions.length) {
    throw new Error('values must have at least as many entries as conditions');
  }

  return (scope: Record<string, f64>): f64 => {
    for (let i = 0; i < conditions.length; i++) {
      // Evaluate condition
      const condResult = evalWith(conditions[i], scope);
      if (condResult) {
        return evalWith(values[i], scope);
      }
    }
    // Default value (last in values if more than conditions)
    if (values.length > conditions.length) {
      return evalWith(values[values.length - 1], scope);
    }
    return NaN;
  };
}

/**
 * Solve an ordinary differential equation.
 *
 * Handles separable and linear first/second-order ODEs numerically
 * using the Runge-Kutta 4th order method.
 *
 * For an ODE dy/dx = f(x, y), returns solution values at specified points.
 *
 * @param ode - Right-hand side expression f(x, y) where dy/dx = f(x, y)
 * @param y - Dependent variable name
 * @param x - Independent variable name
 * @param x0 - Initial x value
 * @param y0 - Initial y value (or [y0, dy0] for 2nd order)
 * @param xEnd - End x value
 * @param steps - Number of steps (default 100)
 * @returns Array of {x, y} points
 *
 * @example
 * odeGeneral('y', 'y', 'x', 0, 1, 1, 100) // dy/dx = y, y(0)=1 => e^x
 */
export function odeGeneral(
  ode: string,
  y: string,
  x: string,
  x0: f64,
  y0: f64,
  xEnd: f64,
  steps: number = 100
): Array<{ x: f64; y: f64 }> {
  const h = (xEnd - x0) / steps;
  const result: Array<{ x: f64; y: f64 }> = [];

  let xCurr = x0;
  let yCurr = y0;

  result.push({ x: xCurr, y: yCurr });

  for (let i = 0; i < steps; i++) {
    // RK4
    const scope = { [x]: xCurr, [y]: yCurr };
    const k1 = evalWith(ode, scope);

    const k2 = evalWith(ode, { [x]: xCurr + h / 2, [y]: yCurr + (h * k1) / 2 });
    const k3 = evalWith(ode, { [x]: xCurr + h / 2, [y]: yCurr + (h * k2) / 2 });
    const k4 = evalWith(ode, { [x]: xCurr + h, [y]: yCurr + h * k3 });

    yCurr += (h * (k1 + 2 * k2 + 2 * k3 + k4)) / 6;
    xCurr += h;
    result.push({ x: xCurr, y: yCurr });
  }

  return result;
}

/**
 * Compute the curl of a 3D vector field.
 *
 * curl(F) = (dF3/dy - dF2/dz, dF1/dz - dF3/dx, dF2/dx - dF1/dy)
 *
 * @param exprs - Three expression strings [F1, F2, F3]
 * @param vars - Three variable names [x, y, z]
 * @param scope - Point at which to evaluate
 * @returns Three-element array [curl_x, curl_y, curl_z]
 *
 * @example
 * // F = (y, -x, 0), curl = (0, 0, -2)
 * curl(['y', '-x', '0'], ['x', 'y', 'z'], { x: 0, y: 0, z: 0 })
 * // => [0, 0, -2]
 */
export function curl(exprs: string[], vars: string[], scope: Record<string, f64>): [f64, f64, f64] {
  if (exprs.length !== 3 || vars.length !== 3) {
    throw new Error('curl requires exactly 3 expressions and 3 variables');
  }

  const [F1, F2, F3] = exprs;
  const [x, y, z] = vars;

  // curl = (dF3/dy - dF2/dz, dF1/dz - dF3/dx, dF2/dx - dF1/dy)
  const dF3dy = partialDerivative(F3, y, scope);
  const dF2dz = partialDerivative(F2, z, scope);
  const dF1dz = partialDerivative(F1, z, scope);
  const dF3dx = partialDerivative(F3, x, scope);
  const dF2dx = partialDerivative(F2, x, scope);
  const dF1dy = partialDerivative(F1, y, scope);

  return [dF3dy - dF2dz, dF1dz - dF3dx, dF2dx - dF1dy];
}

// =============================================================================
// inverseLaplaceTransform — ported from mathjs v15.2.0 (commit 6f4171662)
// Numerical pattern-matching against known Laplace transform pairs.
// =============================================================================

function iltEvalAt(node: MathNode, sVar: string, val: f64): f64 | null {
  try {
    const result = node.evaluate({ [sVar]: val });
    if (typeof result === 'number' && isFinite(result)) return result;
    return null;
  } catch {
    return null;
  }
}

function iltMatchPattern(node: MathNode, sVar: string, pattern: string): boolean {
  const checkNode = parse(pattern.replace(/s/g, sVar));
  const testPoints = [2, 3, 5, 7, 11];
  for (const p of testPoints) {
    const v1 = iltEvalAt(node, sVar, p);
    const v2 = iltEvalAt(checkNode, sVar, p);
    if (v1 === null || v2 === null) return false;
    // Relative to the values: an absolute 1e-9 read 1/(s - 1e-9) as 1/s.
    if (Math.abs(v1 - v2) > 1e-12 * Math.max(Math.abs(v1), Math.abs(v2))) return false;
  }
  return true;
}

function iltGcd(a: number, b: number): number {
  return euclidSnap(a, b, Math.round);
}

function iltNiceNumber(val: f64): string {
  const rounded = Math.round(val);
  if (Math.abs(val - rounded) < 1e-8) return String(rounded);
  for (let den = 2; den <= 12; den++) {
    const num = Math.round(val * den);
    if (Math.abs(val - num / den) < 1e-8) {
      const g = iltGcd(Math.abs(num), den);
      const n = num / g;
      const d = den / g;
      return d === 1 ? String(n) : n + '/' + d;
    }
  }
  return val.toPrecision(6);
}

function iltFactorial(n: number): f64 {
  if (n <= 1) return 1;
  let result: f64 = 1;
  for (let i = 2; i <= n; i++) result *= i;
  return result;
}

function iltMatchQuadratic(node: MathNode, sVar: string, tVar: string): string | null {
  const v2 = iltEvalAt(node, sVar, 2);
  const v3 = iltEvalAt(node, sVar, 3);
  const v5 = iltEvalAt(node, sVar, 5);
  if (v2 === null || v3 === null || v5 === null) return null;

  if (Math.abs(v2) > 1e-12 && Math.abs(v3) > 1e-12) {
    const b2fromV2 = 2 / v2 - 4;
    const b2fromV3 = 3 / v3 - 9;

    if (b2fromV2 > 0 && Math.abs(b2fromV2 - b2fromV3) < 1e-6) {
      const b = Math.sqrt(b2fromV2);
      const expected = 5 / (25 + b2fromV2);
      if (Math.abs(v5 - expected) < 1e-8) {
        const bStr = iltNiceNumber(b);
        return 'cos(' + bStr + ' * ' + tVar + ')';
      }
    }

    const a2fromV2 = 4 - 2 / v2;
    const a2fromV3 = 9 - 3 / v3;
    if (a2fromV2 > 0 && Math.abs(a2fromV2 - a2fromV3) < 1e-6) {
      const a = Math.sqrt(a2fromV2);
      const expected = 5 / (25 - a2fromV2);
      if (isFinite(expected) && Math.abs(v5 - expected) < 1e-8) {
        const aStr = iltNiceNumber(a);
        return 'cosh(' + aStr + ' * ' + tVar + ')';
      }
    }
  }

  if (Math.abs(v2 - v3) > 1e-12) {
    const b2 = (9 * v3 - 4 * v2) / (v2 - v3);
    if (b2 > 0) {
      const c = v2 * (4 + b2);
      const b = Math.sqrt(b2);
      const expected = c / (25 + b2);
      if (Math.abs(v5 - expected) < 1e-8) {
        const coeff = c / b;
        const bStr = iltNiceNumber(b);
        const coeffStr = iltNiceNumber(coeff);
        if (Math.abs(coeff - 1) < 1e-8) {
          return 'sin(' + bStr + ' * ' + tVar + ')';
        }
        return coeffStr + ' * sin(' + bStr + ' * ' + tVar + ')';
      }
    }

    const a2sinh = (9 * v3 - 4 * v2) / (v3 - v2);
    if (a2sinh > 0) {
      const c2 = v2 * (4 - a2sinh);
      const a = Math.sqrt(a2sinh);
      const expected2 = c2 / (25 - a2sinh);
      if (isFinite(expected2) && Math.abs(v5 - expected2) < 1e-8) {
        const coeff = c2 / a;
        const aStr = iltNiceNumber(a);
        const coeffStr = iltNiceNumber(coeff);
        if (Math.abs(coeff - 1) < 1e-8) {
          return 'sinh(' + aStr + ' * ' + tVar + ')';
        }
        return coeffStr + ' * sinh(' + aStr + ' * ' + tVar + ')';
      }
    }
  }

  return null;
}

function iltMatchPower(node: MathNode, sVar: string, tVar: string): string | null {
  const v2 = iltEvalAt(node, sVar, 2);
  if (v2 === null || Math.abs(v2) < 1e-15) return null;

  for (let n = 1; n <= 10; n++) {
    const testVal = Math.pow(2, n) * v2;
    const v3 = iltEvalAt(node, sVar, 3);
    const v5 = iltEvalAt(node, sVar, 5);
    if (v3 === null || v5 === null) return null;

    const c3 = Math.pow(3, n) * v3;
    const c5 = Math.pow(5, n) * v5;

    if (Math.abs(testVal - c3) < 1e-8 && Math.abs(testVal - c5) < 1e-8) {
      const c = testVal;
      const fact = iltFactorial(n - 1);
      const coeff = c / fact;
      if (n === 1) {
        const coeffStr = iltNiceNumber(coeff);
        return Math.abs(coeff - 1) < 1e-8 ? '1' : coeffStr;
      }
      if (n === 2) {
        const coeffStr = iltNiceNumber(coeff);
        return Math.abs(coeff - 1) < 1e-8 ? tVar : coeffStr + ' * ' + tVar;
      }
      const power = n - 1;
      const coeffStr = iltNiceNumber(coeff);
      const term = tVar + '^' + power;
      return Math.abs(coeff - 1) < 1e-8 ? term : coeffStr + ' * ' + term;
    }
  }

  return null;
}

function iltMatchExponential(node: MathNode, sVar: string, tVar: string): string | null {
  const v3 = iltEvalAt(node, sVar, 3);
  const v5 = iltEvalAt(node, sVar, 5);
  const v7 = iltEvalAt(node, sVar, 7);
  if (v3 === null || v5 === null || v7 === null) return null;
  if (Math.abs(v3) < 1e-15) return null;

  const aFromV3 = 3 - 1 / v3;
  const aFromV5 = 5 - 1 / v5;
  const aFromV7 = 7 - 1 / v7;

  if (Math.abs(aFromV3 - aFromV5) < 1e-8 && Math.abs(aFromV3 - aFromV7) < 1e-8) {
    const a = aFromV3;
    const aStr = iltNiceNumber(a);
    if (Math.abs(a) < 1e-8) {
      return 'e^(0)';
    }
    if (a > 0) {
      return 'e^(' + aStr + ' * ' + tVar + ')';
    } else {
      const absA = iltNiceNumber(-a);
      return 'e^(-' + absA + ' * ' + tVar + ')';
    }
  }

  return null;
}

function iltMatchScaledExponential(node: MathNode, sVar: string, tVar: string): string | null {
  const s1 = 3;
  const s2 = 5;
  const s3 = 7;
  const v1 = iltEvalAt(node, sVar, s1);
  const v2 = iltEvalAt(node, sVar, s2);
  const v3 = iltEvalAt(node, sVar, s3);
  if (v1 === null || v2 === null || v3 === null) return null;
  if (Math.abs(v2 - v1) < 1e-12) return null;

  const a = (s2 * v2 - s1 * v1) / (v2 - v1);
  const c = v1 * (s1 - a);

  const expected = c / (s3 - a);
  if (!isFinite(expected) || Math.abs(v3 - expected) > 1e-8) return null;
  if (Math.abs(c) < 1e-12) return null;

  const aStr = iltNiceNumber(a);
  const cStr = iltNiceNumber(c);

  let expPart: string;
  if (Math.abs(a) < 1e-8) {
    expPart = '1';
  } else if (a > 0) {
    expPart = 'e^(' + aStr + ' * ' + tVar + ')';
  } else {
    const absA = iltNiceNumber(-a);
    expPart = 'e^(-' + absA + ' * ' + tVar + ')';
  }

  if (Math.abs(c - 1) < 1e-8) {
    return expPart;
  }
  if (Math.abs(a) < 1e-8) {
    return cStr;
  }
  return cStr + ' * ' + expPart;
}

function iltTableLookup(node: MathNode, sVar: string, tVar: string): string | null {
  if (iltMatchPattern(node, sVar, '1/s')) return '1';
  if (iltMatchPattern(node, sVar, '1/s^2')) return tVar;

  const quadResult = iltMatchQuadratic(node, sVar, tVar);
  if (quadResult !== null) return quadResult;

  const powerResult = iltMatchPower(node, sVar, tVar);
  if (powerResult !== null) return powerResult;

  const expResult = iltMatchExponential(node, sVar, tVar);
  if (expResult !== null) return expResult;

  const scaledExpResult = iltMatchScaledExponential(node, sVar, tVar);
  if (scaledExpResult !== null) return scaledExpResult;

  return null;
}

function iltSimplifyNode(node: MathNode): MathNode {
  return node;
}

function _inverseLaplaceNode(node: MathNode, sVar: string, tVar: string): string {
  let simplified: MathNode;
  try {
    simplified = iltSimplifyNode(node);
  } catch {
    simplified = node;
  }

  // Dynamic AST inspection: narrow by `type`/`op` then read operator args.
  const nodeAny = simplified as unknown as {
    type: string;
    op?: string;
    args: MathNode[];
  };

  if (nodeAny.type === 'OperatorNode' && nodeAny.op === '+') {
    const left = _inverseLaplaceNode(nodeAny.args[0], sVar, tVar);
    const right = _inverseLaplaceNode(nodeAny.args[1], sVar, tVar);
    return left + ' + ' + right;
  }

  if (nodeAny.type === 'OperatorNode' && nodeAny.op === '-' && nodeAny.args.length === 2) {
    const left = _inverseLaplaceNode(nodeAny.args[0], sVar, tVar);
    const right = _inverseLaplaceNode(nodeAny.args[1], sVar, tVar);
    return left + ' - ' + right;
  }

  const result = iltTableLookup(simplified, sVar, tVar);
  if (result !== null) return result;

  const exprStr = simplified.toString();
  throw new Error(
    'inverseLaplaceTransform: could not find inverse Laplace transform for "' +
      exprStr +
      '". Pattern not recognized in lookup table.'
  );
}

/**
 * Compute the inverse Laplace transform using a lookup table of known transform pairs.
 *
 * Given an expression F(s) in the s-domain, returns the time-domain
 * function f(t) by matching known Laplace transform pairs numerically.
 *
 * Supported patterns:
 *   - 1/s               → 1          (unit step)
 *   - 1/s^2             → t          (ramp)
 *   - c/s^n             → c * t^(n-1) / (n-1)!  (power)
 *   - 1/(s - a)         → e^(at)     (exponential)
 *   - c/(s - a)         → c * e^(at) (scaled exponential)
 *   - s/(s^2 + b^2)     → cos(b*t)
 *   - b/(s^2 + b^2)     → sin(b*t)
 *   - s/(s^2 - a^2)     → cosh(a*t)
 *   - a/(s^2 - a^2)     → sinh(a*t)
 *
 * For sums/differences, each term is transformed independently.
 *
 * @param expr - Expression in the s-domain (string or parsed Node)
 * @param sVar - Name of the s-domain variable (default: 's')
 * @param tVar - Name of the time variable (default: 't')
 * @returns Time-domain expression as a string
 *
 * @example
 * inverseLaplaceTransform('1/s', 's', 't')          // => '1'
 * inverseLaplaceTransform('1/s^2', 's', 't')        // => 't'
 * inverseLaplaceTransform('1/(s - 2)', 's', 't')    // => 'e^(2 * t)'
 * inverseLaplaceTransform('s/(s^2 + 4)', 's', 't')  // => 'cos(2 * t)'
 * inverseLaplaceTransform('2/(s^2 + 4)', 's', 't')  // => 'sin(2 * t)'
 */
export function inverseLaplaceTransform(
  expr: string | MathNode,
  sVar: string = 's',
  tVar: string = 't'
): string {
  let node: MathNode;
  if (typeof expr === 'string') {
    node = parse(expr);
  } else {
    node = expr;
  }
  const tree = parseTree(node.toString());
  if (tree !== null && hasInseparablePoles(tree, sVar)) {
    throw new Error(
      'inverseLaplaceTransform: the poles of "' +
        node.toString() +
        '" are too close to separate; the lookup table cannot match it.'
    );
  }
  return _inverseLaplaceNode(node, sVar, tVar);
}
