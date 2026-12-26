import { prefixedDomainError } from '@danielsimonjr/mathts-core/factory-substrate';
import { ellipticKScalar } from '@danielsimonjr/mathts-core/special';
/**
 * Jacobi elliptic functions (all 12 ratios `sn`, `cn`, `dn`, `cd`, `cs`, `dc`, `ds`,
 * `nc`, `nd`, `ns`, `sc`, `sd`), Jacobi amplitude `jacobiAM` / `JacobiAmplitude`,
 * and Jacobi zeta `jacobiZeta`.
 *
 * Uses the parameter convention `m = k^2` (matching scipy's
 * `scipy.special.ellipj(u, m)`, MATLAB's `jacobi*`, and mpmath's `ellipfun(..., u, m)`),
 * not the modulus-angle convention some texts use.
 *
 * Computed via the descending Landen transformation / arithmetic-geometric
 * mean (AGM) method (Abramowitz & Stegun 16.4 / DLMF §22.20, the Bulirsch algorithm):
 * build the AGM sequences
 *
 *   a_0 = 1, b_0 = sqrt(1 - m), c_0 = sqrt(m)
 *   a_{i+1} = (a_i + b_i) / 2
 *   b_{i+1} = sqrt(a_i * b_i)
 *   c_{i+1} = (a_i - b_i) / 2
 *
 * until c_N is negligible, then descend the amplitude
 *
 *   phi_N = 2^N * a_N * u
 *   phi_{i-1} = (phi_i + asin((c_i / a_i) * sin(phi_i))) / 2   for i = N..1
 *
 * so that `am(u|m) = phi_0`, `sn(u,m) = sin(phi_0)`, `cn(u,m) = cos(phi_0)`,
 * `dn(u,m) = sqrt(1 - m * sn^2(u,m))`, and `Z(u|m) = sum_{i=1}^N c_i * sin(phi_i)`
 * (DLMF §22.16.33). A real `m` outside `[0, 1]` is reduced by the transformations of DLMF §22.17.
 *
 * @packageDocumentation
 */

/** AGM iterations; c_i halves quadratically each step, reaching double precision well within 16 steps. */
const MAX_AGM_ITERATIONS = 16;

/** Below this, c_i is treated as converged to zero. */
const AGM_TOLERANCE = 1e-16;

interface JacobiEllipticFull {
  am: number;
  sn: number;
  cn: number;
  dn: number;
  zeta: number;
}

/**
 * Compute `am`, `sn`, `cn`, `dn`, and `Z` for any real `m`. Outside `[0, 1]` the imaginary-modulus
 * and reciprocal-modulus transformations (DLMF §22.17) reduce to a parameter in `(0, 1)`. For
 * `m > 1` the complete integral `K(m)` is complex, so `zeta` is NaN; `am` is NaN outside `[0, 1]`,
 * where {@link jacobiAM} has its own transformation.
 */
function jacobiEllipticCore(u: number, m: number, fnName: string): JacobiEllipticFull {
  if (typeof u !== 'number' || typeof m !== 'number') {
    throw new TypeError(`${fnName}: expected numeric arguments (u, m)`);
  }
  if (!Number.isFinite(m) || (m >= 0 && m <= 1)) return jacobiEllipticUnit(u, m, fnName);
  if (m < 0) {
    const scale = Math.sqrt(1 - m);
    const mu = -m / (1 - m);
    const r = jacobiEllipticUnit(u * scale, mu, fnName);
    return {
      am: NaN,
      sn: r.sn / (r.dn * scale),
      cn: r.cn / r.dn,
      dn: 1 / r.dn,
      zeta: scale * (r.zeta - (mu * r.sn * r.cn) / r.dn),
    };
  }
  const k = Math.sqrt(m);
  const r = jacobiEllipticUnit(u * k, 1 / m, fnName);
  return { am: NaN, sn: r.sn / k, cn: r.dn, dn: r.cn, zeta: NaN };
}

/**
 * Compute `am`, `sn`, `cn`, `dn`, and `Z` simultaneously via the AGM/descending-Landen method
 * for `m in [0, 1]`.
 */
function jacobiEllipticUnit(u: number, m: number, fnName: string): JacobiEllipticFull {
  // When m is NaN, both m < 0 and m > 1 are false. Test NaN first.
  if (Number.isNaN(u) || Number.isNaN(m)) {
    return { am: NaN, sn: NaN, cn: NaN, dn: NaN, zeta: NaN };
  }
  if (m < 0 || m > 1) {
    throw prefixedDomainError(fnName, 'm (=k^2) must be finite');
  }
  if (m === 0) {
    return { am: u, sn: Math.sin(u), cn: Math.cos(u), dn: 1, zeta: 0 };
  }
  if (m === 1) {
    if (!Number.isFinite(u)) {
      const s = u > 0 ? 1 : -1;
      return { am: s * (Math.PI / 2), sn: s, cn: 0, dn: 0, zeta: s };
    }
    const sn = Math.tanh(u);
    const sech = 1 / Math.cosh(u);
    const am =
      Math.abs(u) > 20
        ? Math.sign(u) * (Math.PI / 2 - 2 * Math.exp(-Math.abs(u)))
        : Math.atan(Math.sinh(u));
    return { am, sn, cn: sech, dn: sech, zeta: sn };
  }
  if (!Number.isFinite(u)) {
    return { am: u, sn: NaN, cn: NaN, dn: NaN, zeta: NaN };
  }

  const a: number[] = [1];
  const b: number[] = [Math.sqrt(1 - m)];
  const c: number[] = [Math.sqrt(m)];

  let n = 0;
  while (n < MAX_AGM_ITERATIONS && Math.abs(c[n]) > AGM_TOLERANCE) {
    a.push((a[n] + b[n]) / 2);
    b.push(Math.sqrt(a[n] * b[n]));
    // (a - b) / 2 without the cancellation for a small m
    c.push((c[n] * c[n]) / (4 * a[n + 1]));
    n++;
  }

  let phi = Math.pow(2, n) * a[n] * u;
  let zeta = 0;
  for (let i = n; i >= 1; i--) {
    const sPhi = Math.sin(phi);
    zeta += c[i] * sPhi;
    phi = (phi + Math.asin((c[i] / a[i]) * sPhi)) / 2;
  }

  const sn = Math.sin(phi);
  const cn = Math.cos(phi);
  // cn^2 + (1 - m) sn^2 = 1 - m sn^2 without the cancellation near m = 1.
  const dn = Math.sqrt(cn * cn + (1 - m) * sn * sn);
  return { am: phi, sn, cn, dn, zeta };
}

/**
 * Jacobi elliptic function `sn(u, m)`, parameter convention `m = k^2`.
 *
 * @param u - Argument
 * @param m - Parameter `m = k^2`, any real number
 * @returns `sn(u, m)`
 *
 * @example
 * jacobiSN(0.5, 0.3) // ~0.4742156227
 */
export function jacobiSN(u: number, m: number): number {
  return jacobiEllipticCore(u, m, 'jacobiElliptic').sn;
}

/**
 * Jacobi elliptic function `cn(u, m)`, parameter convention `m = k^2`.
 *
 * @param u - Argument
 * @param m - Parameter `m = k^2`, any real number
 * @returns `cn(u, m)`
 *
 * @example
 * jacobiCN(0.5, 0.3) // ~0.8804087364
 */
export function jacobiCN(u: number, m: number): number {
  return jacobiEllipticCore(u, m, 'jacobiElliptic').cn;
}

/**
 * Jacobi elliptic function `dn(u, m)`, parameter convention `m = k^2`.
 *
 * @param u - Argument
 * @param m - Parameter `m = k^2`, any real number
 * @returns `dn(u, m)`
 *
 * @example
 * jacobiDN(0.5, 0.3) // ~0.9656789647
 */
export function jacobiDN(u: number, m: number): number {
  return jacobiEllipticCore(u, m, 'jacobiElliptic').dn;
}

/**
 * Jacobi amplitude function `am(u | m)` (MATLAB `jacobiAM`, Mathematica `JacobiAmplitude`, DLMF §22.16).
 *
 * Satisfies `F(am(u | m), m) = u` and `sn(u | m) = sin(am(u | m))`. Supports all real `u` and
 * all real parameters `m` (using imaginary-modulus transformation for `m < 0` and reciprocal-modulus
 * transformation for `m > 1`, DLMF §22.17).
 *
 * @param u - Real argument
 * @param m - Real parameter `m = k^2`
 * @returns `am(u | m)` in radians
 * @throws TypeError if `u` or `m` is not a number
 *
 * @example
 * jacobiAM(0.5, 0.3) // ~0.4939909644
 */
export function jacobiAM(u: number, m: number): number {
  if (typeof u !== 'number' || typeof m !== 'number') {
    throw new TypeError('jacobiAM: expected numeric arguments (u, m)');
  }
  if (Number.isNaN(u) || Number.isNaN(m)) return NaN;
  if (!Number.isFinite(m)) return NaN;
  if (m >= 0 && m <= 1) {
    return jacobiEllipticCore(u, m, 'jacobiAM').am;
  }
  if (m < 0) {
    // Imaginary-modulus transformation (DLMF §22.17): mu = -m / (1 - m) in (0, 1)
    const oneMinusM = 1 - m;
    const mu = -m / oneMinusM;
    const scale = Math.sqrt(oneMinusM);
    const kMu = ellipticKScalar(mu);
    return Math.PI / 2 - jacobiEllipticCore(kMu - u * scale, mu, 'jacobiAM').am;
  }
  // m > 1: reciprocal-modulus transformation (DLMF §22.17): mu = 1 / m in (0, 1)
  const k = Math.sqrt(m);
  const snVal = jacobiEllipticCore(u * k, 1 / m, 'jacobiAM').sn;
  return Math.asin(Math.max(-1, Math.min(1, snVal / k)));
}

/**
 * Alias for {@link jacobiAM} (Mathematica `JacobiAmplitude`).
 */
export const JacobiAmplitude = jacobiAM;

/**
 * Jacobi elliptic function `cd(u, m) = cn(u, m) / dn(u, m)` (MATLAB `jacobiCD`).
 *
 * @param u - Argument
 * @param m - Parameter `m = k^2`, any real number
 * @returns `cd(u, m)`
 */
export function jacobiCD(u: number, m: number): number {
  const { cn, dn } = jacobiEllipticCore(u, m, 'jacobiCD');
  return cn / dn;
}

/**
 * Jacobi elliptic function `cs(u, m) = cn(u, m) / sn(u, m)` (MATLAB `jacobiCS`).
 *
 * @param u - Argument
 * @param m - Parameter `m = k^2`, any real number
 * @returns `cs(u, m)` (returns `±Infinity` at poles where `sn(u, m) = 0`)
 */
export function jacobiCS(u: number, m: number): number {
  const { sn, cn } = jacobiEllipticCore(u, m, 'jacobiCS');
  return cn / sn;
}

/**
 * Jacobi elliptic function `dc(u, m) = dn(u, m) / cn(u, m)` (MATLAB `jacobiDC`).
 *
 * @param u - Argument
 * @param m - Parameter `m = k^2`, any real number
 * @returns `dc(u, m)` (returns `±Infinity` at poles where `cn(u, m) = 0`)
 */
export function jacobiDC(u: number, m: number): number {
  const { cn, dn } = jacobiEllipticCore(u, m, 'jacobiDC');
  return dn / cn;
}

/**
 * Jacobi elliptic function `ds(u, m) = dn(u, m) / sn(u, m)` (MATLAB `jacobiDS`).
 *
 * @param u - Argument
 * @param m - Parameter `m = k^2`, any real number
 * @returns `ds(u, m)` (returns `±Infinity` at poles where `sn(u, m) = 0`)
 */
export function jacobiDS(u: number, m: number): number {
  const { sn, dn } = jacobiEllipticCore(u, m, 'jacobiDS');
  return dn / sn;
}

/**
 * Jacobi elliptic function `nc(u, m) = 1 / cn(u, m)` (MATLAB `jacobiNC`).
 *
 * @param u - Argument
 * @param m - Parameter `m = k^2`, any real number
 * @returns `nc(u, m)` (returns `±Infinity` at poles where `cn(u, m) = 0`)
 */
export function jacobiNC(u: number, m: number): number {
  const { cn } = jacobiEllipticCore(u, m, 'jacobiNC');
  return 1 / cn;
}

/**
 * Jacobi elliptic function `nd(u, m) = 1 / dn(u, m)` (MATLAB `jacobiND`).
 *
 * @param u - Argument
 * @param m - Parameter `m = k^2`, any real number
 * @returns `nd(u, m)`
 */
export function jacobiND(u: number, m: number): number {
  const { dn } = jacobiEllipticCore(u, m, 'jacobiND');
  return 1 / dn;
}

/**
 * Jacobi elliptic function `ns(u, m) = 1 / sn(u, m)` (MATLAB `jacobiNS`).
 *
 * @param u - Argument
 * @param m - Parameter `m = k^2`, any real number
 * @returns `ns(u, m)` (returns `±Infinity` at poles where `sn(u, m) = 0`)
 */
export function jacobiNS(u: number, m: number): number {
  const { sn } = jacobiEllipticCore(u, m, 'jacobiNS');
  return 1 / sn;
}

/**
 * Jacobi elliptic function `sc(u, m) = sn(u, m) / cn(u, m)` (MATLAB `jacobiSC`).
 *
 * @param u - Argument
 * @param m - Parameter `m = k^2`, any real number
 * @returns `sc(u, m)` (returns `±Infinity` at poles where `cn(u, m) = 0`)
 */
export function jacobiSC(u: number, m: number): number {
  const { sn, cn } = jacobiEllipticCore(u, m, 'jacobiSC');
  return sn / cn;
}

/**
 * Jacobi elliptic function `sd(u, m) = sn(u, m) / dn(u, m)` (MATLAB `jacobiSD`).
 *
 * @param u - Argument
 * @param m - Parameter `m = k^2`, any real number
 * @returns `sd(u, m)`
 */
export function jacobiSD(u: number, m: number): number {
  const { sn, dn } = jacobiEllipticCore(u, m, 'jacobiSD');
  return sn / dn;
}

/**
 * Jacobi zeta function `Z(u | m) = E(am(u | m) | m) - (E(m) / K(m)) * u` (MATLAB `jacobiZeta`, DLMF §22.16.32).
 *
 * Computed via the cancellation-free AGM Landen series `Z(u | m) = sum_{i=1}^N c_i * sin(phi_i)`
 * (DLMF §22.16.33), which preserves full double precision even for large `|u|`.
 *
 * @param u - Argument
 * @param m - Parameter `m = k^2`, at most 1
 * @returns `Z(u | m)`
 *
 * @example
 * jacobiZeta(0.5, 0.3) // 0.0666080512158658
 */
export function jacobiZeta(u: number, m: number): number {
  if (m > 1) throw prefixedDomainError('jacobiZeta', 'm (=k^2) must be at most 1');
  return jacobiEllipticCore(u, m, 'jacobiZeta').zeta;
}
