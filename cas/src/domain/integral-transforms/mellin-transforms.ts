/**
 * Symbolic Mellin transform, its inverse, and the Mellin convolution (#1622).
 *
 * @packageDocumentation
 */

import {
  type Kx,
  SX_ZERO as ZERO,
  kxAdd as add,
  kxMul as mul,
  kxSym as sym,
  withSymbols,
} from '../symbolic-kernel/nodes.js';
import { kxSimplify } from '../symbolic-kernel/ratio.js';
import { parseKx, toText } from '../symbolic-kernel/text.js';
import { type MellinImage, commonStrip, inverseMellinCore, mellinCore } from './mellin-engine.js';
import { tidyImage } from './pieces.js';
import {
  guardTransform,
  numberNode,
  requireDistinct,
  requireOptions,
  requireTransformVariable,
  transformText,
} from './transform-input.js';

/**
 * The Mellin transform `integral from 0 to infinity of f(x)*x^(s - 1) dx`.
 *
 * The rules cover powers on a window, exponentials `exp(-a*x^m)`, sines, `(a + b*x^m)^q`,
 * `log(1 + x)`, `atan`, `erfc`, `expIntegralE1`, Bessel J and K, `1/(exp(x) - 1)` and impulses,
 * times powers and logarithms of `x`. Every term must converge on a common strip of `s`.
 *
 * @param expr - the expression in `x`
 * @param x - the variable of the expression
 * @param s - the variable of the transform
 * @returns the text of the transform
 * @throws {NoClosedFormError} when no rule applies or the integral converges for no `s`
 */
export function MellinTransform(expr: string, x: string, s: string): string {
  const caller = 'MellinTransform';
  const a = requireTransformVariable(x, caller, 'the first variable');
  const b = requireTransformVariable(s, caller, 'the transform variable');
  requireDistinct([a, b], caller);
  return transformText(caller, expr, { variables: [b], positive: [a] }, (f) => {
    const images = mellinCore(f, a, b);
    commonStrip(images);
    return kxSimplify(add(...images.map((m) => m.image)));
  });
}

/** Options of {@link InverseMellinTransform}. */
export interface InverseMellinOptions {
  /**
   * The strip `min < Re(s) < max` of convergence, with infinite ends allowed. It decides the side
   * of the poles of a rational image. Default: right of every pole, so that the result lives on
   * `0 < x < 1`.
   */
  readonly region?: readonly [number, number];
}

/**
 * The inverse Mellin transform, for `x > 0`.
 *
 * The rules cover rational images times `a^s`, and products of gamma functions, sines and `zeta`
 * that are the image of an exponential, a power of a binomial, a Bessel function or an error
 * function, times a polynomial in `s`.
 *
 * @param expr - the expression in `s`
 * @param s - the variable of the image
 * @param x - the variable of the result
 * @param options - `region`, the strip `[min, max]` of `Re(s)`
 * @returns the text of the inverse transform
 * @throws {NoClosedFormError} when no rule applies
 */
export function InverseMellinTransform(
  expr: string,
  s: string,
  x: string,
  options?: InverseMellinOptions
): string {
  const caller = 'InverseMellinTransform';
  const a = requireTransformVariable(s, caller, 'the first variable');
  const b = requireTransformVariable(x, caller, 'the transform variable');
  requireDistinct([a, b], caller);
  requireOptions(options, ['region'], caller);
  const strip = readRegion(options?.region, caller);
  return transformText(caller, expr, { variables: [a], positive: [b] }, (f) =>
    tidyImage(inverseMellinCore(f, a, sym(b), strip), b)
  );
}

function readRegion(given: unknown, caller: string): { lo: Kx | null; hi: Kx | null } | null {
  if (given === undefined) return null;
  if (!Array.isArray(given) || given.length !== 2) {
    throw new TypeError(`${caller}: region must be a pair [min, max]`);
  }
  const [min, max]: unknown[] = given;
  if (typeof min !== 'number' || typeof max !== 'number') {
    throw new TypeError(`${caller}: region must hold numbers`);
  }
  if (!(min < max)) throw new RangeError(`${caller}: region needs min < max`);
  return {
    lo: min === -Infinity ? null : numberNode(min, caller, 'region[0]'),
    hi: max === Infinity ? null : numberNode(max, caller, 'region[1]'),
  };
}

/**
 * The Mellin convolution `integral from 0 to infinity of f(x)*g(y/x)/x dx`, as a function of `y`.
 *
 * It is the inverse Mellin transform of the product of the transforms of `f` and `g`, so both
 * need a transform with a common strip.
 *
 * @param f - the first expression in `x`
 * @param g - the second expression in `x`
 * @param x - the variable of `f` and `g`
 * @param y - the variable of the result
 * @returns the text of the convolution
 * @throws {NoClosedFormError} when no rule applies or the integral diverges
 */
export function MellinConvolve(f: string, g: string, x: string, y: string): string {
  const caller = 'MellinConvolve';
  const a = requireTransformVariable(x, caller, 'the first variable');
  const b = requireTransformVariable(y, caller, 'the result variable');
  requireDistinct([a, b], caller);
  for (const text of [f, g]) {
    if (typeof text !== 'string') throw new TypeError(`${caller}: the operands must be strings`);
  }
  const s = '__m';
  return withSymbols({ variables: [s], integers: [] }, () => {
    const p = parseKx(f, caller, [a, b]);
    const q = parseKx(g, caller, [a, b]);
    return toText(
      guardTransform(caller, `${f}' and '${g}`, () => {
        const right = mellinCore(q, a, s);
        const out: Kx[] = [];
        for (const m of mellinCore(p, a, s)) {
          for (const n of right) out.push(productInverse(m, n, s, b));
        }
        return out.length === 0 ? ZERO : tidyImage(add(...out), b);
      })
    );
  });
}

function productInverse(m: MellinImage, n: MellinImage, s: string, y: string): Kx {
  const strip = commonStrip([m, n]);
  return inverseMellinCore(mul(m.image, n.image), s, sym(y), strip);
}
