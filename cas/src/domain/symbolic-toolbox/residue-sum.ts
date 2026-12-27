/**
 * Sum of the residues of a meromorphic function (Wolfram `ResidueSum`, #1631).
 *
 * @packageDocumentation
 */

import { Complex, isComplex } from '@danielsimonjr/mathts-core';
import { numdenRationalExpr } from '../../../../functions/src/typed/algebra/exact-rational.js';
import {
  derivative,
  exactDivide,
  polyGcdZ,
  type IntPoly,
} from '../../../../functions/src/typed/factorization/integer-poly.js';
import { roots } from '../../../../functions/src/typed/polynomial/roots.js';
import { parseRationalFunction } from '../integration/rational-integrate.js';
import { compileAtValue } from '../symbolic-core/helpers.js';
import { ratDiv, ratFromBigint, ratMul, ratSub, type Rat } from '../symbolic-core/rat.js';

/** Options of {@link ResidueSum}. */
export interface ResidueSumOptions {
  /** Variable of an expression string (default `'z'`). */
  variable?: string;
  /** Include only the poles for which this function returns true (default: every pole). */
  region?: (pole: Complex) => boolean;
  /**
   * All the poles of `f`. Required when `f` is a function or an expression that is not rational. A
   * pole that is missing from the list falsifies the result when it lies near a listed one.
   */
  poles?: readonly (Complex | number)[];
}

const POINTS = 96;

/**
 * Residues at `centres` by the trapezoidal rule on a circle around each. The rule converges
 * geometrically, with the ratio of the radius to the distance of the nearest other pole.
 */
function residuesOnCircles(
  f: (z: Complex) => Complex,
  centres: readonly Complex[],
  region: (pole: Complex) => boolean
): Complex {
  let re = 0;
  let im = 0;
  for (const c of centres) {
    if (!region(c)) continue;
    let gap = Infinity;
    for (const other of centres) {
      const d = Math.hypot(other.re - c.re, other.im - c.im);
      if (d > 0) gap = Math.min(gap, d);
    }
    const radius = gap === Infinity ? Math.max(1, Math.hypot(c.re, c.im)) / 2 : 0.4 * gap;
    for (let k = 0; k < POINTS; k++) {
      const angle = (2 * Math.PI * (k + 0.5)) / POINTS;
      const x = radius * Math.cos(angle);
      const y = radius * Math.sin(angle);
      const v = f(new Complex(c.re + x, c.im + y));
      re += (v.re * x - v.im * y) / POINTS;
      im += (v.re * y + v.im * x) / POINTS;
    }
  }
  return new Complex(re, im);
}

/** The coefficient of `z^(deg den - 1)` of the remainder of `num / den`, over the leading one of `den`. */
function rationalResidueSum(num: IntPoly, den: IntPoly): Rat {
  const d = den.length - 1;
  const rest: Rat[] = num.map(ratFromBigint);
  const lead = ratFromBigint(den[d]);
  for (let i = rest.length - 1; i >= d; i--) {
    const q = ratDiv(rest[i], lead);
    for (let j = 0; j <= d; j++) {
      rest[i - d + j] = ratSub(rest[i - d + j], ratMul(q, ratFromBigint(den[j])));
    }
  }
  return ratDiv(rest[d - 1] ?? ratFromBigint(0n), lead);
}

/** A quotient of bigints as a double. */
function ratToNumber(r: Rat): number {
  const a = r.num < 0n ? -r.num : r.num;
  // 80 extra bits, so that the quotient rounds correctly for every size of the two parts.
  const shift = Math.max(0, 80 + (r.den.toString(16).length - a.toString(16).length) * 4);
  const v = Number((a << BigInt(shift)) / r.den) * 2 ** -shift;
  return r.num < 0n ? -v : v;
}

function readComplex(v: unknown, label: string): Complex {
  if (typeof v === 'number') return new Complex(v, 0);
  if (isComplex(v)) return v;
  throw new TypeError(
    `ResidueSum: ${label} must be a number or Complex, got ${v === null ? 'null' : typeof v}`
  );
}

/** Horner evaluation of an integer polynomial at a complex point. */
function evaluateAt(p: readonly number[], z: Complex): Complex {
  let re = 0;
  let im = 0;
  for (let i = p.length - 1; i >= 0; i--) {
    const x = re * z.re - im * z.im + p[i];
    im = re * z.im + im * z.re;
    re = x;
  }
  return new Complex(re, im);
}

/** Sum over the poles of `num / den` inside a region. */
function rationalRegionSum(
  num: IntPoly,
  den: IntPoly,
  region: (pole: Complex) => boolean
): Complex {
  // The square-free part has the same roots, all simple, so they are accurate.
  const common = polyGcdZ(den, derivative(den));
  const simple = exactDivide(den, common) ?? den;
  const scaled = (p: IntPoly): number[] => {
    const size = p.reduce((m, c) => Math.max(m, c.toString(16).length), 0);
    const shift = BigInt(Math.max(0, size * 4 - 900));
    return p.map((c) => Number(c >> shift));
  };
  const poles = roots(scaled(simple).reverse());
  const n = num.map(Number);
  const d = den.map(Number);
  return residuesOnCircles((z) => evaluateAt(n, z).divide(evaluateAt(d, z)), poles, region);
}

/**
 * Sum of the residues of `f` at its poles in the finite plane, or in a region (Wolfram `ResidueSum`).
 *
 * - A rational expression without a region gives the sum from its exact remainder (no root finding).
 * - A rational expression with a region uses the roots of its square-free denominator.
 * - Every other `f` needs the list of its poles.
 *
 * @param f - An expression string in `options.variable`, or a function of a `Complex` argument
 * @param options - Variable, region and poles
 *
 * @example
 * ResidueSum('(3*z+1)/(z^2-1)') // 3
 * ResidueSum('1/(z^2+1)', { region: (p) => p.im > 0 }) // -0.5i
 * ResidueSum('exp(z)/z^3', { poles: [0] }) // 0.5
 */
export function ResidueSum(
  f: string | ((z: Complex) => Complex | number),
  options: ResidueSumOptions = {}
): Complex {
  if (typeof options !== 'object' || options === null) {
    throw new TypeError('ResidueSum: options must be an object');
  }
  const { variable = 'z', poles } = options;
  const region = options.region ?? ((): boolean => true);
  if (typeof region !== 'function') throw new TypeError('ResidueSum: region must be a function');
  if (typeof f !== 'string' && typeof f !== 'function') {
    throw new TypeError(`ResidueSum: f must be a string or a function, got ${typeof f}`);
  }
  if (poles !== undefined) {
    if (!Array.isArray(poles)) throw new TypeError('ResidueSum: poles must be an array');
    const evaluate = typeof f === 'string' ? compileAtValue(f, variable) : f;
    const centres = poles.map((p, i) => readComplex(p, `pole ${i}`));
    return residuesOnCircles((z) => readComplex(evaluate(z), 'the value of f'), centres, region);
  }
  if (typeof f === 'string') {
    const [n, d] = numdenRationalExpr(f);
    const num = parseRationalFunction(n, variable);
    const den = parseRationalFunction(d, variable);
    if (num !== null && den !== null) {
      // n = num.numer / num.denom and d = den.numer / den.denom, with constant denominators.
      const top = num.numer.map((c) => c * den.denom[0]);
      const bottom = den.numer.map((c) => c * num.denom[0]);
      if (bottom.length < 2 || top.length === 0) return new Complex(0, 0);
      return options.region === undefined
        ? new Complex(ratToNumber(rationalResidueSum(top, bottom)), 0)
        : rationalRegionSum(top, bottom, region);
    }
  }
  throw new RangeError(
    'ResidueSum: f is not a rational expression of the variable; pass its poles in options.poles'
  );
}
