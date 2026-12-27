/**
 * Parametric univariate polynomial solver (degree 1 & 2 with symbolic parameters,
 * plus exact cyclotomic roots for binomials). Kept dependency-free from
 * `symbolic-core/solver.ts` so both `solve` and `Solve` can use it acyclically.
 *
 * @packageDocumentation
 */

import {
  formatMPoly,
  makeRat,
  mpolyExactDiv,
  mpolyGcd,
  mpolyIsConst,
  mpolyIsZero,
  mpolyMul,
  mpolyNeg,
  mpolyScale,
  mpolySub,
  restoreParameters,
  type MPoly,
} from '../symbolic-polynomial/exact-mpoly.js';
import { extractSymbolicPolynomial } from '../symbolic-polynomial/poly-extract.js';

/** Simplify exact symbolic quotient `num / den` in `Q[paramVars]`. */
export function formatSymbolicQuotient(
  num: MPoly,
  den: MPoly,
  atoms: Map<string, string>,
  placeholder: RegExp
): string {
  if (mpolyIsZero(num)) return '0';
  const g = mpolyGcd(num, den);
  let n = num;
  let d = den;
  if (
    !mpolyIsZero(g) &&
    !(mpolyIsConst(g) && g.terms[0]?.coeff.n === 1n && g.terms[0]?.coeff.d === 1n)
  ) {
    const nq = mpolyExactDiv(n, g);
    const dq = mpolyExactDiv(d, g);
    if (nq !== null && dq !== null) {
      n = nq;
      d = dq;
    }
  }
  if (d.terms.length > 0 && d.terms[0].coeff.n < 0n) {
    n = mpolyNeg(n);
    d = mpolyNeg(d);
  }
  const nText = restoreParameters(formatMPoly(n), atoms, placeholder);
  const dText = restoreParameters(formatMPoly(d), atoms, placeholder);
  if (dText === '1') return nText;
  const nNeedsParens = nText.slice(1).includes(' + ') || nText.slice(1).includes(' - ');
  const dNeedsParens =
    dText.slice(1).includes(' + ') ||
    dText.slice(1).includes(' - ') ||
    dText.includes('*') ||
    dText.includes('/');
  const nOut = nNeedsParens ? `(${nText})` : nText;
  const dOut = dNeedsParens ? `(${dText})` : dText;
  return `${nOut}/${dOut}`;
}

function wrapExprIfSum(s: string): string {
  return s.slice(1).includes(' + ') || s.slice(1).includes(' - ') ? `(${s})` : s;
}

/**
 * Solve a univariate polynomial equation with symbolic parameters (degree 1,
 * degree 2, or parametric biquadratic degree 4). Returns `null` when the
 * expression has no symbolic parameters or is not a handled parametric degree.
 *
 * @param expr - Zero-normalized expression (`lhs - (rhs)`)
 * @param varName - Variable to solve for
 * @returns Array of exact symbolic root strings, or `null`
 */
export function solveParametricLinearQuadratic(expr: string, varName: string): string[] | null {
  let ext;
  try {
    ext = extractSymbolicPolynomial(expr, varName);
  } catch {
    return null;
  }
  if (ext.paramVars.length === 0) return null;
  const deg = ext.degree;
  if (deg === -Infinity || deg <= 0) return null;

  const c = ext.mpolyCoeffs;
  const { atoms, placeholder } = ext;

  // Degree 1: A*x + B = 0 => x = -B / A
  if (deg === 1) {
    return [formatSymbolicQuotient(mpolyNeg(c[0]), c[1], atoms, placeholder)];
  }

  // Degree 2: A*x^2 + B*x + C = 0
  if (deg === 2) {
    const [C, B, A] = [c[0], c[1], c[2]];
    const disc = mpolySub(mpolyMul(B, B), mpolyScale(mpolyMul(A, C), makeRat(4n)));
    const twoA = mpolyScale(A, makeRat(2n));
    if (mpolyIsZero(disc)) {
      return [formatSymbolicQuotient(mpolyNeg(B), twoA, atoms, placeholder)];
    }
    if (mpolyIsZero(B)) {
      const ratio = formatSymbolicQuotient(mpolyNeg(C), A, atoms, placeholder);
      return [`-sqrt(${ratio})`, `sqrt(${ratio})`];
    }
    const negBText = restoreParameters(formatMPoly(mpolyNeg(B)), atoms, placeholder);
    const discText = restoreParameters(formatMPoly(disc), atoms, placeholder);
    const twoAText = restoreParameters(formatMPoly(twoA), atoms, placeholder);
    const denOut =
      twoAText.includes('*') || twoAText.includes(' + ') || twoAText.includes(' - ')
        ? `(${twoAText})`
        : twoAText;
    return [
      `(${negBText} - sqrt(${discText}))/${denOut}`,
      `(${negBText} + sqrt(${discText}))/${denOut}`,
    ];
  }

  // Biquadratic with parameters: A*x^4 + B*x^2 + C = 0
  if (deg === 4 && mpolyIsZero(c[1]) && mpolyIsZero(c[3])) {
    const uSols = solveParametricLinearQuadratic(
      `(${ext.denseCoeffs[4]})*__u^2 + (${ext.denseCoeffs[2]})*__u + (${ext.denseCoeffs[0]})`,
      '__u'
    );
    if (uSols && uSols.length > 0) {
      const out: string[] = [];
      for (const u of uSols) {
        out.push(`-sqrt(${wrapExprIfSum(u)})`, `sqrt(${wrapExprIfSum(u)})`);
      }
      return out;
    }
  }

  return null;
}
