/**
 * Dirichlet characters and Dirichlet L-functions (`DirichletCharacter`, `DirichletL`).
 *
 * - `dirichletCharacter(k, j, n)` decomposes `(Z/kZ)^*` into prime-power cyclic factors
 *   with `j = 1` always denoting the principal character and odd prime-power components
 *   indexed by powers of the smallest primitive root (matching Wolfram Language's
 *   `DirichletCharacter[k, j, n]` ordering).
 * - `dirichletL(k, j, s)` evaluates `L(s, chi_{k, j})` across the complex plane via the
 *   exact Hurwitz zeta decomposition `k^(-s) * sum_{a=1}^k chi(a) * zeta(s, a/k)` using
 *   Euler-Maclaurin summation, and via exact digamma summation `-1/k * sum chi(a) * psi(a/k)`
 *   at `s = 1` for non-principal characters.
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import { gcdBigInt } from '@danielsimonjr/mathts-core/internal';
import { eulerPhiBigInt, factorizeBigInt } from '../../combinatorics/integers.js';
import { discreteLog, primitiveRoot } from '../extra.js';

/** Maximum modulus `k` supported by the O(k) Hurwitz decomposition in {@link dirichletL}. */
const DIRICHLET_L_MAX_K = 10_000;

/** Exact `B_{2m} / (2m)!` for `m = 1..12` (Euler-Maclaurin tail of Hurwitz zeta). */
const BERNOULLI_DIV_FACT: readonly number[] = [
  0.08333333333333333, -0.001388888888888889, 3.306878306878307e-5, -8.267195767195768e-7,
  2.08767569878681e-8, -5.284190138687493e-10, 1.3382536530684679e-11, -3.3896802963225827e-13,
  8.586062056277845e-15, -2.174868698558062e-16, 5.5090028283602295e-18, -1.3954464685812522e-19,
];

/** Exact `B_{2m} / (2m)` for `m = 1..10` (asymptotic expansion of real digamma `psi(x)`). */
const BERNOULLI_DIV_2M: readonly number[] = [
  0.08333333333333333, -0.008333333333333333, 0.003968253968253968, -0.004166666666666667,
  0.007575757575757576, -0.021092796092796094, 0.08333333333333333, -0.4432598039215686,
  3.0539543302701198, -26.456212121212122,
];

interface CyclicFactor {
  readonly modulus: number;
  readonly order: number;
  readonly kind: 'twoSign' | 'twoFive' | 'oddPrimePower';
  readonly generator: number;
  readonly exponent: number;
}

/** Build the canonical cyclic decomposition of `(Z/kZ)^*`. */
function unitGroupFactors(k: number): CyclicFactor[] {
  const factors: CyclicFactor[] = [];
  for (const [pBig, e] of factorizeBigInt('dirichletCharacter', BigInt(k))) {
    const p = Number(pBig);
    const q = Math.pow(p, e);
    if (p === 2) {
      if (e === 2) {
        factors.push({ modulus: 4, order: 2, kind: 'twoSign', generator: 3, exponent: 2 });
      } else if (e >= 3) {
        factors.push({ modulus: q, order: 2, kind: 'twoSign', generator: q - 1, exponent: e });
        factors.push({
          modulus: q,
          order: 1 << (e - 2),
          kind: 'twoFive',
          generator: 5,
          exponent: e,
        });
      }
    } else {
      const order = (q / p) * (p - 1);
      const g = primitiveRoot(q);
      factors.push({ modulus: q, order, kind: 'oddPrimePower', generator: g, exponent: e });
    }
  }
  return factors;
}

/**
 * Find `(s, m)` such that odd `x === (-1)^s * 5^m (mod 2^e)` with `s in {0, 1}` and
 * `0 <= m < 2^(e-2)` via `O(e)` Hensel bit-lifting.
 */
function decomposeModPowerOfTwo(xOdd: number, e: number): { s: number; m: number } {
  const mod = 1 << e;
  let u = ((xOdd % mod) + mod) % mod;
  const s = (u & 3) === 3 ? 1 : 0;
  if (s === 1) {
    u = (mod - u) % mod;
  }
  // Now u === 1 (mod 4); find m in [0, 2^(e-2)) with 5^m === u (mod 2^e).
  let m = 0;
  let curPow = 1n; // 5^m mod 2^e
  let stepPow = 5n; // 5^(2^bit) mod 2^e
  const bigMod = 1n << BigInt(e);
  const bigU = BigInt(u);
  for (let bit = 0; bit < e - 2; bit++) {
    const mask = (1n << BigInt(bit + 3)) - 1n;
    if ((curPow & mask) !== (bigU & mask)) {
      m |= 1 << bit;
      curPow = (curPow * stepPow) % bigMod;
    }
    stepPow = (stepPow * stepPow) % bigMod;
  }
  return { s, m };
}

/** Decompose `j - 1` into character exponents `[a_0, ..., a_{r-1}]` for each cyclic factor. */
function characterExponents(factors: readonly CyclicFactor[], j: number): number[] {
  const exps = new Array<number>(factors.length).fill(0);
  let rem = j - 1;
  for (let i = factors.length - 1; i >= 0; i--) {
    const ord = factors[i].order;
    exps[i] = rem % ord;
    rem = Math.floor(rem / ord);
  }
  return exps;
}

/** Evaluate exact root-of-unity phase `(num / den)` mod 1, snapping exact quarter-turns. */
function rootOfUnityFromFraction(num: bigint, den: bigint): Complex {
  const r = ((num % den) + den) % den;
  if (r === 0n) return new Complex(1, 0);
  const g = gcdBigInt(r, den);
  const rn = r / g;
  const rd = den / g;
  if (rd === 2n) return new Complex(-1, 0);
  if (rd === 4n) return rn === 1n ? new Complex(0, 1) : new Complex(0, -1);
  const angle = (2 * Math.PI * Number(rn)) / Number(rd);
  return new Complex(Math.cos(angle), Math.sin(angle));
}

/** Evaluate `chi_{k, j}(n)` given precomputed cyclic decomposition and character exponents. */
function evalCharacterWithFactors(
  k: number,
  factors: readonly CyclicFactor[],
  exps: readonly number[],
  n: bigint
): Complex {
  const kBig = BigInt(k);
  const nMod = Number(((n % kBig) + kBig) % kBig);
  if (gcdBigInt(BigInt(nMod), kBig) !== 1n) {
    return new Complex(0, 0);
  }
  if (factors.length === 0) {
    return new Complex(1, 0);
  }

  let phaseNum = 0n;
  let phaseDen = 1n;
  let cachedTwoE = -1;
  let cachedTwoDecomp: { s: number; m: number } | null = null;

  for (let i = 0; i < factors.length; i++) {
    const a = exps[i];
    if (a === 0) continue;
    const f = factors[i];
    let discLog: number;
    if (f.kind === 'twoSign') {
      if (f.exponent === 2) {
        discLog = (nMod & 3) === 3 ? 1 : 0;
      } else {
        if (cachedTwoE !== f.exponent || cachedTwoDecomp === null) {
          cachedTwoE = f.exponent;
          cachedTwoDecomp = decomposeModPowerOfTwo(nMod, f.exponent);
        }
        discLog = cachedTwoDecomp.s;
      }
    } else if (f.kind === 'twoFive') {
      if (cachedTwoE !== f.exponent || cachedTwoDecomp === null) {
        cachedTwoE = f.exponent;
        cachedTwoDecomp = decomposeModPowerOfTwo(nMod, f.exponent);
      }
      discLog = cachedTwoDecomp.m;
    } else {
      discLog = discreteLog(f.generator, nMod % f.modulus, f.modulus);
    }
    const num = BigInt(a) * BigInt(discLog);
    const den = BigInt(f.order);
    phaseNum = phaseNum * den + num * phaseDen;
    phaseDen *= den;
    const g = gcdBigInt(phaseNum, phaseDen);
    phaseNum /= g;
    phaseDen /= g;
  }

  return rootOfUnityFromFraction(phaseNum, phaseDen);
}

/**
 * Evaluate the Dirichlet character `chi_{k, j}(n)` of modulus `k` and index `j` at integer `n`.
 *
 * Matches Wolfram Language `DirichletCharacter[k, j, n]`:
 * - `k >= 1` is the modulus, `1 <= j <= eulerPhi(k)` indexes the characters modulo `k`.
 * - `j = 1` is always the principal character (`1` if `gcd(n, k) === 1`, `0` otherwise).
 * - Returns `0` (as `Complex(0, 0)`) when `gcd(n, k) > 1`, and a root of unity otherwise
 *   (snapping exact values `1, -1, i, -i` with zero floating-point drift).
 *
 * @param k - Positive integer modulus (`k >= 1`)
 * @param j - Character index (`1 <= j <= eulerPhi(k)`)
 * @param n - Integer evaluation point (`number` safe integer or `bigint`)
 * @returns Character value as a {@link Complex} number
 * @throws TypeError if arguments have invalid types
 * @throws RangeError if `k < 1`, `j` is outside `[1, eulerPhi(k)]`, or `n` is not an integer
 *
 * @example
 * ```ts
 * dirichletCharacter(4, 2, 1); // Complex(1, 0)
 * dirichletCharacter(4, 2, 3); // Complex(-1, 0)
 * dirichletCharacter(5, 2, 2); // Complex(0, 1) (i)
 * ```
 */
export function dirichletCharacter(k: number, j: number, n: number | bigint): Complex {
  if (typeof k !== 'number' || typeof j !== 'number') {
    throw new TypeError('dirichletCharacter: k and j must be numbers');
  }
  if (!Number.isSafeInteger(k) || k < 1) {
    throw new RangeError('dirichletCharacter: modulus k must be a positive integer');
  }
  const phi = Number(eulerPhiBigInt(BigInt(k)));
  if (!Number.isSafeInteger(j) || j < 1 || j > phi) {
    throw new RangeError(`dirichletCharacter: index j must be an integer in [1, ${phi}]`);
  }
  let nBig: bigint;
  if (typeof n === 'bigint') {
    nBig = n;
  } else if (typeof n === 'number') {
    if (!Number.isSafeInteger(n)) {
      throw new RangeError('dirichletCharacter: n must be a safe integer');
    }
    nBig = BigInt(n);
  } else {
    throw new TypeError('dirichletCharacter: n must be a number or bigint');
  }

  const factors = unitGroupFactors(k);
  const exps = characterExponents(factors, j);
  return evalCharacterWithFactors(k, factors, exps, nBig);
}

// =============================================================================
// DirichletL via Hurwitz Zeta Euler-Maclaurin & Digamma at s = 1 (Row 12)
// =============================================================================

/** Real digamma function `psi(x)` for `x > 0` accurate to ~1e-15. */
function digammaReal(xIn: number): number {
  let x = xIn;
  let result = 0;
  while (x < 10) {
    result -= 1 / x;
    x += 1;
  }
  const invX = 1 / x;
  const invX2 = invX * invX;
  result += Math.log(x) - 0.5 * invX;
  let pow = invX2;
  for (let m = 0; m < BERNOULLI_DIV_2M.length; m++) {
    result -= BERNOULLI_DIV_2M[m] * pow;
    pow *= invX2;
  }
  return result;
}

/** Complex power `base^(er + i*ei)` for real positive `base > 0`. */
function realPowComplex(base: number, er: number, ei: number): { re: number; im: number } {
  const lnB = Math.log(base);
  const mag = Math.exp(er * lnB);
  const ang = ei * lnB;
  return { re: mag * Math.cos(ang), im: mag * Math.sin(ang) };
}

/** Evaluate Bernoulli polynomial `B_m(q)` for small integer `m >= 1` via exact recurrence. */
function bernoulliPoly(m: number, q: number): number {
  // Compute Bernoulli numbers B_0..B_m (with B_1 = -1/2) via Akiyama-Tanigawa / recurrence.
  const B = new Array<number>(m + 1).fill(0);
  B[0] = 1;
  if (m >= 1) B[1] = -0.5;
  for (let k = 2; k <= m; k += 2) {
    // B_k = -1/(k+1) * sum_{j=0}^{k-1} C(k+1, j) * B_j
    let s = 0;
    let comb = 1; // C(k+1, 0)
    for (let j = 0; j < k; j++) {
      s += comb * B[j];
      comb = (comb * (k + 1 - j)) / (j + 1);
    }
    B[k] = -s / (k + 1);
  }
  // B_m(q) = sum_{r=0}^m C(m, r) * B_r * q^(m - r)
  let total = 0;
  let comb = 1;
  for (let r = 0; r <= m; r++) {
    if (B[r] !== 0) {
      total += comb * B[r] * Math.pow(q, m - r);
    }
    comb = (comb * (m - r)) / (r + 1);
  }
  return total;
}

/**
 * Hurwitz zeta function `zeta(sr + i*si, q)` for `0 < q <= 1` and `s != 1`,
 * evaluated to ~1e-14 via exact Bernoulli polynomials at non-positive integers
 * and Euler-Maclaurin summation elsewhere.
 */
function hurwitzZeta(sr: number, si: number, q: number): { re: number; im: number } {
  if (si === 0 && sr <= 0 && Number.isInteger(sr) && sr >= -25) {
    const n = -sr;
    return { re: -bernoulliPoly(n + 1, q) / (n + 1), im: 0 };
  }
  const sAbs = Math.hypot(sr, si);
  const N = Math.max(14, Math.ceil(sAbs) + 12);
  let sumR = 0;
  let sumI = 0;
  for (let n = 0; n < N; n++) {
    const t = realPowComplex(n + q, -sr, -si);
    sumR += t.re;
    sumI += t.im;
  }

  const nq = N + q;
  // Integral term: (N + q)^(1 - s) / (s - 1)
  const p1 = realPowComplex(nq, 1 - sr, -si);
  const dmR = sr - 1;
  const dmI = si;
  const dm2 = dmR * dmR + dmI * dmI;
  sumR += (p1.re * dmR + p1.im * dmI) / dm2;
  sumI += (p1.im * dmR - p1.re * dmI) / dm2;

  // Trapezoidal endpoint term: 0.5 * (N + q)^(-s)
  const p0 = realPowComplex(nq, -sr, -si);
  sumR += 0.5 * p0.re;
  sumI += 0.5 * p0.im;

  // Bernoulli correction tail
  const invNq2 = 1 / (nq * nq);
  let pochR = sr;
  let pochI = si;
  let pow = realPowComplex(nq, -sr - 1, -si);

  for (let m = 1; m <= BERNOULLI_DIV_FACT.length; m++) {
    if (m > 1) {
      const a = 2 * m - 3;
      const b = 2 * m - 2;
      // poch *= (s + a) * (s + b)
      const f1r = sr + a;
      const f1i = si;
      const f2r = sr + b;
      const f2i = si;
      const mr = f1r * f2r - f1i * f2i;
      const mi = f1r * f2i + f1i * f2r;
      const npr = pochR * mr - pochI * mi;
      const npi = pochR * mi + pochI * mr;
      pochR = npr;
      pochI = npi;
      pow = { re: pow.re * invNq2, im: pow.im * invNq2 };
    }
    const c = BERNOULLI_DIV_FACT[m - 1];
    const tr = c * (pochR * pow.re - pochI * pow.im);
    const ti = c * (pochR * pow.im + pochI * pow.re);
    sumR += tr;
    sumI += ti;
    if (tr * tr + ti * ti < 1e-32 * (sumR * sumR + sumI * sumI)) {
      break;
    }
  }
  return { re: sumR, im: sumI };
}

/**
 * Evaluate the Dirichlet L-function `L(s, chi_{k, j}) = sum_{n=1}^infty chi_{k, j}(n) / n^s`
 * and its analytic continuation to all real or complex `s`.
 *
 * Matches Wolfram Language `DirichletL[k, j, s]`:
 * - Uses exact Hurwitz zeta decomposition `k^(-s) * sum_{a=1}^k chi(a) * zeta(s, a/k)`
 *   for `s != 1`, valid across the entire complex plane (including `Re(s) <= 0` and the
 *   critical strip `0 < Re(s) < 1`).
 * - At `s = 1`, returns `Complex(Infinity, 0)` for the principal character (`j === 1`) and
 *   uses the exact digamma identity `-1/k * sum chi(a) * psi(a/k)` for non-principal characters.
 *
 * @param k - Positive integer modulus (`1 <= k <= 10,000`)
 * @param j - Character index (`1 <= j <= eulerPhi(k)`)
 * @param s - Real `number` or {@link Complex} evaluation point
 * @returns Value of `L(s, chi_{k, j})` as a {@link Complex} number
 * @throws TypeError if arguments have invalid types
 * @throws RangeError if `k` or `j` is out of bounds
 *
 * @example
 * ```ts
 * dirichletL(4, 2, 1); // Complex(pi/4, 0) ≈ 0.7853981633974483
 * dirichletL(4, 2, 2); // Complex(Catalan, 0) ≈ 0.915965594177219
 * dirichletL(1, 1, 2); // Complex(pi^2/6, 0) ≈ 1.6449340668482264
 * ```
 */
export function dirichletL(k: number, j: number, s: number | Complex): Complex {
  if (typeof k !== 'number' || typeof j !== 'number') {
    throw new TypeError('dirichletL: k and j must be numbers');
  }
  if (!Number.isSafeInteger(k) || k < 1 || k > DIRICHLET_L_MAX_K) {
    throw new RangeError(`dirichletL: modulus k must be an integer in [1, ${DIRICHLET_L_MAX_K}]`);
  }
  const phi = Number(eulerPhiBigInt(BigInt(k)));
  if (!Number.isSafeInteger(j) || j < 1 || j > phi) {
    throw new RangeError(`dirichletL: index j must be an integer in [1, ${phi}]`);
  }

  let sr: number;
  let si: number;
  if (typeof s === 'number') {
    sr = s;
    si = 0;
  } else if (isComplex(s)) {
    sr = s.re;
    si = s.im;
  } else {
    throw new TypeError('dirichletL: s must be a number or Complex');
  }

  if (Number.isNaN(sr) || Number.isNaN(si)) {
    return new Complex(NaN, NaN);
  }
  if (!Number.isFinite(sr) || !Number.isFinite(si)) {
    if (sr === Infinity && si === 0) return new Complex(1, 0);
    return new Complex(NaN, NaN);
  }

  const factors = unitGroupFactors(k);
  const exps = characterExponents(factors, j);
  const isPrincipal = j === 1;
  const isRealChar = exps.every((a, i) => (2 * a) % factors[i].order === 0);

  // Special point s = 1
  if (sr === 1 && si === 0) {
    if (isPrincipal) {
      return new Complex(Infinity, 0);
    }
    let sumR = 0;
    let sumI = 0;
    for (let a = 1; a <= k; a++) {
      const chi = evalCharacterWithFactors(k, factors, exps, BigInt(a));
      if (chi.re === 0 && chi.im === 0) continue;
      const psi = digammaReal(a / k);
      sumR += chi.re * psi;
      sumI += chi.im * psi;
    }
    const re = -sumR / k;
    const im = isRealChar ? 0 : -sumI / k;
    return new Complex(re, im);
  }

  // General s != 1: L(s, chi) = k^(-s) * sum_{a=1}^k chi(a) * zeta(s, a/k)
  let sumR = 0;
  let sumI = 0;
  for (let a = 1; a <= k; a++) {
    const chi = evalCharacterWithFactors(k, factors, exps, BigInt(a));
    if (chi.re === 0 && chi.im === 0) continue;
    const hz = hurwitzZeta(sr, si, a / k);
    sumR += chi.re * hz.re - chi.im * hz.im;
    sumI += chi.re * hz.im + chi.im * hz.re;
  }
  const scale = realPowComplex(k, -sr, -si);
  const outR = scale.re * sumR - scale.im * sumI;
  const outI = scale.re * sumI + scale.im * sumR;
  return new Complex(outR, si === 0 && isRealChar ? 0 : outI);
}
