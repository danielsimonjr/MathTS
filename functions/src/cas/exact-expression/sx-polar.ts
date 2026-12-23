/**
 * Complex constants in exact form: real and imaginary parts, size and angle.
 *
 * @packageDocumentation
 */

import {
  SX_ONE,
  SX_PI,
  SX_ZERO,
  type Sx,
  sxAdd,
  sxCall,
  sxDiv,
  sxExpand,
  sxFreeSymbols,
  sxHas,
  sxMul,
  sxNeg,
  sxNum,
  sxPow,
  sxSqrt,
  sxSym,
} from './sx.js';
import { evaluateSx, sxIsZero } from './sx-text.js';
import { sxCoefficients, sxNumerDenom, sxSimplify } from './sx-rational.js';

/** The real and imaginary parts of a rational expression in `i`. */
export function splitParts(e: Sx): [Sx, Sx] {
  if (!sxHas(e, 'i')) return [sxSimplify(e), SX_ZERO];
  const { num, den } = sxNumerDenom(sxExpand(e));
  const d = sxCoefficients(sxExpand(den), 'i') ?? [den];
  const conjugate = sxAdd(d[0], sxNeg(sxMul(d[1] ?? SX_ZERO, sxSym('i'))));
  const c = sxCoefficients(sxExpand(sxMul(num, conjugate)), 'i') ?? [num];
  const size = sxExpand(sxMul(den, conjugate));
  return [sxSimplify(sxDiv(c[0], size)), sxSimplify(sxDiv(c[1] ?? SX_ZERO, size))];
}

/** A complex number as size and angle. `angle` 0 marks a real number, whose size has its sign. */
export interface PolarSx {
  readonly size: Sx;
  readonly angle: Sx;
}

/** Size and angle of a constant; a real constant keeps its sign and has angle 0. */
export function polarSx(e: Sx): PolarSx {
  const [re, im] = splitParts(e);
  if (sxIsZero(im)) return { size: re, angle: SX_ZERO };
  const size = sxSqrt(sxSimplify(sxExpand(sxAdd(sxPow(re, sxNum(2)), sxPow(im, sxNum(2))))));
  const sign = (v: Sx): number => (sxFreeSymbols(v).size > 0 ? 1 : Math.sign(evaluateSx(v).re));
  const quarter = sxMul(sxNum(1, 2), SX_PI);
  if (sxIsZero(re)) return { size, angle: sign(im) >= 0 ? quarter : sxNeg(quarter) };
  const slope = sxCall('atan', sxSimplify(sxDiv(im, re)));
  if (sign(re) >= 0) return { size, angle: slope };
  return { size, angle: sign(im) >= 0 ? sxAdd(slope, SX_PI) : sxAdd(slope, sxNeg(SX_PI)) };
}

/** `[size^n*cos(angle*n), size^n*sin(angle*n)]`. */
export function polarPower({ size, angle }: PolarSx, n: Sx): [Sx, Sx] {
  const power = sxPow(size, n);
  if (sxIsZero(angle)) return [power, SX_ZERO];
  const turn = sxMul(angle, n);
  return [sxMul(power, sxCall('cos', turn)), sxMul(power, sxCall('sin', turn))];
}

export const POLAR_ONE: PolarSx = { size: SX_ONE, angle: SX_ZERO };
