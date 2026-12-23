/**
 * The periodic Lamé functions and their eigenvalues (Wolfram Language `LameC`, `LameS`,
 * `LameCPrime`, `LameSPrime`, `LameEigenvalueA`, `LameEigenvalueB`; DLMF §29.3).
 *
 * They solve `y'' + (h - ν(ν+1) m sn²(z | m)) y = 0`. Hill's method expands `y` in a Fourier
 * series in `θ = π(K - z)/(2K)`, where `m sn²(z | m) = 1 - E/K - (2π²/K²) Σ n qⁿ/(1 - q²ⁿ)
 * cos(nπz/K)` (DLMF 22.11.13). The matrix of the four parity classes is symmetric, so each
 * eigenvalue is real and its eigenvector holds the Fourier coefficients.
 *
 * Normalisation (DLMF 29.3.18, 29.3.19): `∫_0^K dn(z | m) y(z)² dz = π/4`, `Ec(K) > 0` and
 * `Es'(K) < 0`. At `m = 0` the functions are `cos(j(π/2 - z))` and `sin(j(π/2 - z))`, and
 * `1/√2` for `Ec` of order 0.
 *
 * @packageDocumentation
 */

import { ellipticECompleteScalar, ellipticKScalar } from '@danielsimonjr/mathts-core/special';
import { eigh } from '@danielsimonjr/mathts-matrix';
import { integerArgument, realArgument } from '../elementwise-args.js';
import { ellipticNomeScalar } from '../integrals-and-elliptic/elliptic-extended.js';
import { jacobiDN } from '../integrals-and-elliptic/jacobi-elliptic.js';

/** Largest order `j`; the matrix has about `j/2 + 30` rows. */
const MAX_ORDER = 400;
/** Largest matrix size. It is reached for `m` above about `1 - 1e-60`, or for a large `ν`. */
const MAX_HARMONICS = 600;

/** One Lamé function: `Σ coefficients[i] · trig(harmonic(i) θ)`. */
interface LameMode {
  readonly eigenvalue: number;
  readonly sine: boolean;
  readonly first: number;
  readonly coefficients: readonly number[];
  readonly quarterPeriod: number;
}

/** The largest number of cached modes; a mode serves every `z`. */
const CACHE_SIZE = 32;
const modeCache = new Map<string, LameMode>();

/** Validate the parameters and return the mode of order `j`. */
function lameMode(fn: string, sine: boolean, nu: unknown, j: unknown, m: unknown): LameMode | null {
  const order = integerArgument(fn, 'j', j, sine ? 1 : 0);
  const degree = realArgument(fn, 'nu', nu);
  const parameter = realArgument(fn, 'm', m);
  if (Number.isNaN(degree) || Number.isNaN(parameter)) return null;
  if (order > MAX_ORDER)
    throw new RangeError(`${fn}: j must be at most ${MAX_ORDER}, got ${order}`);
  if (!Number.isFinite(degree)) throw new RangeError(`${fn}: nu must be finite`);
  if (!(parameter < 1) || parameter === -Infinity) {
    throw new RangeError(`${fn}: m must be a finite number below 1, got ${parameter}`);
  }
  // The equation holds only ν(ν+1), so ν and -1-ν give one function.
  const strength = degree * (degree + 1);
  const key = `${sine}/${order}/${strength}/${parameter}`;
  let mode = modeCache.get(key);
  if (mode === undefined) {
    mode = solveMode(fn, sine, order, strength, parameter);
    if (modeCache.size >= CACHE_SIZE) modeCache.clear();
    modeCache.set(key, mode);
  }
  return mode;
}

/** Build and solve the matrix of a parity class. */
function solveMode(
  fn: string,
  sine: boolean,
  order: number,
  strength: number,
  m: number
): LameMode {
  const quarterPeriod = ellipticKScalar(m);
  const nome = ellipticNomeScalar(m);
  const scale = (Math.PI / (2 * quarterPeriod)) ** 2;
  const parity = order % 2;
  const first = sine && parity === 0 ? 2 : parity;
  const rank = (order - first) / 2;
  // The coefficients decay at the rate of the nome beyond the turning point p² scale = |strength|.
  const decay = m === 0 ? 0 : 40 / -Math.log(Math.abs(nome));
  const size = Math.ceil(rank + 12 + decay + Math.sqrt(Math.abs(strength) / scale));
  if (!(size <= MAX_HARMONICS)) {
    throw new RangeError(`${fn}: the Fourier series needs ${size} terms (limit ${MAX_HARMONICS})`);
  }
  const mean = m === 0 ? 0 : strength * (1 - ellipticECompleteScalar(m) / quarterPeriod);
  // Coefficient of cos(2nθ) in ν(ν+1) m sn², halved for the product with cos(pθ) or sin(pθ).
  const potential = (n: number): number => {
    const power = nome ** n;
    return (-strength * 4 * scale * n * power * (n % 2 === 0 ? 1 : -1)) / (1 - power * power);
  };
  const harmonics = Array.from({ length: 2 * size + 2 }, (_, n) => (n === 0 ? 0 : potential(n)));
  const mirrorSign = sine ? -1 : 1;
  const matrix = Array.from({ length: size }, (_, i) =>
    Array.from({ length: size }, (__, k) => {
      const [p, r] = [first + 2 * i, first + 2 * k];
      if (p === 0 && r === 0) return mean;
      let entry = harmonics[Math.abs(p - r) / 2] + mirrorSign * harmonics[(p + r) / 2];
      if (p === 0 || r === 0) entry = Math.SQRT2 * harmonics[(p + r) / 2];
      if (i === k) entry += mean + p * p * scale;
      return entry;
    })
  );
  const { vectors } = eigh(matrix);
  const v = matrix.map((_, i) => vectors[i][rank]);
  // The Rayleigh quotient removes the rounding error of the size of the largest diagonal entry.
  let quotient = 0;
  let norm = 0;
  matrix.forEach((row, i) => {
    let product = 0;
    row.forEach((a, k) => (product += a * v[k]));
    quotient += v[i] * product;
    norm += v[i] * v[i];
  });
  const raw: LameMode = {
    eigenvalue: quotient / norm,
    sine,
    first,
    coefficients: v.map((c, i) => (first + 2 * i === 0 ? c / Math.SQRT2 : c)),
    quarterPeriod,
  };
  return { ...raw, coefficients: normalise(raw, m) };
}

/** Scale the coefficients to the normalisation of DLMF 29.3.18 and 29.3.19. */
function normalise(mode: LameMode, m: number): number[] {
  const { coefficients, quarterPeriod } = mode;
  // The integrand is even and periodic in z with period 2K, so the trapezoidal rule converges
  // geometrically; the integral over (0, K) is half the integral over a period.
  const points = 4 * coefficients.length + 8;
  let integral = 0;
  for (let i = 0; i < points; i++) {
    const z = (2 * quarterPeriod * i) / points;
    integral += jacobiDN(z, m) * evaluateMode(mode, z, 0) ** 2;
  }
  integral *= quarterPeriod / points;
  // At z = K (θ = 0) the value of Ec is Σ c, and -Es' is proportional to Σ p c.
  const atK = coefficients.reduce((sum, c, i) => sum + c * (mode.sine ? mode.first + 2 * i : 1), 0);
  const factor = Math.sign(atK) * Math.sqrt(Math.PI / 4 / integral);
  return coefficients.map((c) => c * factor);
}

/** The function (`derivative` 0) or its derivative in `z` (1). */
function evaluateMode(mode: LameMode, z: number, derivative: 0 | 1): number {
  const rate = Math.PI / (2 * mode.quarterPeriod);
  const theta = rate * (mode.quarterPeriod - z);
  let sum = 0;
  for (let i = mode.coefficients.length - 1; i >= 0; i--) {
    const p = mode.first + 2 * i;
    const c = mode.coefficients[i];
    if (derivative === 0) sum += c * (mode.sine ? Math.sin(p * theta) : Math.cos(p * theta));
    else sum += c * rate * p * (mode.sine ? -Math.cos(p * theta) : Math.sin(p * theta));
  }
  return sum;
}

function lameValue(
  fn: string,
  sine: boolean,
  derivative: 0 | 1,
  nu: number,
  j: number,
  z: number,
  m: number
): number {
  const mode = lameMode(fn, sine, nu, j, m);
  const x = realArgument(fn, 'z', z);
  return mode === null || !Number.isFinite(x) ? NaN : evaluateMode(mode, x, derivative);
}

/**
 * Eigenvalue `a_ν^j(m)` of the even Lamé function {@link LameC} (Wolfram `LameEigenvalueA`): the
 * value `h` for which `y'' + (h - ν(ν+1) m sn²(z | m)) y = 0` has the solution `Ec_ν^j`.
 *
 * @param nu - Degree `ν`, a real number
 * @param j - Order, an integer from 0 to 400
 * @param m - Parameter `m = k² < 1`
 * @returns The eigenvalue; `j²` at `m = 0`
 * @throws RangeError if `j` or `m` is out of range, or the Fourier series needs over 600 terms
 * @example
 * LameEigenvalueA(1, 0, 0.5) // 0.5, the eigenvalue m of the Lamé polynomial dn(z | m)
 */
export function LameEigenvalueA(nu: number, j: number, m: number): number {
  return lameMode('LameEigenvalueA', false, nu, j, m)?.eigenvalue ?? NaN;
}

/**
 * Eigenvalue `b_ν^j(m)` of the odd Lamé function {@link LameS} (Wolfram `LameEigenvalueB`).
 *
 * @param nu - Degree `ν`, a real number
 * @param j - Order, an integer from 1 to 400
 * @param m - Parameter `m = k² < 1`
 * @returns The eigenvalue; `j²` at `m = 0`
 * @throws RangeError if `j` or `m` is out of range, or the Fourier series needs over 600 terms
 * @example
 * LameEigenvalueB(1, 1, 0.5) // 1, the eigenvalue of the Lamé polynomial cn(z | m)
 */
export function LameEigenvalueB(nu: number, j: number, m: number): number {
  return lameMode('LameEigenvalueB', true, nu, j, m)?.eigenvalue ?? NaN;
}

/**
 * Lamé function `Ec_ν^j(z, m)` of order `j`, even about `z = K(m)` (Wolfram `LameC`, DLMF §29.3).
 * It has the period `2K` for an even `j` and changes its sign over `2K` for an odd `j`.
 *
 * Normalised as in DLMF 29.3.18: `∫_0^K dn(z | m) Ec² dz = π/4` and `Ec(K) > 0`.
 *
 * @param nu - Degree `ν`, a real number
 * @param j - Order, an integer from 0 to 400
 * @param z - Real argument
 * @param m - Parameter `m = k² < 1`
 * @returns The value of the function
 * @throws RangeError if `j` or `m` is out of range, or the Fourier series needs over 600 terms
 * @example
 * LameC(3, 2, Math.PI / 2, 0) // 1: at m = 0 the function is cos(2(π/2 - z))
 */
export function LameC(nu: number, j: number, z: number, m: number): number {
  return lameValue('LameC', false, 0, nu, j, z, m);
}

/**
 * Derivative of {@link LameC} with respect to `z` (Wolfram `LameCPrime`).
 *
 * @param nu - Degree `ν`, a real number
 * @param j - Order, an integer from 0 to 400
 * @param z - Real argument
 * @param m - Parameter `m = k² < 1`
 * @returns The derivative
 * @throws RangeError as for {@link LameC}
 */
export function LameCPrime(nu: number, j: number, z: number, m: number): number {
  return lameValue('LameCPrime', false, 1, nu, j, z, m);
}

/**
 * Lamé function `Es_ν^j(z, m)` of order `j`, odd about `z = K(m)` (Wolfram `LameS`, DLMF §29.3).
 *
 * Normalised as in DLMF 29.3.19: `∫_0^K dn(z | m) Es² dz = π/4` and `Es'(K) < 0`.
 *
 * @param nu - Degree `ν`, a real number
 * @param j - Order, an integer from 1 to 400
 * @param z - Real argument
 * @param m - Parameter `m = k² < 1`
 * @returns The value of the function
 * @throws RangeError if `j` or `m` is out of range, or the Fourier series needs over 600 terms
 * @example
 * LameS(3, 1, 0, 0) // 1: at m = 0 the function is sin(π/2 - z)
 */
export function LameS(nu: number, j: number, z: number, m: number): number {
  return lameValue('LameS', true, 0, nu, j, z, m);
}

/**
 * Derivative of {@link LameS} with respect to `z` (Wolfram `LameSPrime`).
 *
 * @param nu - Degree `ν`, a real number
 * @param j - Order, an integer from 1 to 400
 * @param z - Real argument
 * @param m - Parameter `m = k² < 1`
 * @returns The derivative
 * @throws RangeError as for {@link LameS}
 */
export function LameSPrime(nu: number, j: number, z: number, m: number): number {
  return lameValue('LameSPrime', true, 1, nu, j, z, m);
}
