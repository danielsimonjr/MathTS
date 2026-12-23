/**
 * Meijer G-function (`meijerG` / `MeijerG`) and Fox H-function (`FoxH`)
 * via unified Mellin–Barnes contour integration (DLMF §16.17–§16.19; Mathai, Saxena & Haubold 2010).
 *
 * Evaluates
 *
 *   H_{p,q}^{m,n}(z | (a_1, A_1)..(a_n, A_n); (a_{n+1}, A_{n+1})..(a_p, A_p)
 *                   | (b_1, B_1)..(b_m, B_m); (b_{m+1}, B_{m+1})..(b_q, B_q))
 *
 * using the Mellin–Barnes integral with `s -> -s`:
 *   (1 / (2*pi*i)) * int_L [ prod_{j=1}^m Gamma(b_j - B_j s) * prod_{j=1}^n Gamma(1 - a_j + A_j s)
 *                          / (prod_{j=m+1}^q Gamma(1 - b_j + B_j s) * prod_{j=n+1}^p Gamma(a_j - A_j s)) ] z^s ds
 *
 * along either a vertical contour (when the convergence parameter `delta >= 1`) or a parabolic
 * Hankel-like contour `s(t) = c + alpha*t^2 + i*t` (when `delta < 1`), automatically inverting
 * `z -> 1/z` when `mu = sum B - sum A < 0` (or `mu = 0` and `z > beta0`). This naturally handles
 * double and higher-order logarithmic poles without special-case series.
 *
 * @packageDocumentation
 */

/** A single Fox H parameter pair `[value, positiveScale]`. */
export type NumericFoxHParam = readonly [number, number];

/** Nested parameter pair `[leadingParams, trailingParams]` for `MeijerG`. */
export type MeijerGParamPair = readonly [readonly number[], readonly number[]];

/** Nested parameter pair `[leadingParams, trailingParams]` for `FoxH`. */
export type FoxHParamPair = readonly [readonly NumericFoxHParam[], readonly NumericFoxHParam[]];

/** Lanczos coefficients (g = 7) for complex log-gamma. */
const LANCZOS_C = [
  0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313,
  -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6,
  1.5056327351493116e-7,
];

const HALF_LN_2PI = 0.5 * Math.log(2 * Math.PI);

/** Complex `ln(Gamma(z))` via Lanczos `g = 7` + reflection for `Re(z) < 0.5`. */
function complexLogGamma(zr: number, zi: number): [number, number] {
  if (zr < 0.5) {
    // Reflection: Gamma(z) * Gamma(1 - z) = pi / sin(pi * z)
    // sin(pi*(x + iy)) = sin(pi*x)*cosh(pi*y) + i*cos(pi*x)*sinh(pi*y)
    const px = Math.PI * zr;
    const py = Math.PI * zi;
    // Handle large |py| without overflow in cosh/sinh:
    // ln|sin(px + i*py)| = |py| - ln 2 + ln|1 - exp(-2|py| - 2i*sign(py)*px)|
    let logSinRe: number;
    let logSinIm: number;
    if (Math.abs(py) > 20) {
      const absPy = Math.abs(py);
      const signY = py >= 0 ? 1 : -1;
      const e2 = Math.exp(-2 * absPy);
      // sin(px + i*py) = (1/(2i)) * (exp(i*px - py) - exp(-i*px + py))
      // For py > 0: dominant term is -(1/(2i)) * exp(py - i*px) = (i/2) * exp(py - i*px)
      //   = 0.5 * exp(py) * (sin(px) + i*cos(px))
      // For py < 0: dominant term is (1/(2i)) * exp(-py + i*px) = (-i/2) * exp(-py + i*px)
      //   = 0.5 * exp(-py) * (sin(px) - i*cos(px))
      const sinPx = Math.sin(px);
      const cosPx = Math.cos(px);
      const sr = sinPx * (1 + e2);
      const si = signY * cosPx * (1 - e2);
      logSinRe = absPy - Math.LN2 + Math.log(Math.hypot(sr, si));
      logSinIm = Math.atan2(si, sr);
    } else {
      const sr = Math.sin(px) * Math.cosh(py);
      const si = Math.cos(px) * Math.sinh(py);
      logSinRe = Math.log(Math.hypot(sr, si));
      logSinIm = Math.atan2(si, sr);
    }
    const [gRe, gIm] = complexLogGamma(1 - zr, -zi);
    return [Math.log(Math.PI) - logSinRe - gRe, -logSinIm - gIm];
  }

  const u = zr - 1;
  let sr = LANCZOS_C[0];
  let si = 0;
  for (let i = 1; i < LANCZOS_C.length; i++) {
    const dr = u + i;
    const d2 = dr * dr + zi * zi;
    sr += (LANCZOS_C[i] * dr) / d2;
    si -= (LANCZOS_C[i] * zi) / d2;
  }
  const tr = u + 7.5;
  const logTr = Math.log(Math.hypot(tr, zi));
  const logTi = Math.atan2(zi, tr);
  const re = HALF_LN_2PI + (u + 0.5) * logTr - zi * logTi - tr + Math.log(Math.hypot(sr, si));
  const im = (u + 0.5) * logTi + zi * logTr - zi + Math.atan2(si, sr);
  return [re, im];
}

/** Most steps along the contour of the Mellin–Barnes integral. */
const MAX_CONTOUR_STEPS = 20_000;

/** Validate a Fox H parameter list `Array<[number, number]>` with positive scaling factors. */
function validateFoxHList(list: readonly NumericFoxHParam[], fnName: string, label: string): void {
  if (!Array.isArray(list)) {
    throw new TypeError(`${fnName}: ${label} must be an array of [param, scale] pairs`);
  }
  for (let i = 0; i < list.length; i++) {
    const pair = list[i];
    if (
      !Array.isArray(pair) ||
      pair.length !== 2 ||
      typeof pair[0] !== 'number' ||
      typeof pair[1] !== 'number'
    ) {
      throw new TypeError(`${fnName}: ${label}[${i}] must be a [number, number] pair`);
    }
    if (!Number.isFinite(pair[0]) || !Number.isFinite(pair[1])) {
      throw new RangeError(`${fnName}: ${label}[${i}] parameters must be finite`);
    }
    if (!(pair[1] > 0)) {
      throw new RangeError(`${fnName}: ${label}[${i}] scaling factor must be > 0`);
    }
  }
}

/** Check whether any left pole `(a_i - 1 - k) / A_i` coincides with a right pole `(b_j + l) / B_j`. */
function hasPoleCollision(
  an: readonly NumericFoxHParam[],
  bm: readonly NumericFoxHParam[]
): boolean {
  for (const [a, A] of an) {
    for (const [b, B] of bm) {
      // Check small non-negative integers k, l where (a - 1 - k)/A === (b + l)/B
      // Equivalent to B*(a - 1) - A*b === B*k + A*l >= 0
      const rhs = B * (a - 1) - A * b;
      if (rhs < -1e-11) continue;
      if (Math.abs(A - 1) < 1e-12 && Math.abs(B - 1) < 1e-12) {
        if (Math.abs(rhs - Math.round(rhs)) < 1e-11 && Math.round(rhs) >= 0) {
          return true;
        }
      } else {
        const kMax = Math.min(20, Math.floor((rhs + 1e-9) / B));
        for (let k = 0; k <= kMax; k++) {
          const rem = rhs - B * k;
          if (rem < -1e-9) break;
          const l = rem / A;
          if (Math.abs(l - Math.round(l)) < 1e-10 && Math.round(l) >= 0) {
            return true;
          }
        }
      }
    }
  }
  return false;
}

/**
 * Unified Mellin–Barnes numerical evaluator for Fox H / Meijer G at real `z > 0`.
 */
function evaluateFoxHMellinBarnes(
  an: readonly NumericFoxHParam[],
  ap: readonly NumericFoxHParam[],
  bm: readonly NumericFoxHParam[],
  bq: readonly NumericFoxHParam[],
  z: number,
  fnName: string
): number {
  if (an.length === 0 && ap.length === 0 && bm.length === 0 && bq.length === 0) {
    throw new RangeError(`${fnName}: parameter tuples cannot all be empty`);
  }
  if (bm.length === 0 && an.length === 0) {
    return 0;
  }

  let sumA = 0;
  let sumB = 0;
  let logBeta0 = 0;
  for (const [, A] of an) {
    sumA += A;
    logBeta0 -= A * Math.log(A);
  }
  for (const [, A] of ap) {
    sumA += A;
    logBeta0 -= A * Math.log(A);
  }
  for (const [, B] of bm) {
    sumB += B;
    logBeta0 += B * Math.log(B);
  }
  for (const [, B] of bq) {
    sumB += B;
    logBeta0 += B * Math.log(B);
  }

  const mu = sumB - sumA;
  const beta0 = Math.exp(logBeta0);
  const delta =
    bm.reduce((s, [, B]) => s + B, 0) +
    an.reduce((s, [, A]) => s + A, 0) -
    bq.reduce((s, [, B]) => s + B, 0) -
    ap.reduce((s, [, A]) => s + A, 0);

  // If mu < 0 or (mu == 0 and z > beta0), use the exact inversion formula z -> 1/z:
  // H(z | (a_n; a_p) / (b_m; b_q)) = H(1/z | (1-b_m; 1-b_q) / (1-a_n; 1-a_p))
  if (mu < -1e-12 || (Math.abs(mu) <= 1e-12 && z > beta0 * (1 + 1e-12))) {
    return evaluateFoxHMellinBarnes(
      bm.map(([b, B]): NumericFoxHParam => [1 - b, B]),
      bq.map(([b, B]): NumericFoxHParam => [1 - b, B]),
      an.map(([a, A]): NumericFoxHParam => [1 - a, A]),
      ap.map(([a, A]): NumericFoxHParam => [1 - a, A]),
      1 / z,
      fnName
    );
  }

  if (Math.abs(mu) <= 1e-12 && Math.abs(z - beta0) <= 1e-12 * beta0 && delta <= 0) {
    throw new RangeError(`${fnName}: integral diverges at z = ${z} for the given parameters`);
  }

  if (hasPoleCollision(an, bm)) {
    throw new RangeError(
      `${fnName}: left and right Gamma poles coincide (invalid/divergent parameter tuple)`
    );
  }

  let left = -Infinity;
  for (const [a, A] of an) {
    left = Math.max(left, (a - 1) / A);
  }
  let right = Infinity;
  for (const [b, B] of bm) {
    right = Math.min(right, b / B);
  }
  if (left >= right - 1e-12) {
    throw new RangeError(
      `${fnName}: no separating vertical contour exists between left poles (${left}) and right poles (${right})`
    );
  }

  let c: number;
  if (!Number.isFinite(left) && !Number.isFinite(right)) {
    c = 0;
  } else if (!Number.isFinite(left)) {
    c = right - 0.5;
  } else if (!Number.isFinite(right)) {
    c = left + 0.5;
  } else {
    c = 0.5 * (left + right);
  }

  const logZ = Math.log(z);
  const evalLogPhi = (sr: number, si: number): [number, number] => {
    let re = sr * logZ;
    let im = si * logZ;
    for (const [b, B] of bm) {
      const [gr, gi] = complexLogGamma(b - B * sr, -B * si);
      re += gr;
      im += gi;
    }
    for (const [a, A] of an) {
      const [gr, gi] = complexLogGamma(1 - a + A * sr, A * si);
      re += gr;
      im += gi;
    }
    for (const [b, B] of bq) {
      const [gr, gi] = complexLogGamma(1 - b + B * sr, B * si);
      re -= gr;
      im -= gi;
    }
    for (const [a, A] of ap) {
      const [gr, gi] = complexLogGamma(a - A * sr, -A * si);
      re -= gr;
      im -= gi;
    }
    return [re, im];
  };

  // Vertical contour when delta >= 1 (exponential decay exp(-pi*delta*|t|));
  // parabolic right-bending contour s(t) = c + alpha*t^2 + i*t when delta < 1
  const alpha = delta >= 1 ? 0 : mu > 1e-12 ? 0.15 : 0.08;
  // The error of the trapezoidal rule is about exp(-2 pi d / h), d the distance to the next pole.
  const h = Math.min(0.05, 0.15 * Math.min(c - left, right - c));
  /** The trapezoidal sum on the contour through `at`, and the sum of the sizes of its terms. */
  const integrate = (at: number): { total: number; size: number } => {
    let total = 0;
    let size = 0;
    let quiet = 0;
    for (let k = 0; k <= MAX_CONTOUR_STEPS; k++) {
      const t = k * h;
      const [lpRe, lpIm] = evalLogPhi(at + alpha * t * t, t);
      if (lpRe > 700) {
        throw new RangeError(
          `${fnName}: Mellin–Barnes integrand overflowed (divergent parameters)`
        );
      }
      const mag = Math.exp(lpRe);
      // Re(exp(lp) * (1 - 2*i*alpha*t)) = mag * (cos(lpIm) + 2*alpha*t*sin(lpIm))
      const weight = k === 0 ? 0.5 : 1;
      total += weight * mag * (Math.cos(lpIm) + 2 * alpha * t * Math.sin(lpIm));
      const part = mag * (1 + 2 * alpha * t);
      size += weight * part;
      quiet = part <= 1e-18 * size ? quiet + 1 : 0;
      if (k > 12 && quiet >= 10) return { total, size };
    }
    throw new RangeError(`${fnName}: the contour integral did not converge`);
  };
  let best = integrate(c);
  // An exponentially small value cancels on a contour that passes far from the saddle point. On
  // the side without poles the contour can move there.
  const side = !Number.isFinite(left) ? -1 : !Number.isFinite(right) ? 1 : 0;
  for (let shift = 1; side !== 0 && shift < 1000; shift *= 1.5) {
    if (best.size <= 10 * Math.abs(best.total)) break;
    let next: { total: number; size: number };
    try {
      next = integrate(c + side * shift);
    } catch (error) {
      if (error instanceof RangeError) break;
      throw error;
    }
    if (next.size > 10 * best.size) break;
    if (next.size < best.size) best = next;
  }
  return (h / Math.PI) * best.total;
}

/** Validate an array of real numbers for `meijerG`. */
function toUnitFoxHParams(
  arr: readonly number[],
  fnName: string,
  label: string
): NumericFoxHParam[] {
  if (!Array.isArray(arr)) {
    throw new TypeError(`${fnName}: ${label} must be an array of numbers`);
  }
  const out: NumericFoxHParam[] = [];
  for (let i = 0; i < arr.length; i++) {
    const v = arr[i];
    if (typeof v !== 'number') {
      throw new TypeError(`${fnName}: ${label}[${i}] must be a number`);
    }
    if (!Number.isFinite(v)) {
      throw new RangeError(`${fnName}: ${label}[${i}] must be finite`);
    }
    out.push([v, 1]);
  }
  return out;
}

/** Type guard checking that a value is a 2-element pair of arrays `[arr0, arr1]`. */
function isMeijerPair(v: unknown): v is MeijerGParamPair {
  return Array.isArray(v) && v.length === 2 && Array.isArray(v[0]) && Array.isArray(v[1]);
}

/** Type guard checking that a value is a flat array of numbers. */
function isNumberList(v: unknown): v is readonly number[] {
  return Array.isArray(v) && v.every((item) => typeof item === 'number');
}

/**
 * Meijer G-function `G_{p,q}^{m,n}(z | a_1..a_n; a_{n+1}..a_p | b_1..b_m; b_{m+1}..b_q)`
 * (MATLAB `meijerG`, Mathematica `MeijerG`, DLMF §16.17).
 *
 * Accepts both calling conventions:
 * - Mathematica / `mpmath` 3-argument form: `meijerG([a_n, a_p], [b_m, b_q], z)`
 * - MATLAB 5-argument form: `meijerG(a_n, a_p, b_m, b_q, z)`
 *
 * @param a1 - Either `[a_n, a_p]` (3-arg form) or `a_n` (5-arg form)
 * @param a2 - Either `[b_m, b_q]` (3-arg form) or `a_p` (5-arg form)
 * @param a3 - Either `z` (3-arg form) or `b_m` (5-arg form)
 * @param a4 - `b_q` (5-arg form)
 * @param a5 - `z` (5-arg form)
 * @returns Numeric value of the Meijer G-function
 * @throws TypeError if parameter tuples or `z` have invalid types
 * @throws RangeError if parameters are divergent, have colliding poles, or `z <= 0`
 *
 * @example
 * meijerG([[], []], [[0], []], 2)         // exp(-2) ≈ 0.1353352832366127
 * meijerG([[1, 1], []], [[1], [0]], 2)    // ln(1 + 2) ≈ 1.0986122886681098
 * meijerG([], [], [0], [], 2)             // MATLAB 5-arg form: exp(-2)
 */
export function meijerG(aPair: MeijerGParamPair, bPair: MeijerGParamPair, z: number): number;
export function meijerG(
  an: readonly number[],
  ap: readonly number[],
  bm: readonly number[],
  bq: readonly number[],
  z: number
): number;
export function meijerG(
  a1: MeijerGParamPair | readonly number[],
  a2: MeijerGParamPair | readonly number[],
  a3: number | readonly number[],
  a4?: readonly number[],
  a5?: number
): number {
  let anRaw: readonly number[];
  let apRaw: readonly number[];
  let bmRaw: readonly number[];
  let bqRaw: readonly number[];
  let z: number;

  if (typeof a3 === 'number' && a4 === undefined && a5 === undefined) {
    // 3-arg Mathematica form: ([an, ap], [bm, bq], z)
    if (!isMeijerPair(a1) || !isMeijerPair(a2)) {
      throw new TypeError('meijerG: 3-arg form expects ([a_n, a_p], [b_m, b_q], z)');
    }
    anRaw = a1[0];
    apRaw = a1[1];
    bmRaw = a2[0];
    bqRaw = a2[1];
    z = a3;
  } else if (
    isNumberList(a1) &&
    isNumberList(a2) &&
    isNumberList(a3) &&
    isNumberList(a4) &&
    typeof a5 === 'number'
  ) {
    // 5-arg MATLAB form: (an, ap, bm, bq, z)
    anRaw = a1;
    apRaw = a2;
    bmRaw = a3;
    bqRaw = a4;
    z = a5;
  } else {
    throw new TypeError('meijerG: expected ([a_n, a_p], [b_m, b_q], z) or (a_n, a_p, b_m, b_q, z)');
  }

  if (Number.isNaN(z)) return NaN;
  if (!(z > 0) || !Number.isFinite(z)) {
    throw new RangeError('meijerG: z must be a finite positive real number');
  }

  const an = toUnitFoxHParams(anRaw, 'meijerG', 'a_n');
  const ap = toUnitFoxHParams(apRaw, 'meijerG', 'a_p');
  const bm = toUnitFoxHParams(bmRaw, 'meijerG', 'b_m');
  const bq = toUnitFoxHParams(bqRaw, 'meijerG', 'b_q');

  return evaluateFoxHMellinBarnes(an, ap, bm, bq, z, 'meijerG');
}

/**
 * Alias for {@link meijerG} (Mathematica `MeijerG`).
 */
export const MeijerG = meijerG;

/**
 * Fox H-function `H_{p,q}^{m,n}(z)` (Mathematica `FoxH`).
 *
 * Follows Wolfram's 3-argument nested tuple convention:
 * `FoxH([ [[a_1, A_1], ...], [[a_{n+1}, A_{n+1}], ...] ], [ [[b_1, B_1], ...], [[b_{m+1}, B_{m+1}], ...] ], z)`
 * with positive scaling parameters `A_j > 0, B_j > 0` and finite `z > 0`.
 * Reduces identically to `MeijerG` when all scaling parameters equal `1`.
 *
 * @param aPairs - Upper parameter pairs `[a_nPairs, a_pPairs]`
 * @param bPairs - Lower parameter pairs `[b_mPairs, b_qPairs]`
 * @param z - Finite positive real argument
 * @returns Numeric value of the Fox H-function
 * @throws TypeError if arguments have invalid structure or types
 * @throws RangeError if scaling parameters are non-positive, poles collide, or integral diverges
 *
 * @example
 * // Mittag-Leffler E_{1/2, 1}(-1) = erfcx(1)
 * FoxH([[[0, 1]], []], [[[0, 1]], [[0, 0.5]]], 1) // ~0.427583576155807
 */
export function FoxH(aPairs: FoxHParamPair, bPairs: FoxHParamPair, z: number): number {
  if (
    !Array.isArray(aPairs) ||
    aPairs.length !== 2 ||
    !Array.isArray(bPairs) ||
    bPairs.length !== 2
  ) {
    throw new TypeError('FoxH: expected ([a_nPairs, a_pPairs], [b_mPairs, b_qPairs], z)');
  }
  if (typeof z !== 'number') {
    throw new TypeError('FoxH: z must be a number');
  }
  if (Number.isNaN(z)) return NaN;
  if (!(z > 0) || !Number.isFinite(z)) {
    throw new RangeError('FoxH: z must be a finite positive real number');
  }

  const [an, ap] = aPairs;
  const [bm, bq] = bPairs;
  validateFoxHList(an, 'FoxH', 'a_n');
  validateFoxHList(ap, 'FoxH', 'a_p');
  validateFoxHList(bm, 'FoxH', 'b_m');
  validateFoxHList(bq, 'FoxH', 'b_q');

  return evaluateFoxHMellinBarnes(an, ap, bm, bq, z, 'FoxH');
}
