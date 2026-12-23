/**
 * Differential tests of the special functions of issue #1629, all 90 rows. The expected values are
 * from mpmath, SciPy and sympy (see `special-1629-ref.py`).
 */
import type { ContourIntegrateResult } from '../../../src/index.js';
import { runFamily } from './reference-runner.js';

/** The coefficient vector of a `Poly1d`. */
function coefficients(p: unknown): unknown {
  return [...(p as { coeffs: ArrayLike<number> & Iterable<number> }).coeffs];
}

runFamily('elementary');
runFamily('zeta-polylog');
runFamily('polynomials', {
  chebyc: coefficients,
  chebys: coefficients,
  chebyt: coefficients,
  chebyu: coefficients,
  gegenbauer: coefficients,
  genlaguerre: coefficients,
});
runFamily('distributions');
runFamily('bessel');
runFamily('hypergeometric');
runFamily('elliptic');
runFamily('erf-fresnel');
runFamily('poles', {
  contourIntegrate: (result) => {
    const { method, value } = result as ContourIntegrateResult;
    return [method, value];
  },
});
