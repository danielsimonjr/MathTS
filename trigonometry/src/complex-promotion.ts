import { Complex } from '@danielsimonjr/mathts-core';
import { configView } from '@danielsimonjr/mathts-core/factory-substrate';
/** Inverse sine/cosine/tangent-h: NaN and |x| <= 1 stay real. */
export function staysRealUnitInterval(x: number): boolean {
  return Number.isNaN(x) || (x >= -1 && x <= 1) || configView.predictable;
}

/** Inverse hyperbolic cosine: NaN and x >= 1 stay real. */
export function staysRealAcosh(x: number): boolean {
  return Number.isNaN(x) || x >= 1 || configView.predictable;
}

/** acsc/asec: NaN and |x| >= 1 stay real. */
export function staysRealAbsAtLeastOne(x: number): boolean {
  return Number.isNaN(x) || x <= -1 || x >= 1 || configView.predictable;
}

/** acsc(x) = asin(1/x). Real for |x| >= 1; those inputs never read config. */
export function acscReal(x: number): number | Complex {
  if (staysRealAbsAtLeastOne(x)) {
    return Math.asin(1 / x);
  }
  const r = 1 / x;
  // 1/x > 1 takes the side below the cut, as a real argument of `asin` does.
  return new Complex(r, r > 1 && r !== Infinity ? -0 : 0).asin();
}

/** asec(x) = acos(1/x). Real for |x| >= 1; those inputs never read config. */
export function asecReal(x: number): number | Complex {
  if (staysRealAbsAtLeastOne(x)) {
    return Math.acos(1 / x);
  }
  const r = 1 / x;
  return new Complex(r, r > 1 && r !== Infinity ? -0 : 0).acos();
}
