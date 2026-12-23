/**
 * The regularized incomplete gamma tails for every shape, with the accurate upper tail of a small
 * shape that `gammaincpScalar` (1 - P below x = a + 1) does not have.
 */
import { _lgamma, gammaincScalar, gammaincpScalar } from '@danielsimonjr/mathts-core/special';

/** `log Gamma(1 + a)` for `0 < a < 0.01`, from the series in `zeta(k)`; keeps full relative precision. */
function logGammaOnePlusSmall(a: number): number {
  const c = [
    -0.5772156649015329, 0.8224670334241132, -0.40068563438653143, 0.27058080842778454,
    -0.20738555102867398, 0.1695571769974082, -0.1440498967688461,
  ];
  let s = 0;
  for (let k = c.length - 1; k >= 0; k--) s = (s + c[k]) * a;
  return s;
}

/** `Q(a, x)` for `a < 1` and `x < 1.5` without the cancellation of `1 - P(a, x)` for a small `a`. */
function smallShapeUpper(a: number, x: number): number {
  const logGamma1 = a < 0.01 ? logGammaOnePlusSmall(a) : _lgamma(1 + a);
  const logLead = a * Math.log(x) - logGamma1;
  let sum = 0;
  let term = 1;
  for (let n = 1; n < 60; n++) {
    term *= -x / n;
    sum += term / (a + n);
    if (Math.abs(term) < 1e-18 * Math.abs(sum)) break;
  }
  return -Math.expm1(logLead) - Math.exp(logLead) * a * sum;
}

/** `Q(a, x)` (`upper`) or `P(a, x)` for `a > 0` and `x > 0`. */
export function gammaTail(a: number, x: number, upper: boolean): number {
  if (upper) return a < 1 && x < 1.5 ? smallShapeUpper(a, x) : gammaincpScalar(a, x);
  return gammaincScalar(a, x);
}
