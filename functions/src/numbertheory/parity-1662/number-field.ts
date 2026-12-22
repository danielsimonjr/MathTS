/**
 * Algebraic number field invariants and computations (`NumberFieldSignature`,
 * `NumberFieldIntegralBasis`, `NumberFieldDiscriminant`, `NumberFieldRootsOfUnity`,
 * `NumberFieldFundamentalUnits`, `NumberFieldRegulator`, `NumberFieldClassNumber`,
 * `NumberFieldNormRepresentatives`).
 *
 * - Exact rational Sturm sequences compute `numberFieldSignature` for any degree.
 * - Zassenhaus Round 2 (plus closed-form quadratic shortcut) computes exact
 *   `numberFieldIntegralBasis` and `numberFieldDiscriminant` for any degree.
 * - Exact continued-fraction period expansion, reduced binary quadratic form cycle
 *   counting, and fundamental-domain enumeration compute `numberFieldFundamentalUnits`,
 *   `numberFieldRegulator`, `numberFieldClassNumber`, `numberFieldRootsOfUnity`, and
 *   `numberFieldNormRepresentatives`.
 *
 * @packageDocumentation
 */

import {
  Fraction,
  FRACTION_NEG_ONE,
  FRACTION_ONE,
  FRACTION_ZERO,
} from '@danielsimonjr/mathts-core';
import { gcdBigInt } from '@danielsimonjr/mathts-core/internal';
import { eulerPhiBigInt, factorizeBigInt } from '../../combinatorics/integers.js';
import { integerSqrt } from '../arithmetic-functions.js';
import { modPowBigInt } from '../modular.js';
import {
  algebraicNumber,
  algMinimalPolynomial,
  algMul,
  algPow,
  coeffToFraction,
  detFractionMatrix,
  isAlgebraicNumber,
  polyDerivativeQ,
  polyDivModQ,
  polyGcdQ,
  polyMakeMonicQ,
  type AlgebraicNumber,
  type RationalCoeff,
} from './algebraic-number.js';

/** Specification of a number field `K = Q(theta)`: ascending defining polynomial or `AlgebraicNumber`. */
export type NumberFieldSpec = readonly RationalCoeff[] | AlgebraicNumber;

/** Maximum continued-fraction steps for real quadratic fundamental unit search. */
const MAX_UNIT_CF_STEPS = 200_000;

interface ResolvedField {
  /** Monic defining polynomial of the caller's generator `theta` (ascending). */
  readonly minPoly: Fraction[];
  /** Degree `d = [K : Q]`. */
  readonly degree: number;
  /** Integer monic polynomial for `tildeTheta = scale * theta` (so `theta = tildeTheta / scale`). */
  readonly intPoly: bigint[];
  /** Positive integer `scale` such that `tildeTheta = scale * theta` is an algebraic integer. */
  readonly scale: bigint;
}

/** Extract monic defining polynomial, verify squarefreeness, and scale to an integer monic polynomial. */
function resolveField(field: NumberFieldSpec, fnName: string): ResolvedField {
  let monic: Fraction[];
  if (isAlgebraicNumber(field)) {
    monic = algMinimalPolynomial(field);
  } else if (Array.isArray(field)) {
    monic = polyMakeMonicQ(
      field.map((c) => coeffToFraction(c, fnName)),
      fnName
    );
  } else {
    throw new TypeError(
      `${fnName}: field must be an ascending polynomial array or AlgebraicNumber`
    );
  }

  const d = monic.length - 1;
  if (d < 1) {
    throw new RangeError(`${fnName}: defining polynomial must have degree >= 1`);
  }
  // Verify squarefree: gcd(f, f') === 1.
  const deriv = polyDerivativeQ(monic);
  if (polyGcdQ(monic, deriv).length > 1) {
    throw new RangeError(`${fnName}: defining polynomial must be squarefree`);
  }

  // Find smallest positive integer `scale` making monic(x / scale) * scale^d have integer coeffs.
  const maxPrimeExp = new Map<bigint, number>();
  for (let j = 0; j < d; j++) {
    const q = monic[j].denominator;
    if (q === 1n) continue;
    const step = d - j;
    for (const [p, e] of factorizeBigInt(fnName, q)) {
      const need = Math.ceil(e / step);
      const prev = maxPrimeExp.get(p) ?? 0;
      if (need > prev) maxPrimeExp.set(p, need);
    }
  }
  let scale = 1n;
  for (const [p, e] of maxPrimeExp) {
    scale *= p ** BigInt(e);
  }

  const intPoly: bigint[] = [];
  for (let j = 0; j <= d; j++) {
    const scaled = monic[j].mul(new Fraction(scale ** BigInt(d - j), 1n));
    intPoly.push(scaled.numerator);
  }

  return { minPoly: monic, degree: d, intPoly, scale };
}

/** Map coordinates from the scaled basis `{1, tildeTheta, ...}` back to `{1, theta, ...}`. */
function mapBasisBackToTheta(
  minPoly: readonly Fraction[],
  scale: bigint,
  rowsInTilde: readonly (readonly Fraction[])[]
): AlgebraicNumber[] {
  const d = minPoly.length - 1;
  return rowsInTilde.map((row) => {
    const coeffs = new Array<Fraction>(d);
    let sPow = 1n;
    for (let j = 0; j < d; j++) {
      coeffs[j] = row[j].mul(new Fraction(sPow, 1n));
      sPow *= scale;
    }
    return algebraicNumber(minPoly, coeffs);
  });
}

// =============================================================================
// Exact Signature via Sturm's Theorem (Row 68)
// =============================================================================

function signVariations(signs: readonly number[]): number {
  let count = 0;
  let prev = 0;
  for (const s of signs) {
    if (s === 0) continue;
    if (prev !== 0 && s !== prev) count++;
    prev = s;
  }
  return count;
}

/**
 * Compute the signature `[r1, r2]` of a number field `K = Q(theta)`, where `r1` is the
 * number of real embeddings and `r2` is the number of conjugate pairs of complex embeddings
 * (`r1 + 2 * r2 = [K : Q]`).
 *
 * Matches Wolfram Language `NumberFieldSignature[K]`. Uses exact rational Sturm sequences
 * with zero floating-point error for defining polynomials of any degree.
 *
 * @param field - Squarefree defining polynomial (ascending `[a0, ..., ad]`) or {@link AlgebraicNumber}
 * @returns Tuple `[r1, r2]`
 * @throws TypeError if `field` has an invalid type
 * @throws RangeError if the defining polynomial has degree `< 1` or is not squarefree
 *
 * @example
 * ```ts
 * numberFieldSignature([-2, 0, 1]);       // [2, 0] (Q(sqrt(2)))
 * numberFieldSignature([1, 0, 1]);        // [0, 1] (Q(i))
 * numberFieldSignature([-2, 0, 0, 1]);    // [1, 1] (Q(2^(1/3)))
 * numberFieldSignature([1, 1, 1, 1, 1]);  // [0, 2] (Q(zeta_5))
 * ```
 */
export function numberFieldSignature(field: NumberFieldSpec): [number, number] {
  const { minPoly, degree } = resolveField(field, 'numberFieldSignature');
  if (degree === 1) return [1, 0];

  // Build exact Sturm sequence over Q.
  const sturm: Fraction[][] = [minPoly, polyDerivativeQ(minPoly)];
  while (sturm[sturm.length - 1].length > 1) {
    const prev = sturm[sturm.length - 2];
    const curr = sturm[sturm.length - 1];
    const { r } = polyDivModQ(prev, curr);
    if (r.length === 0) break;
    sturm.push(r.map((c) => c.neg()));
  }

  const negInfSigns: number[] = [];
  const posInfSigns: number[] = [];
  for (const poly of sturm) {
    const deg = poly.length - 1;
    const lead = poly[deg];
    const sPos = lead.numerator > 0n ? 1 : lead.numerator < 0n ? -1 : 0;
    const sNeg = deg % 2 === 1 ? -sPos : sPos;
    posInfSigns.push(sPos);
    negInfSigns.push(sNeg);
  }
  const r1 = signVariations(negInfSigns) - signVariations(posInfSigns);
  return [r1, (degree - r1) / 2];
}

// =============================================================================
// Quadratic Field Extraction Helper (exact squarefree discriminant)
// =============================================================================

interface QuadraticInfo {
  /** Squarefree radicand `D != 0, 1` (`K = Q(sqrt(D))`). */
  readonly D: bigint;
  /** Fundamental field discriminant `d_K = D` (`D === 1 mod 4`) or `4*D` (`D === 2, 3 mod 4`). */
  readonly dK: bigint;
  /** Positive integer `s` with `b^2 - 4c = s^2 * D`, so `sqrt(D) = (2*tildeTheta + b) / s`. */
  readonly s: bigint;
  /** Linear coefficient `b` of `tildeTheta^2 + b*tildeTheta + c = 0`. */
  readonly b: bigint;
  /** Original resolved field metadata. */
  readonly resolved: ResolvedField;
}

/** Extract squarefree decomposition `Delta = s^2 * D` for a quadratic field `x^2 + b*x + c = 0`. */
function resolveQuadratic(resolved: ResolvedField, fnName: string): QuadraticInfo {
  const [c, b] = resolved.intPoly;
  const delta = b * b - 4n * c;
  if (delta === 0n) {
    throw new RangeError(`${fnName}: quadratic polynomial has zero discriminant`);
  }
  const absDelta = delta < 0n ? -delta : delta;
  const factors = factorizeBigInt(fnName, absDelta);
  let s = 1n;
  let absD = 1n;
  for (const [p, e] of factors) {
    if (e >= 2) s *= p ** BigInt(e >> 1);
    if ((e & 1) === 1) absD *= p;
  }
  const D = delta < 0n ? -absD : absD;
  if (D === 1n) {
    throw new RangeError(`${fnName}: defining quadratic polynomial is reducible over Q`);
  }
  const mod4 = ((D % 4n) + 4n) % 4n;
  const dK = mod4 === 1n ? D : 4n * D;
  return { D, dK, s, b, resolved };
}

/** Convert `(alpha_0 + alpha_1 * sqrt(D))` (with rational `alpha_0, alpha_1`) into an `AlgebraicNumber` in `Q(theta)`. */
function fromSqrtDCoords(info: QuadraticInfo, a0: Fraction, a1: Fraction): AlgebraicNumber {
  // sqrt(D) = (b + 2*tildeTheta) / s = (b + 2*scale*theta) / s
  const sFrac = new Fraction(info.s, 1n);
  const c0 = a0.add(a1.mul(new Fraction(info.b, 1n)).div(sFrac));
  const c1 = a1.mul(new Fraction(2n * info.resolved.scale, 1n)).div(sFrac);
  return algebraicNumber(info.resolved.minPoly, [c0, c1]);
}

// =============================================================================
// Zassenhaus Round 2 for General Degree Maximal Order (Rows 62, 64)
// =============================================================================

/** Row right-kernel of an `R x C` matrix over `F_p`. */
function kernelModP(mat: readonly (readonly bigint[])[], p: bigint): bigint[][] {
  const R = mat.length;
  const C = mat[0].length;
  const A: bigint[][] = mat.map((row) => row.map((x) => ((x % p) + p) % p));
  const pivots: Array<[number, number]> = [];
  let r = 0;
  for (let c = 0; c < C && r < R; c++) {
    let piv = -1;
    for (let i = r; i < R; i++) {
      if (A[i][c] !== 0n) {
        piv = i;
        break;
      }
    }
    if (piv === -1) continue;
    if (piv !== r) {
      const tmp = A[r];
      A[r] = A[piv];
      A[piv] = tmp;
    }
    const inv = modPowBigInt(A[r][c], p - 2n, p);
    for (let j = c; j < C; j++) {
      A[r][j] = (A[r][j] * inv) % p;
    }
    for (let i = 0; i < R; i++) {
      if (i !== r && A[i][c] !== 0n) {
        const f = A[i][c];
        for (let j = c; j < C; j++) {
          A[i][j] = (A[i][j] - f * A[r][j]) % p;
          if (A[i][j] < 0n) A[i][j] += p;
        }
      }
    }
    pivots.push([r, c]);
    r++;
  }
  const pivotColSet = new Set(pivots.map(([, c]) => c));
  const basis: bigint[][] = [];
  for (let fc = 0; fc < C; fc++) {
    if (pivotColSet.has(fc)) continue;
    const v = new Array<bigint>(C).fill(0n);
    v[fc] = 1n;
    for (const [rr, pc] of pivots) {
      const val = -A[rr][fc] % p;
      v[pc] = val < 0n ? val + p : val;
    }
    basis.push(v);
  }
  return basis;
}

/** Exact integer row Hermite normal form (upper triangular, positive pivots, zero rows dropped). */
function hnfRowsBigInt(rows: readonly (readonly bigint[])[]): bigint[][] {
  const M: bigint[][] = rows.map((r) => r.slice());
  const R = M.length;
  const C = M[0].length;
  let r = 0;
  for (let c = 0; c < C && r < R; c++) {
    for (;;) {
      let minIdx = -1;
      let minAbs = 0n;
      let nzCount = 0;
      for (let i = r; i < R; i++) {
        if (M[i][c] !== 0n) {
          nzCount++;
          const a = M[i][c] < 0n ? -M[i][c] : M[i][c];
          if (minIdx === -1 || a < minAbs) {
            minIdx = i;
            minAbs = a;
          }
        }
      }
      if (nzCount === 0) break;
      if (minIdx !== r) {
        const tmp = M[r];
        M[r] = M[minIdx];
        M[minIdx] = tmp;
      }
      if (M[r][c] < 0n) {
        for (let j = c; j < C; j++) M[r][j] = -M[r][j];
      }
      if (nzCount === 1) break;
      const piv = M[r][c];
      for (let i = r + 1; i < R; i++) {
        if (M[i][c] !== 0n) {
          let q = M[i][c] / piv;
          if (M[i][c] < 0n && M[i][c] % piv !== 0n) q -= 1n;
          for (let j = c; j < C; j++) {
            M[i][j] -= q * M[r][j];
          }
        }
      }
    }
    if (M[r][c] !== 0n) {
      const piv = M[r][c];
      for (let i = 0; i < r; i++) {
        let q = M[i][c] / piv;
        if (M[i][c] < 0n && M[i][c] % piv !== 0n) q -= 1n;
        for (let j = c; j < C; j++) {
          M[i][j] -= q * M[r][j];
        }
      }
      r++;
    }
  }
  return M.filter((row) => row.some((x) => x !== 0n));
}

/** Exact rational matrix inverse via Gauss-Jordan elimination over `Fraction`. */
function invertFractionMatrix(M: readonly (readonly Fraction[])[]): Fraction[][] {
  const n = M.length;
  const A: Fraction[][] = M.map((row, i) => [
    ...row,
    ...Array.from({ length: n }, (_, j) => (i === j ? FRACTION_ONE : FRACTION_ZERO)),
  ]);
  for (let c = 0; c < n; c++) {
    let piv = -1;
    for (let i = c; i < n; i++) {
      if (A[i][c].numerator !== 0n) {
        piv = i;
        break;
      }
    }
    if (piv === -1) throw new Error('invertFractionMatrix: singular matrix');
    if (piv !== c) {
      const tmp = A[c];
      A[c] = A[piv];
      A[piv] = tmp;
    }
    const inv = FRACTION_ONE.div(A[c][c]);
    for (let j = c; j < 2 * n; j++) A[c][j] = A[c][j].mul(inv);
    for (let i = 0; i < n; i++) {
      if (i !== c && A[i][c].numerator !== 0n) {
        const f = A[i][c];
        for (let j = c; j < 2 * n; j++) {
          A[i][j] = A[i][j].sub(f.mul(A[c][j]));
        }
      }
    }
  }
  return A.map((row) => row.slice(n));
}

/** Put a rational lattice basis into canonical lower-triangular HNF so `1` comes first. */
function canonicalLowerTriangularBasis(W: readonly (readonly Fraction[])[]): Fraction[][] {
  let denom = 1n;
  for (const row of W) {
    for (const c of row) {
      denom = (denom / gcdBigInt(denom, c.denominator)) * c.denominator;
    }
  }
  // Reverse columns -> row HNF (upper triangular) -> reverse columns and rows -> lower triangular!
  const intRev = W.map((row) =>
    row
      .slice()
      .reverse()
      .map((c) => c.numerator * (denom / c.denominator))
  );
  const hnf = hnfRowsBigInt(intRev);
  return hnf.reverse().map((row) =>
    row
      .slice()
      .reverse()
      .map((v) => new Fraction(v, denom))
  );
}

/**
 * Zassenhaus Round 2 algorithm computing the maximal order `O_K` and exact field
 * discriminant `d_K` for a monic squarefree integer polynomial `intPoly` (ascending).
 */
function round2MaximalOrder(
  intPoly: readonly bigint[],
  fnName: string
): { disc: bigint; basis: Fraction[][] } {
  const d = intPoly.length - 1;
  const polyFrac = intPoly.map((v) => new Fraction(v, 1n));

  const polyMulMod = (a: readonly Fraction[], b: readonly Fraction[]): Fraction[] => {
    const res = new Array<Fraction>(2 * d - 1).fill(FRACTION_ZERO);
    for (let i = 0; i < d; i++) {
      if (a[i].numerator === 0n) continue;
      for (let j = 0; j < d; j++) {
        if (b[j].numerator === 0n) continue;
        res[i + j] = res[i + j].add(a[i].mul(b[j]));
      }
    }
    for (let deg = 2 * d - 2; deg >= d; deg--) {
      const c = res[deg];
      if (c.numerator === 0n) continue;
      for (let j = 0; j < d; j++) {
        res[deg - d + j] = res[deg - d + j].sub(c.mul(polyFrac[j]));
      }
      res[deg] = FRACTION_ZERO;
    }
    return res.slice(0, d);
  };

  // Precompute traces of power basis elements Tr(1), Tr(theta), ..., Tr(theta^{2d-2}) via Newton identities.
  const powerTraces = new Array<bigint>(2 * d - 1).fill(0n);
  powerTraces[0] = BigInt(d);
  for (let k = 1; k < 2 * d - 1; k++) {
    let s = 0n;
    const lim = Math.min(k, d);
    for (let i = 1; i <= lim; i++) {
      // Elementary symmetric e_i = (-1)^i * intPoly[d - i]
      const coef = intPoly[d - i];
      if (i < k) {
        s -= coef * powerTraces[k - i];
      } else {
        s -= BigInt(k) * coef;
      }
    }
    powerTraces[k] = s;
  }

  const traceOfVec = (v: readonly Fraction[]): Fraction => {
    let total = FRACTION_ZERO;
    for (let i = 0; i < d; i++) {
      if (v[i].numerator !== 0n) {
        total = total.add(v[i].mul(new Fraction(powerTraces[i], 1n)));
      }
    }
    return total;
  };

  const discOfBasis = (W: readonly (readonly Fraction[])[]): bigint => {
    const gram: Fraction[][] = Array.from({ length: d }, (_, i) =>
      Array.from({ length: d }, (_, j) => traceOfVec(polyMulMod(W[i], W[j])))
    );
    const det = detFractionMatrix(gram);
    return det.numerator;
  };

  let W: Fraction[][] = Array.from({ length: d }, (_, i) =>
    Array.from({ length: d }, (_, j) => (i === j ? FRACTION_ONE : FRACTION_ZERO))
  );
  let disc = discOfBasis(W);
  const absDisc = disc < 0n ? -disc : disc;
  const factors = factorizeBigInt(fnName, absDisc);

  for (const [p, e] of factors) {
    if (e < 2) continue;
    const p2 = p * p;
    while (disc % p2 === 0n) {
      const Winv = invertFractionMatrix(W);
      // Structure constants C[j][i][k] = coeff of omega_k in omega_i * omega_j (exact integers).
      const C: bigint[][][] = [];
      for (let j = 0; j < d; j++) {
        const Cj: bigint[][] = [];
        for (let i = 0; i < d; i++) {
          const prod = polyMulMod(W[i], W[j]);
          const coords = new Array<bigint>(d);
          for (let k = 0; k < d; k++) {
            let sum = FRACTION_ZERO;
            for (let m = 0; m < d; m++) {
              if (prod[m].numerator !== 0n && Winv[m][k].numerator !== 0n) {
                sum = sum.add(prod[m].mul(Winv[m][k]));
              }
            }
            coords[k] = sum.numerator;
          }
          Cj.push(coords);
        }
        C.push(Cj);
      }

      // Frobenius map x -> x^(p^m) mod p on O/pO where p^m >= d.
      let pm = p;
      while (pm < BigInt(d)) pm *= p;

      const oneInW: bigint[] = Array.from({ length: d }, (_, k) => {
        const v = Winv[0][k].numerator % p;
        return v < 0n ? v + p : v;
      });

      const mulModP = (u: readonly bigint[], v: readonly bigint[]): bigint[] => {
        const out = new Array<bigint>(d).fill(0n);
        for (let i = 0; i < d; i++) {
          if (u[i] === 0n) continue;
          for (let j = 0; j < d; j++) {
            if (v[j] === 0n) continue;
            const uv = (u[i] * v[j]) % p;
            for (let k = 0; k < d; k++) {
              out[k] = (out[k] + uv * C[j][i][k]) % p;
            }
          }
        }
        for (let k = 0; k < d; k++) {
          if (out[k] < 0n) out[k] += p;
        }
        return out;
      };

      const powModP = (u: readonly bigint[], expIn: bigint): bigint[] => {
        let res = oneInW.slice();
        let base = u.map((x) => ((x % p) + p) % p);
        let exp = expIn;
        while (exp > 0n) {
          if ((exp & 1n) === 1n) res = mulModP(res, base);
          exp >>= 1n;
          if (exp > 0n) base = mulModP(base, base);
        }
        return res;
      };

      const fCols: bigint[][] = [];
      for (let j = 0; j < d; j++) {
        const ej = new Array<bigint>(d).fill(0n);
        ej[j] = 1n;
        fCols.push(powModP(ej, pm));
      }
      const fMat: bigint[][] = Array.from({ length: d }, (_, row) =>
        Array.from({ length: d }, (_, col) => fCols[col][row])
      );
      const radVecs = kernelModP(fMat, p);

      // Basis V of p-radical I_p in O-coordinates.
      const pId: bigint[][] = Array.from({ length: d }, (_, i) =>
        Array.from({ length: d }, (_, j) => (i === j ? p : 0n))
      );
      const V = hnfRowsBigInt([...radVecs, ...pId]);
      const Vinv = invertFractionMatrix(V.map((row) => row.map((v) => new Fraction(v, 1n))));

      // Build A_j = V * C_j * V^-1 (exact integer matrix) and find kernel of sum y_j * A_j = 0 mod p.
      const sysMat: bigint[][] = Array.from({ length: d * d }, () => new Array<bigint>(d).fill(0n));
      for (let j = 0; j < d; j++) {
        const VC: bigint[][] = Array.from({ length: d }, (_, a) =>
          Array.from({ length: d }, (_, b) => {
            let s = 0n;
            for (let m = 0; m < d; m++) s += V[a][m] * C[j][m][b];
            return s;
          })
        );
        for (let a = 0; a < d; a++) {
          for (let b = 0; b < d; b++) {
            let sum = FRACTION_ZERO;
            for (let m = 0; m < d; m++) {
              if (VC[a][m] !== 0n && Vinv[m][b].numerator !== 0n) {
                sum = sum.add(new Fraction(VC[a][m], 1n).mul(Vinv[m][b]));
              }
            }
            const r = sum.numerator % p;
            sysMat[a * d + b][j] = r < 0n ? r + p : r;
          }
        }
      }

      const multKer = kernelModP(sysMat, p);
      if (multKer.length === 0) {
        break;
      }

      const newInO = hnfRowsBigInt([...multKer, ...pId]);
      const nextW: Fraction[][] = Array.from({ length: d }, (_, i) =>
        Array.from({ length: d }, (_, k) => {
          let sum = FRACTION_ZERO;
          for (let m = 0; m < d; m++) {
            if (newInO[i][m] !== 0n && W[m][k].numerator !== 0n) {
              sum = sum.add(new Fraction(newInO[i][m], p).mul(W[m][k]));
            }
          }
          return sum;
        })
      );
      W = canonicalLowerTriangularBasis(nextW);
      disc = discOfBasis(W);
    }
  }

  return { disc, basis: canonicalLowerTriangularBasis(W) };
}

/**
 * Compute an integral basis `{w_1, ..., w_d}` of the ring of integers `O_K` of a number field
 * `K = Q(theta)` as an array of {@link AlgebraicNumber} objects.
 *
 * Matches Wolfram Language `NumberFieldIntegralBasis[K]`. Uses exact closed-form reduction
 * for quadratic fields and Zassenhaus's Round 2 algorithm for higher degrees.
 *
 * @param field - Squarefree defining polynomial (ascending `[a0, ..., ad]`) or {@link AlgebraicNumber}
 * @returns Array of `d = [K : Q]` integral basis elements in canonical lower-triangular form
 * @throws TypeError if `field` has an invalid type
 * @throws RangeError if the defining polynomial is reducible (degree 2) or not squarefree
 *
 * @example
 * ```ts
 * // Q(sqrt(5)): [1, (1 + sqrt(5))/2]
 * numberFieldIntegralBasis([-5, 0, 1]);
 * // Q(sqrt(2)): [1, sqrt(2)]
 * numberFieldIntegralBasis([-2, 0, 1]);
 * ```
 */
export function numberFieldIntegralBasis(field: NumberFieldSpec): AlgebraicNumber[] {
  const resolved = resolveField(field, 'numberFieldIntegralBasis');
  if (resolved.degree === 1) {
    return [algebraicNumber(resolved.minPoly, [FRACTION_ONE])];
  }
  if (resolved.degree === 2) {
    const info = resolveQuadratic(resolved, 'numberFieldIntegralBasis');
    const mod4 = ((info.D % 4n) + 4n) % 4n;
    const w0 = algebraicNumber(resolved.minPoly, [FRACTION_ONE]);
    const w1 =
      mod4 === 1n
        ? fromSqrtDCoords(info, new Fraction(1n, 2n), new Fraction(1n, 2n))
        : fromSqrtDCoords(info, FRACTION_ZERO, FRACTION_ONE);
    return [w0, w1];
  }
  const { basis } = round2MaximalOrder(resolved.intPoly, 'numberFieldIntegralBasis');
  return mapBasisBackToTheta(resolved.minPoly, resolved.scale, basis);
}

/**
 * Compute the exact field discriminant `d_K` of a number field `K = Q(theta)`.
 *
 * Matches Wolfram Language `NumberFieldDiscriminant[K]`: equals `det(Tr(w_i * w_j))`
 * over an integral basis `{w_i}` of `O_K`. Returns an exact `bigint` (e.g. `5n` for
 * `Q(sqrt(5))`, `8n` for `Q(sqrt(2))`, `-3n` for `Q(sqrt(-3))`, `-108n` for `Q(2^(1/3))`,
 * `-503n` for Dedekind's cubic `x^3 - x^2 - 2x - 8`).
 *
 * @param field - Squarefree defining polynomial (ascending `[a0, ..., ad]`) or {@link AlgebraicNumber}
 * @returns Exact field discriminant `d_K` as `bigint`
 * @throws TypeError if `field` has an invalid type
 * @throws RangeError if the defining polynomial is not squarefree
 *
 * @example
 * ```ts
 * numberFieldDiscriminant([-5, 0, 1]);          // 5n
 * numberFieldDiscriminant([-2, 0, 1]);          // 8n
 * numberFieldDiscriminant([-2, 0, 0, 1]);       // -108n
 * numberFieldDiscriminant([-8, -2, -1, 1]);     // -503n
 * ```
 */
export function numberFieldDiscriminant(field: NumberFieldSpec): bigint {
  const resolved = resolveField(field, 'numberFieldDiscriminant');
  if (resolved.degree === 1) return 1n;
  if (resolved.degree === 2) {
    return resolveQuadratic(resolved, 'numberFieldDiscriminant').dK;
  }
  return round2MaximalOrder(resolved.intPoly, 'numberFieldDiscriminant').disc;
}

// =============================================================================
// Roots of Unity (Row 67)
// =============================================================================

/**
 * Return all roots of unity belonging to the number field `K = Q(theta)`.
 *
 * Matches Wolfram Language `NumberFieldRootsOfUnity[K]`:
 * - Any field with a real embedding (`r1 > 0`) contains only `{-1, 1}`.
 * - Imaginary quadratic fields contain 4 roots of unity for `Q(i)` (`d_K = -4`),
 *   6 roots of unity for `Q(sqrt(-3))` (`d_K = -3`), and 2 (`{-1, 1}`) otherwise.
 * - Cyclotomic extensions `Q(zeta_m)` contain all `lcm(2, m)` roots of unity.
 *
 * @param field - Squarefree defining polynomial (ascending `[a0, ..., ad]`) or {@link AlgebraicNumber}
 * @returns Array of all roots of unity in `K` as {@link AlgebraicNumber} objects
 * @throws TypeError if `field` has an invalid type
 * @throws RangeError if the defining polynomial is not squarefree
 *
 * @example
 * ```ts
 * numberFieldRootsOfUnity([1, 0, 1]);  // 4 elements: 1, -1, i, -i
 * numberFieldRootsOfUnity([3, 0, 1]);  // 6 elements in Q(sqrt(-3))
 * numberFieldRootsOfUnity([-2, 0, 1]); // 2 elements: 1, -1
 * ```
 */
export function numberFieldRootsOfUnity(field: NumberFieldSpec): AlgebraicNumber[] {
  const resolved = resolveField(field, 'numberFieldRootsOfUnity');
  const one = algebraicNumber(resolved.minPoly, [FRACTION_ONE]);
  const negOne = algebraicNumber(resolved.minPoly, [FRACTION_NEG_ONE]);
  const [r1] = numberFieldSignature(resolved.minPoly);
  if (r1 > 0) {
    return [one, negOne];
  }
  if (resolved.degree === 2) {
    const info = resolveQuadratic(resolved, 'numberFieldRootsOfUnity');
    if (info.dK === -4n) {
      // Q(i): 1, i, -1, -i
      const iElem = fromSqrtDCoords(info, FRACTION_ZERO, FRACTION_ONE);
      const negIElem = fromSqrtDCoords(info, FRACTION_ZERO, FRACTION_NEG_ONE);
      return [one, iElem, negOne, negIElem];
    }
    if (info.dK === -3n) {
      // Q(sqrt(-3)): powers of zeta_6 = (1 + sqrt(-3)) / 2
      const half = new Fraction(1n, 2n);
      const negHalf = new Fraction(-1n, 2n);
      return [
        one,
        fromSqrtDCoords(info, half, half),
        fromSqrtDCoords(info, negHalf, half),
        negOne,
        fromSqrtDCoords(info, negHalf, negHalf),
        fromSqrtDCoords(info, half, negHalf),
      ];
    }
    return [one, negOne];
  }

  // Totally complex higher-degree field: check if generator theta is a root of unity (cyclotomic).
  const gen = algebraicNumber(resolved.minPoly);
  const d = resolved.degree;
  const maxM = Math.max(6, 2 * d * d + 2);
  let primOrder = 0;
  for (let m = 3; m <= maxM; m++) {
    if (eulerPhiBigInt(BigInt(m)) !== BigInt(d)) continue;
    const p = algPow(gen, m);
    if (p.coeffs[0].equals(FRACTION_ONE) && p.coeffs.slice(1).every((c) => c.numerator === 0n)) {
      primOrder = m;
      break;
    }
  }
  if (primOrder > 0) {
    // Full group of roots of unity in Q(zeta_m) has order lcm(2, m).
    const roots: AlgebraicNumber[] = [];
    let cur = one;
    for (let k = 0; k < primOrder; k++) {
      roots.push(cur);
      cur = algMul(cur, gen);
    }
    if (primOrder % 2 === 1) {
      // Include -zeta^k for odd m (so 2m total roots of unity, e.g. 10 for Q(zeta_5)).
      for (let k = 0; k < primOrder; k++) {
        roots.push(
          algebraicNumber(
            resolved.minPoly,
            roots[k].coeffs.map((c) => c.neg())
          )
        );
      }
    }
    return roots;
  }

  return [one, negOne];
}

// =============================================================================
// Fundamental Units, Regulator, Class Number, Norm Representatives (Rows 61, 63, 65, 66)
// =============================================================================

interface RealQuadraticUnit {
  /** Numerator integer `u` in `eps = (u + v*sqrt(D)) / den`. */
  readonly u: bigint;
  /** Coefficient `v > 0` of `sqrt(D)` in `eps = (u + v*sqrt(D)) / den`. */
  readonly v: bigint;
  /** Denominator (`1` for `D === 2, 3 mod 4`, `2` for `D === 1 mod 4`). */
  readonly den: bigint;
  /** Exact field norm `+1n` or `-1n`. */
  readonly norm: bigint;
}

/**
 * Compute the fundamental unit `eps > 1` of the real quadratic field `Q(sqrt(D))`
 * (`D > 1` squarefree) via exact continued fraction expansion of `sqrt(D)` or `(1+sqrt(D))/2`.
 */
function realQuadraticFundamentalUnit(D: bigint): RealQuadraticUnit {
  const sD = integerSqrt(D);
  const mod4 = ((D % 4n) + 4n) % 4n;
  if (mod4 === 1n) {
    let P = 1n;
    let Q = 2n;
    const a0 = (1n + sD) / 2n;
    let a = a0;
    let pPrev = 1n;
    let p = a0;
    let qPrev = 0n;
    let q = 1n;
    for (let step = 0; step < MAX_UNIT_CF_STEPS; step++) {
      P = a * Q - P;
      Q = (D - P * P) / Q;
      if (Q === 2n) {
        const u = 2n * p - q;
        const v = q;
        const norm = (u * u - D * v * v) / 4n;
        return { u, v, den: 2n, norm };
      }
      a = (P + sD) / Q;
      [pPrev, p] = [p, a * p + pPrev];
      [qPrev, q] = [q, a * q + qPrev];
    }
    throw new RangeError(
      `realQuadraticFundamentalUnit: exceeded ${MAX_UNIT_CF_STEPS} CF steps for D=${D}`
    );
  }
  let P = 0n;
  let Q = 1n;
  const a0 = sD;
  let a = a0;
  let pPrev = 1n;
  let p = a0;
  let qPrev = 0n;
  let q = 1n;
  for (let step = 0; step < MAX_UNIT_CF_STEPS; step++) {
    P = a * Q - P;
    Q = (D - P * P) / Q;
    if (Q === 1n) {
      const norm = p * p - D * q * q;
      return { u: p, v: q, den: 1n, norm };
    }
    a = (P + sD) / Q;
    [pPrev, p] = [p, a * p + pPrev];
    [qPrev, q] = [q, a * q + qPrev];
  }
  throw new RangeError(
    `realQuadraticFundamentalUnit: exceeded ${MAX_UNIT_CF_STEPS} CF steps for D=${D}`
  );
}

/**
 * Compute a system of fundamental units of the ring of integers `O_K` (Dirichlet unit rank
 * `r = r1 + r2 - 1`).
 *
 * Matches Wolfram Language `NumberFieldFundamentalUnits[K]`:
 * - Returns `[]` whenever unit rank `r = 0` (`Q` and imaginary quadratic fields).
 * - For real quadratic fields `Q(sqrt(D))` (`r = 1`), returns `[eps]` with `eps > 1`
 *   computed exactly via the periodic continued fraction of the integral generator.
 *
 * @param field - Squarefree defining polynomial (ascending `[a0, ..., ad]`) or {@link AlgebraicNumber}
 * @returns Array of `r1 + r2 - 1` fundamental units as {@link AlgebraicNumber} objects
 * @throws TypeError if `field` has an invalid type
 * @throws RangeError if the field has degree `>= 3` (with `r >= 1`) not supported by quadratic unit search
 *
 * @example
 * ```ts
 * // Q(sqrt(5)): [(1 + sqrt(5))/2]
 * numberFieldFundamentalUnits([-5, 0, 1]);
 * // Q(sqrt(2)): [1 + sqrt(2)]
 * numberFieldFundamentalUnits([-2, 0, 1]);
 * // Q(i): []
 * numberFieldFundamentalUnits([1, 0, 1]);
 * ```
 */
export function numberFieldFundamentalUnits(field: NumberFieldSpec): AlgebraicNumber[] {
  const resolved = resolveField(field, 'numberFieldFundamentalUnits');
  const [r1, r2] = numberFieldSignature(resolved.minPoly);
  const rank = r1 + r2 - 1;
  if (rank === 0) return [];
  if (resolved.degree === 2) {
    const info = resolveQuadratic(resolved, 'numberFieldFundamentalUnits');
    const unit = realQuadraticFundamentalUnit(info.D);
    return [fromSqrtDCoords(info, new Fraction(unit.u, unit.den), new Fraction(unit.v, unit.den))];
  }
  throw new RangeError(
    `numberFieldFundamentalUnits: degree ${resolved.degree} fields with positive unit rank are not yet supported`
  );
}

/**
 * Compute the regulator `R_K` of a number field `K`.
 *
 * Matches Wolfram Language `NumberFieldRegulator[K]`:
 * - Returns `1` when unit rank `r = r1 + r2 - 1 === 0` (`Q` and imaginary quadratic fields).
 * - For real quadratic fields `Q(sqrt(D))`, returns `ln(eps)` where `eps > 1` is the
 *   fundamental unit (using overflow-safe `log` for large `BigInt` unit coordinates).
 *
 * @param field - Squarefree defining polynomial (ascending `[a0, ..., ad]`) or {@link AlgebraicNumber}
 * @returns Regulator `R_K > 0`
 * @throws TypeError if `field` has an invalid type
 * @throws RangeError if `field` is invalid or an unsupported high-degree field with `r >= 1`
 *
 * @example
 * ```ts
 * numberFieldRegulator([1, 0, 1]);   // 1
 * numberFieldRegulator([-5, 0, 1]);  // ln((1 + sqrt(5)) / 2) ≈ 0.48121182505960347
 * numberFieldRegulator([-2, 0, 1]);  // ln(1 + sqrt(2)) ≈ 0.881373587019543
 * ```
 */
export function numberFieldRegulator(field: NumberFieldSpec): number {
  const resolved = resolveField(field, 'numberFieldRegulator');
  const [r1, r2] = numberFieldSignature(resolved.minPoly);
  const rank = r1 + r2 - 1;
  if (rank === 0) return 1;
  if (resolved.degree === 2) {
    const info = resolveQuadratic(resolved, 'numberFieldRegulator');
    const unit = realQuadraticFundamentalUnit(info.D);
    // eps = (u + v*sqrt(D)) / den; use bit-length scaling so huge BigInts never overflow to Infinity.
    const uBits = unit.u.toString(2).length;
    const shift = Math.max(0, uBits - 52);
    const uScaled = Number(unit.u >> BigInt(shift));
    const vScaled = Number(unit.v >> BigInt(shift));
    const epsScaled = (uScaled + vScaled * Math.sqrt(Number(info.D))) / Number(unit.den);
    return Math.log(epsScaled) + shift * Math.LN2;
  }
  throw new RangeError(
    `numberFieldRegulator: degree ${resolved.degree} fields with positive unit rank are not yet supported`
  );
}

/**
 * Compute the ideal class number `h_K` of a number field `K`.
 *
 * Matches Wolfram Language `NumberFieldClassNumber[K]`:
 * - Returns `1` for `Q`.
 * - For imaginary quadratic fields (`d_K < 0`), counts exact reduced positive-definite
 *   primitive binary quadratic forms of discriminant `d_K`.
 * - For real quadratic fields (`d_K > 0`), counts exact equivalence cycles of reduced
 *   indefinite primitive binary quadratic forms (adjusting narrow to wide class number
 *   via the norm of the fundamental unit).
 *
 * @param field - Squarefree defining polynomial (ascending `[a0, ..., ad]`) or {@link AlgebraicNumber}
 * @returns Positive integer ideal class number `h_K`
 * @throws TypeError if `field` has an invalid type
 * @throws RangeError if the defining polynomial is not squarefree, discriminant is too large, or degree `>= 3`
 *
 * @example
 * ```ts
 * numberFieldClassNumber([1, 0, 1]);    // 1 (Q(i))
 * numberFieldClassNumber([5, 0, 1]);    // 2 (Q(sqrt(-5)))
 * numberFieldClassNumber([23, 0, 1]);   // 3 (Q(sqrt(-23)))
 * numberFieldClassNumber([-10, 0, 1]);  // 2 (Q(sqrt(10)))
 * numberFieldClassNumber([-79, 0, 1]);  // 3 (Q(sqrt(79)))
 * ```
 */
export function numberFieldClassNumber(field: NumberFieldSpec): number {
  const resolved = resolveField(field, 'numberFieldClassNumber');
  if (resolved.degree === 1) return 1;
  if (resolved.degree !== 2) {
    throw new RangeError(
      `numberFieldClassNumber: degree ${resolved.degree} fields are not yet supported`
    );
  }
  const info = resolveQuadratic(resolved, 'numberFieldClassNumber');
  const dK = info.dK;
  const absDK = dK < 0n ? -dK : dK;
  if (absDK > 10_000_000n) {
    throw new RangeError(
      `numberFieldClassNumber: |d_K| = ${absDK} exceeds supported bound 10000000`
    );
  }

  if (dK < 0n) {
    // Count reduced positive-definite primitive forms (a, b, c) with b^2 - 4ac = d_K:
    // 1 <= a <= sqrt(|d_K| / 3), |b| <= a <= c, b >= 0 if |b| === a or a === c.
    const Dabs = Number(absDK);
    const maxA = Math.floor(Math.sqrt(Dabs / 3));
    let count = 0;
    for (let a = 1; a <= maxA; a++) {
      for (let b = -a + 1; b <= a; b++) {
        const num = b * b + Dabs;
        if (num % (4 * a) !== 0) continue;
        const c = num / (4 * a);
        if (c < a) continue;
        if (c === a && b < 0) continue;
        const g = Number(gcdBigInt(gcdBigInt(BigInt(a), BigInt(Math.abs(b))), BigInt(c)));
        if (g === 1) count++;
      }
    }
    return count;
  }

  // Real quadratic: count cycles of reduced primitive indefinite forms (a, b, c) with b^2 - 4ac = d_K.
  const dNum = Number(dK);
  const sd = Math.floor(Math.sqrt(dNum));
  const reduced = new Set<string>();
  const forms: Array<[number, number, number]> = [];
  for (let b = 1; b <= sd; b++) {
    if ((dNum - b * b) % 4 !== 0) continue;
    const prod = (dNum - b * b) / 4;
    const loA = Math.floor((sd - b) / 2) + 1;
    const hiA = Math.floor((sd + b) / 2);
    for (let absA = Math.max(1, loA); absA <= hiA; absA++) {
      if (prod % absA !== 0) continue;
      const absC = prod / absA;
      const g = Number(gcdBigInt(gcdBigInt(BigInt(absA), BigInt(b)), BigInt(absC)));
      if (g !== 1) continue;
      const k1 = `${absA},${b},${-absC}`;
      const k2 = `${-absA},${b},${absC}`;
      if (!reduced.has(k1)) {
        reduced.add(k1);
        forms.push([absA, b, -absC]);
      }
      if (!reduced.has(k2)) {
        reduced.add(k2);
        forms.push([-absA, b, absC]);
      }
    }
  }

  const visited = new Set<string>();
  let cycles = 0;
  for (const start of forms) {
    const startKey = `${start[0]},${start[1]},${start[2]}`;
    if (visited.has(startKey)) continue;
    cycles++;
    let [a, b, c] = start;
    for (;;) {
      const key = `${a},${b},${c}`;
      if (visited.has(key)) break;
      visited.add(key);
      const absC = Math.abs(c);
      const twoAbsC = 2 * absC;
      const bp = sd - ((((sd + b) % twoAbsC) + twoAbsC) % twoAbsC);
      const cp = (bp * bp - dNum) / (4 * c);
      a = c;
      b = bp;
      c = cp;
    }
  }

  const unit = realQuadraticFundamentalUnit(info.D);
  return unit.norm === -1n ? cycles : cycles / 2;
}

/** Check whether two elements `(u1 + v1*sqrt(D))/den` and `(u2 + v2*sqrt(D))/den` of identical norm `m` are associates in `O_K`. */
function areQuadraticAssociates(
  u1: bigint,
  v1: bigint,
  u2: bigint,
  v2: bigint,
  D: bigint,
  den: bigint,
  m: bigint
): boolean {
  // alpha1 / alpha2 = ((u1 + v1*sqrt(D))*(u2 - v2*sqrt(D))) / (den^2 * m)
  //                 = ((u1*u2 - D*v1*v2) + (v1*u2 - u1*v2)*sqrt(D)) / (den^2 * m)
  // This lies in O_K (same den) iff den*m divides both numerators, and if den === 2 they have same parity.
  const numU = u1 * u2 - D * v1 * v2;
  const numV = v1 * u2 - u1 * v2;
  const div = den * m;
  if (numU % div !== 0n || numV % div !== 0n) return false;
  if (den === 2n) {
    const qU = numU / div;
    const qV = numV / div;
    return ((qU - qV) & 1n) === 0n;
  }
  return true;
}

/**
 * Find a complete set of non-associate algebraic integers in `O_K` having exact field norm `m`.
 *
 * Matches Wolfram Language `NumberFieldNormRepresentatives[K, m]`: returns one representative
 * from each associate class (modulo units of norm `+1`) of elements `alpha in O_K` with
 * `N_{K/Q}(alpha) === m`.
 *
 * @param field - Squarefree defining polynomial (ascending `[a0, ..., ad]`) or {@link AlgebraicNumber}
 * @param m - Target integer norm (`number` safe integer or `bigint`)
 * @returns Array of non-associate {@link AlgebraicNumber} representatives with norm `m`
 * @throws TypeError if `field` or `m` has an invalid type
 * @throws RangeError if `m` is not an integer or `field` has unsupported degree `>= 3`
 *
 * @example
 * ```ts
 * // Q(i), norm 5 -> 2 non-associate elements (1 + 2i and 2 + i):
 * numberFieldNormRepresentatives([1, 0, 1], 5);
 * // Q(i), norm 3 -> [] (no Gaussian integer has norm 3):
 * numberFieldNormRepresentatives([1, 0, 1], 3);
 * // Q(sqrt(2)), norm -1 -> [1 + sqrt(2)]:
 * numberFieldNormRepresentatives([-2, 0, 1], -1);
 * ```
 */
export function numberFieldNormRepresentatives(
  field: NumberFieldSpec,
  m: number | bigint
): AlgebraicNumber[] {
  const resolved = resolveField(field, 'numberFieldNormRepresentatives');
  let mBig: bigint;
  if (typeof m === 'bigint') {
    mBig = m;
  } else if (typeof m === 'number') {
    if (!Number.isSafeInteger(m)) {
      throw new RangeError('numberFieldNormRepresentatives: m must be a safe integer');
    }
    mBig = BigInt(m);
  } else {
    throw new TypeError('numberFieldNormRepresentatives: m must be an integer number or bigint');
  }

  if (mBig === 0n) {
    return [algebraicNumber(resolved.minPoly, [FRACTION_ZERO])];
  }
  if (resolved.degree === 1) {
    return [algebraicNumber(resolved.minPoly, [new Fraction(mBig, 1n)])];
  }
  if (resolved.degree !== 2) {
    throw new RangeError(
      `numberFieldNormRepresentatives: degree ${resolved.degree} fields are not yet supported`
    );
  }

  const info = resolveQuadratic(resolved, 'numberFieldNormRepresentatives');
  const D = info.D;
  const mod4 = ((D % 4n) + 4n) % 4n;
  const den = mod4 === 1n ? 2n : 1n;
  const candidates: Array<[bigint, bigint]> = [];

  if (D < 0n) {
    // Imaginary quadratic: norm is always non-negative.
    if (mBig < 0n) return [];
    const absD = -D;
    const rhs = den * den * mBig; // u^2 + |D|*v^2 = den^2 * m
    const maxV = integerSqrt(rhs / absD);
    if (maxV > 1_000_000n) {
      throw new RangeError('numberFieldNormRepresentatives: search range exceeds 1000000');
    }
    for (let v = 0n; v <= maxV; v++) {
      const u2 = rhs - absD * v * v;
      const u = integerSqrt(u2);
      if (u * u !== u2) continue;
      if (den === 2n && ((u - v) & 1n) !== 0n) continue;
      // Add both (u, v) and (-u, v) (if u > 0 and v > 0) before associate deduplication.
      candidates.push([u, v]);
      if (u > 0n && v > 0n) candidates.push([-u, v]);
    }
  } else {
    // Real quadratic: every associate class has a representative with
    // sqrt(|m|) <= sigma_1(alpha) < sqrt(|m|) * eps_+ where eps_+ is smallest unit > 1 with norm +1.
    const unit = realQuadraticFundamentalUnit(D);
    let uP = unit.u;
    let vP = unit.v;
    if (unit.norm === -1n) {
      // Square the unit: ((u + v*sqrt(D))/den)^2 = ((u^2 + D*v^2) + 2*u*v*sqrt(D)) / den^2
      const numU = uP * uP + D * vP * vP;
      const numV = 2n * uP * vP;
      if (den === 2n) {
        uP = numU / 2n;
        vP = numV / 2n;
      } else {
        uP = numU;
        vP = numV;
      }
    }
    const sqrtD = Math.sqrt(Number(D));
    const epsPlus = (Number(uP) + Number(vP) * sqrtD) / Number(den);
    if (!Number.isFinite(epsPlus)) {
      throw new RangeError(
        'numberFieldNormRepresentatives: fundamental unit too large for bounded norm search'
      );
    }
    const sqrtAbsM = Math.sqrt(Number(mBig < 0n ? -mBig : mBig));
    // Upper bound on |v|: |sigma_1 - sigma_2| / sqrt(D) <= sqrt(|m|) * (eps_+ + 1) / sqrt(D).
    const maxVNum = Math.ceil((Number(den) * sqrtAbsM * (epsPlus + 1)) / sqrtD) + 2;
    if (maxVNum > 1_000_000) {
      throw new RangeError('numberFieldNormRepresentatives: search range exceeds 1000000');
    }
    const rhsBase = den * den * mBig;
    for (let vNum = -maxVNum; vNum <= maxVNum; vNum++) {
      const v = BigInt(vNum);
      const u2 = D * v * v + rhsBase;
      if (u2 < 0n) continue;
      const u = integerSqrt(u2);
      if (u * u !== u2) continue;
      if (den === 2n && ((u - v) & 1n) !== 0n) continue;
      // Keep representative with positive first embedding (u + v*sqrt(D) > 0) or nonnegative u.
      if (Number(u) + Number(v) * sqrtD > 0) {
        candidates.push([u, v]);
      } else if (u > 0n) {
        candidates.push([-u, v]);
      }
    }
  }

  // Deduplicate associates modulo units of norm +1.
  const reps: Array<[bigint, bigint]> = [];
  for (const [u, v] of candidates) {
    let dup = false;
    for (const [ru, rv] of reps) {
      if (areQuadraticAssociates(u, v, ru, rv, D, den, mBig)) {
        dup = true;
        break;
      }
    }
    if (!dup) reps.push([u, v]);
  }

  return reps.map(([u, v]) => fromSqrtDCoords(info, new Fraction(u, den), new Fraction(v, den)));
}
