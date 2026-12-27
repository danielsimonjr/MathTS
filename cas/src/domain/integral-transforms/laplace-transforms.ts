/**
 * Symbolic one-sided and two-sided Laplace transforms and their inverses (#1622).
 *
 * @packageDocumentation
 */

import { NoClosedFormError } from '../symbolic-core/no-closed-form.js';
import {
  type Kx,
  SX_PI as PI,
  isZeroNode,
  kxAdd as add,
  kxDiv as div,
  kxExp as exp,
  kxFn as fn,
  kxMul as mul,
  kxNeg as neg,
  kxNum as num,
  kxPowi as powi,
  kxSqrt as sqrt,
  kxSub as sub,
  kxSym as sym,
} from '../symbolic-kernel/nodes.js';
import { kxSubstitute, kxPolynomial } from '../symbolic-kernel/ops.js';
import {
  type PartialFractionForm,
  decideSign,
  partialFractionsOf,
} from '../symbolic-kernel/partial-fractions.js';
import { toText } from '../symbolic-kernel/text.js';
import {
  imageTerms,
  inverseLaplaceCore,
  splitConstant,
  splitDelay,
  timeFunction,
} from './inverse-laplace-engine.js';
import { bilateralCore, laplaceCore } from './laplace-engine.js';
import {
  numberNode,
  requireDistinct,
  requireOptions,
  requireTransformVariable,
  transformText,
} from './transform-input.js';

/** Run a transform between two variables. */
function between(
  caller: string,
  expr: string,
  from: string,
  to: string,
  body: (x: Kx, a: string, b: string) => Kx
): string {
  const a = requireTransformVariable(from, caller, 'the first variable');
  const b = requireTransformVariable(to, caller, 'the transform variable');
  requireDistinct([a, b], caller);
  return transformText(caller, expr, { variables: [a, b] }, (x) => body(x, a, b));
}

/**
 * The Laplace transform `integral from 0 to infinity of f(t)*exp(-s*t) dt`.
 *
 * The rules cover polynomials, real powers, exponentials, sines and hyperbolic functions, logs,
 * steps, pulses and impulses, `erf`, Gaussians and Bessel functions, with their products by `t^n`
 * and `exp(a*t)`, shifts, and quotients by `t`. An impulse at 0 counts in full. A symbol that is
 * no transform variable is a positive constant unless `assume` says more. A derivative
 * `diff(y(t), t, 2)` of an unknown function gives `s^2*laplace(y(t), t, s) - s*y(0) - Dy(0)`.
 *
 * @param expr - the expression in `t`
 * @param t - the time variable
 * @param s - the image variable
 * @returns the text of the transform
 * @throws {NoClosedFormError} when no rule applies or the integral diverges
 */
export function LaplaceTransform(expr: string, t: string, s: string): string {
  return between('LaplaceTransform', expr, t, s, (x, a, b) => laplaceCore(x, a, sym(b)));
}

/**
 * The inverse Laplace transform of an expression in `s`, for `t > 0`.
 *
 * Rational images go through exact partial fractions with real and complex poles of any order.
 * A factor `exp(-a*s)` with `a > 0` delays the result by a `heaviside` step, and a polynomial
 * part gives `dirac` impulses. A table covers roots, logarithms and `exp(-a*sqrt(s))`.
 *
 * @param expr - the expression in `s`
 * @param s - the image variable
 * @param t - the time variable
 * @returns the text of the inverse transform
 * @throws {NoClosedFormError} when no rule applies
 */
export function InverseLaplaceTransform(expr: string, s: string, t: string): string {
  return between('InverseLaplaceTransform', expr, s, t, (x, a, b) =>
    inverseLaplaceCore(x, a, sym(b))
  );
}

/**
 * The `ilaplace` of MATLAB: {@link InverseLaplaceTransform} with the default variables.
 *
 * @param expr - the expression in `s`
 * @param s - the image variable, default `'s'`
 * @param t - the time variable, default `'t'`
 * @returns the text of the inverse transform
 * @throws {NoClosedFormError} when no rule applies
 */
export function ilaplace(expr: string, s = 's', t = 't'): string {
  return between('ilaplace', expr, s, t, (x, a, b) => inverseLaplaceCore(x, a, sym(b)));
}

/**
 * The two-sided Laplace transform `integral over the line of f(t)*exp(-s*t) dt`.
 *
 * Each term must decay on both sides, for example by a step, `abs` or a Gaussian factor. The
 * result holds on the strip where all terms converge.
 *
 * @param expr - the expression in `t`
 * @param t - the time variable
 * @param s - the image variable
 * @returns the text of the transform
 * @throws {NoClosedFormError} when no rule applies or no strip of convergence exists
 */
export function BilateralLaplaceTransform(expr: string, t: string, s: string): string {
  return between('BilateralLaplaceTransform', expr, t, s, bilateralCore);
}

/** Options of {@link InverseBilateralLaplaceTransform}. */
export interface InverseBilateralLaplaceOptions {
  /**
   * The strip `min < Re(s) < max` of convergence. An infinite end is allowed. A pole on the left
   * gives a function for `t > 0`, a pole on the right one for `t < 0`. Default: the strip next to
   * the imaginary axis, with the poles on the axis on its left.
   */
  readonly region?: readonly [number, number];
}

interface Strip {
  /** A point strictly inside the strip, or null for "just right of the imaginary axis". */
  readonly at: Kx | null;
}

function readStrip(options: InverseBilateralLaplaceOptions | undefined, caller: string): Strip {
  requireOptions(options, ['region'], caller);
  const given: unknown = options?.region;
  if (given === undefined) return { at: null };
  if (!Array.isArray(given) || given.length !== 2) {
    throw new TypeError(`${caller}: region must be a pair [min, max]`);
  }
  const [min, max]: unknown[] = given;
  if (typeof min !== 'number' || typeof max !== 'number') {
    throw new TypeError(`${caller}: region must hold numbers`);
  }
  if (!(min < max)) throw new RangeError(`${caller}: region needs min < max`);
  if (min === -Infinity && max === Infinity) return { at: numberNode(0, caller, 'region') };
  const inside = min === -Infinity ? max - 1 : max === Infinity ? min + 1 : min + (max - min) / 2;
  return { at: numberNode(inside, caller, 'region') };
}

/** The inverse of one term without a delay. */
function twoSidedTerm(x: Kx, s: string, t: Kx, strip: Strip): Kx {
  const { c, rest } = splitConstant(x, s);
  const gauss =
    rest.length === 1 && rest[0].kind === 'fn' && rest[0].name === 'exp' ? rest[0] : null;
  if (gauss !== null) {
    // exp(c2 s^2 + c0) is the image of a Gaussian.
    const p = kxPolynomial(gauss.args[0], s);
    if (p !== null && p.length === 3 && decideSign(p[2]) === 1) {
      const a = powi(mul(num(4), p[2]), -1);
      return mul(c, sqrt(div(a, PI)), exp(p[0]), exp(neg(mul(a, powi(add(t, p[1]), 2)))));
    }
  }
  const form = partialFractionsOf(mul(...rest), s);
  if (form === null) throw new NoClosedFormError(`no rule for ${toText(x)}`);
  const right: PartialFractionForm['parts'][number][] = [];
  const left: PartialFractionForm['parts'][number][] = [];
  for (const part of form.parts) {
    const gap = strip.at === null ? part.pole.re : sub(part.pole.re, strip.at);
    const sign = isZeroNode(gap) ? 0 : decideSign(gap);
    if (sign === null || (sign === 0 && strip.at !== null)) {
      throw new NoClosedFormError(`the side of the pole ${toText(part.pole.re)} is unknown`);
    }
    (sign > 0 ? left : right).push(part);
  }
  const out: Kx[] = [];
  if (right.length > 0) {
    out.push(mul(timeFunction({ polynomial: [], parts: right }, t), fn('heaviside', t)));
  }
  if (left.length > 0) {
    out.push(neg(mul(timeFunction({ polynomial: [], parts: left }, t), fn('heaviside', neg(t)))));
  }
  form.polynomial.forEach((a, k) => {
    out.push(mul(a, k === 0 ? fn('dirac', t) : fn('dirac', num(k), t)));
  });
  return mul(c, add(...out));
}

/**
 * The inverse of the two-sided Laplace transform on a strip of convergence.
 *
 * @param expr - the expression in `s`
 * @param s - the image variable
 * @param t - the time variable
 * @param options - `region`, the strip `[min, max]` of `Re(s)`
 * @returns the text of the inverse transform
 * @throws {NoClosedFormError} when no rule applies or the side of a pole is unknown
 */
export function InverseBilateralLaplaceTransform(
  expr: string,
  s: string,
  t: string,
  options?: InverseBilateralLaplaceOptions
): string {
  const strip = readStrip(options, 'InverseBilateralLaplaceTransform');
  return between('InverseBilateralLaplaceTransform', expr, s, t, (x, a, b) => {
    const T = sym(b);
    return add(
      ...imageTerms(x, a).map((term) => {
        const { delay, rest } = splitDelay(term, a);
        const f = twoSidedTerm(rest, a, T, strip);
        return kxSubstitute(f, b, sub(T, delay));
      })
    );
  });
}
