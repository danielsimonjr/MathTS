/**
 * A first guess for the zeros of the Bessel functions `J_nu` and `Y_nu`.
 *
 * @packageDocumentation
 */

/**
 * The `x` at which the phase `sqrt(x^2 - nu^2) - nu acos(nu / x)` of `J_nu` and `Y_nu` (the leading
 * term of Debye's expansion, DLMF 10.19.6) has the value `phase > 0`. With `phase = (k - 1/4) pi`
 * this is near the zero `k` of `J_nu`, with `(k - 3/4) pi` near that of `Y_nu`, for every
 * `nu >= 0`; McMahon's expansion is of use only for `k` far above `nu`. For `nu < 0` it is
 * McMahon's first term.
 */
export function besselZeroGuess(nu: number, phase: number): number {
  if (!(nu > 0)) return phase + (nu * Math.PI) / 2;
  // Near the turning point, sqrt(x^2 - nu^2) - nu acos(nu / x) = nu (tan b - b) = nu b^3 / 3.
  const small = Math.cbrt((3 * phase) / nu);
  let x =
    small < 1 ? nu / Math.cos(small * (1 - (2 * small * small) / 15)) : phase + (nu * Math.PI) / 2;
  for (let step = 0; step < 20; step++) {
    const root = Math.sqrt((x - nu) * (x + nu));
    // The derivative of the phase is sqrt(x^2 - nu^2) / x.
    const dx = ((root - nu * Math.acos(nu / x) - phase) * x) / root;
    x = Math.max(x - dx, nu + (x - nu) / 4);
    if (Math.abs(dx) <= 1e-6 * x) break;
  }
  return x;
}
