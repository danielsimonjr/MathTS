/**
 * Symbolic Fourier, cosine and sine transforms (#1622).
 *
 * @packageDocumentation
 */

import { NoClosedFormError } from '../symbolic-core/no-closed-form.js';
import { symPreferences } from '../symbolic-core/sym-preferences.js';
import {
  type Kx,
  SX_HALF as HALF,
  SX_I as I,
  SX_ONE as ONE,
  SX_PI as PI,
  SX_TWO as TWO,
  isZeroNode,
  kxAdd as add,
  kxFn as fn,
  kxMul as mul,
  kxNeg as neg,
  kxNum as num,
  kxPow as pow,
  kxSqrt as sqrt,
  kxSub as sub,
  kxSym as sym,
} from '../symbolic-kernel/nodes.js';
import { kxSubstitute } from '../symbolic-kernel/ops.js';
import { isZeroKx } from '../symbolic-kernel/ratio.js';
import { fourierCore, halfLineTable } from './fourier-engine.js';
import { decayingIntegral } from './laplace-engine.js';
import { tidyImage } from './pieces.js';
import {
  numberNode,
  requireDistinct,
  requireOptions,
  requireTransformVariable,
  transformText,
} from './transform-input.js';

/** Options of the Fourier transform family. */
export interface FourierTransformOptions {
  /**
   * Wolfram's `FourierParameters` `[a, b]`: the transform is
   * `sqrt(abs(b)/(2*pi)^(1 - a)) * integral of f(t)*exp(i*b*w*t) dt`, and the inverse has
   * `1 + a` and `-b`. Default `[0, 1]`; `[1, -1]` is the convention of MATLAB, SciPy and SymPy's
   * angular form.
   */
  readonly fourierParameters?: readonly [number, number];
}

interface Convention {
  /** The factor in front of the integral. */
  readonly scale: Kx;
  readonly b: Kx;
}

function readConvention(
  options: FourierTransformOptions | undefined,
  inverse: boolean,
  caller: string
): Convention {
  requireOptions(options, ['fourierParameters'], caller);
  const given: unknown = options?.fourierParameters ?? [0, 1];
  if (!Array.isArray(given) || given.length !== 2) {
    throw new TypeError(`${caller}: fourierParameters must be a pair [a, b]`);
  }
  const a = numberNode(given[0], caller, 'fourierParameters[0]');
  const b = numberNode(given[1], caller, 'fourierParameters[1]');
  if (isZeroNode(b)) throw new RangeError(`${caller}: fourierParameters[1] must not be 0`);
  const e = inverse ? add(ONE, a) : sub(ONE, a);
  const size = Number(given[1]) < 0 ? neg(b) : b;
  return { scale: mul(sqrt(size), pow(mul(TWO, PI), neg(mul(HALF, e)))), b };
}

function checkNames(from: unknown, to: unknown, caller: string): [string, string] {
  const a = requireTransformVariable(from, caller, 'the first variable');
  const b = requireTransformVariable(to, caller, 'the transform variable');
  requireDistinct([a, b], caller);
  return [a, b];
}

function lineTransform(
  caller: string,
  expr: string,
  from: string,
  to: string,
  convention: Convention,
  inverse: boolean
): string {
  const [t, w] = checkNames(from, to, caller);
  const { scale, b } = convention;
  return transformText(caller, expr, { variables: [t, w] }, (x) => {
    const at = mul(inverse ? neg(b) : b, sym(w));
    return tidyImage(mulTerms(scale, fourierCore(x, t, at)), w);
  });
}

/** Multiply each term, so that the impulses stay separate terms. */
function mulTerms(c: Kx, x: Kx): Kx {
  return x.kind === 'add' ? add(...x.args.map((a) => mul(c, a))) : mul(c, x);
}

/**
 * The Fourier transform of an expression in `t`, as an expression in `w`.
 *
 * The rules cover polynomials, exponentials, sines, Gaussians, steps and pulses, impulses,
 * rational functions with known poles, `sech`, `tanh`, `erf` and Bessel functions of integer
 * order, with their sums, shifts and products with `exp(i*b*t)`. A symbol that is not a transform
 * variable is a positive constant unless `assume` says more. The result is a distribution where
 * the integral does not converge: it holds `dirac`.
 *
 * @param expr - the expression in `t`
 * @param t - the time variable
 * @param w - the frequency variable
 * @param options - `fourierParameters` `[a, b]`, default `[0, 1]`
 * @returns the text of the transform
 * @throws {NoClosedFormError} when no rule applies or the integral diverges
 */
export function FourierTransform(
  expr: string,
  t: string,
  w: string,
  options?: FourierTransformOptions
): string {
  return lineTransform(
    'FourierTransform',
    expr,
    t,
    w,
    readConvention(options, false, 'FourierTransform'),
    false
  );
}

/**
 * The inverse Fourier transform of an expression in `w`, as an expression in `t`. The conventions
 * and rules are those of {@link FourierTransform}.
 *
 * @param expr - the expression in `w`
 * @param w - the frequency variable
 * @param t - the time variable
 * @param options - `fourierParameters` `[a, b]`, default `[0, 1]`
 * @returns the text of the inverse transform
 * @throws {NoClosedFormError} when no rule applies or the integral diverges
 */
export function InverseFourierTransform(
  expr: string,
  w: string,
  t: string,
  options?: FourierTransformOptions
): string {
  return lineTransform(
    'InverseFourierTransform',
    expr,
    w,
    t,
    readConvention(options, true, 'InverseFourierTransform'),
    true
  );
}

/**
 * The convention of MATLAB: `c * integral of f(t)*exp(i*s*w*t) dt`, with the `FourierParameters`
 * `[c, s]` of `sympref`, by default `[1, -1]`.
 */
function toolboxConvention(inverse: boolean): Convention {
  const [c, s] = symPreferences.FourierParameters.map((v) =>
    numberNode(v, 'sympref', 'FourierParameters')
  );
  if (!inverse) return { scale: c, b: s };
  const size = symPreferences.FourierParameters[1] < 0 ? neg(s) : s;
  return { scale: mul(size, pow(mul(TWO, PI, c), num(-1))), b: s };
}

/**
 * The symbolic `fourier` of MATLAB: `integral of f(t)*exp(-i*w*t) dt`. (`fourier` is the numeric
 * transform of a function on a grid.) `sympref('FourierParameters', [c, s])` changes the convention.
 *
 * @param expr - the expression in `t`
 * @param t - the time variable, default `'t'`
 * @param w - the frequency variable, default `'w'`
 * @returns the text of the transform
 * @throws {NoClosedFormError} when no rule applies or the integral diverges
 */
export function symbolicFourier(expr: string, t = 't', w = 'w'): string {
  return lineTransform('symbolicFourier', expr, t, w, toolboxConvention(false), false);
}

/**
 * The `ifourier` of MATLAB: `1/(2*pi) * integral of F(w)*exp(i*w*t) dw`.
 *
 * @param expr - the expression in `w`
 * @param w - the frequency variable, default `'w'`
 * @param t - the time variable, default `'t'`
 * @returns the text of the inverse transform
 * @throws {NoClosedFormError} when no rule applies or the integral diverges
 */
export function ifourier(expr: string, w = 'w', t = 't'): string {
  return lineTransform('ifourier', expr, w, t, toolboxConvention(true), true);
}

/** `integral from 0 to infinity of f(t) * trig(w*t) dt`. */
export function halfLineTrig(x: Kx, t: string, w: Kx, kind: 'cos' | 'sin'): Kx {
  const listed = halfLineTable(x, t, w, kind);
  if (listed !== null) return listed;
  const T = sym(t);
  const mirrored = kxSubstitute(x, t, neg(T));
  const even = kind === 'cos';
  // An even (odd) f needs no split at 0, so the rules for rational functions apply.
  const plain = isZeroKx(even ? sub(mirrored, x) : add(mirrored, x));
  const step = (u: Kx): Kx => fn('heaviside', u);
  const extension = plain
    ? x
    : add(mul(step(T), x), mul(step(neg(T)), even ? mirrored : neg(mirrored)));
  try {
    return mul(even ? HALF : mul(num(-1, 2), I), fourierCore(extension, t, w));
  } catch (error) {
    if (!(error instanceof NoClosedFormError || error instanceof RangeError)) throw error;
    // A decaying function: the Laplace image at 0 has real rules for more factors.
    return decayingIntegral(mul(x, fn(kind, mul(w, T))), t);
  }
}

function trigTransform(
  caller: string,
  expr: string,
  from: string,
  to: string,
  options: FourierTransformOptions | undefined,
  kind: 'cos' | 'sin',
  inverse: boolean
): string {
  const [t, w] = checkNames(from, to, caller);
  const { scale, b } = readConvention(options, inverse, caller);
  return transformText(caller, expr, { variables: [t, w] }, (x) =>
    tidyImage(mulTerms(mul(TWO, scale), halfLineTrig(x, t, mul(b, sym(w)), kind)), w)
  );
}

/**
 * The Fourier cosine transform `sqrt(2/pi) * integral from 0 to infinity of f(t)*cos(w*t) dt`.
 *
 * @param expr - the expression in `t`
 * @param t - the time variable
 * @param w - the frequency variable
 * @param options - `fourierParameters` `[a, b]`, default `[0, 1]`
 * @returns the text of the transform
 * @throws {NoClosedFormError} when no rule applies or the integral diverges
 */
export function FourierCosTransform(
  expr: string,
  t: string,
  w: string,
  options?: FourierTransformOptions
): string {
  return trigTransform('FourierCosTransform', expr, t, w, options, 'cos', false);
}

/**
 * The Fourier sine transform `sqrt(2/pi) * integral from 0 to infinity of f(t)*sin(w*t) dt`.
 *
 * @param expr - the expression in `t`
 * @param t - the time variable
 * @param w - the frequency variable
 * @param options - `fourierParameters` `[a, b]`, default `[0, 1]`
 * @returns the text of the transform
 * @throws {NoClosedFormError} when no rule applies or the integral diverges
 */
export function FourierSinTransform(
  expr: string,
  t: string,
  w: string,
  options?: FourierTransformOptions
): string {
  return trigTransform('FourierSinTransform', expr, t, w, options, 'sin', false);
}

/**
 * The inverse of {@link FourierCosTransform}, for `t > 0`. With the default parameters the
 * transform is its own inverse.
 *
 * @param expr - the expression in `w`
 * @param w - the frequency variable
 * @param t - the time variable
 * @param options - `fourierParameters` `[a, b]`, default `[0, 1]`
 * @returns the text of the inverse transform
 * @throws {NoClosedFormError} when no rule applies or the integral diverges
 */
export function InverseFourierCosTransform(
  expr: string,
  w: string,
  t: string,
  options?: FourierTransformOptions
): string {
  return trigTransform('InverseFourierCosTransform', expr, w, t, options, 'cos', true);
}

/**
 * The inverse of {@link FourierSinTransform}, for `t > 0`. With the default parameters the
 * transform is its own inverse.
 *
 * @param expr - the expression in `w`
 * @param w - the frequency variable
 * @param t - the time variable
 * @param options - `fourierParameters` `[a, b]`, default `[0, 1]`
 * @returns the text of the inverse transform
 * @throws {NoClosedFormError} when no rule applies or the integral diverges
 */
export function InverseFourierSinTransform(
  expr: string,
  w: string,
  t: string,
  options?: FourierTransformOptions
): string {
  return trigTransform('InverseFourierSinTransform', expr, w, t, options, 'sin', true);
}
