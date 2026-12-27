/**
 * The convolution of two functions on the half line (#1622).
 *
 * @packageDocumentation
 */

import { kxMul as mul, kxSym as sym, withSymbols } from '../symbolic-kernel/nodes.js';
import { parseKx, toText } from '../symbolic-kernel/text.js';
import { inverseLaplaceCore } from './inverse-laplace-engine.js';
import { laplaceCore } from './laplace-engine.js';
import { tidyImage } from './pieces.js';
import { guardTransform, requireDistinct, requireTransformVariable } from './transform-input.js';

/**
 * The one-sided convolution `integral from 0 to y of f(x)*g(y - x) dx`, for `y > 0`.
 *
 * It is the inverse Laplace transform of the product of the transforms, so both operands need a
 * transform, and the product an inverse.
 *
 * @param f - the first expression in `x`
 * @param g - the second expression in `x`
 * @param x - the variable of `f` and `g`
 * @param y - the variable of the result
 * @returns the text of the convolution
 * @throws {NoClosedFormError} when no rule applies
 */
export function UnilateralConvolve(f: string, g: string, x: string, y: string): string {
  const caller = 'UnilateralConvolve';
  const a = requireTransformVariable(x, caller, 'the first variable');
  const b = requireTransformVariable(y, caller, 'the result variable');
  requireDistinct([a, b], caller);
  for (const text of [f, g]) {
    if (typeof text !== 'string') throw new TypeError(`${caller}: the operands must be strings`);
  }
  const s = '__c';
  return withSymbols({ variables: [a, b, s], integers: [] }, () => {
    const p = parseKx(f, caller, [a, b]);
    const q = parseKx(g, caller, [a, b]);
    return toText(
      guardTransform(caller, `${f}' and '${g}`, () => {
        const image = mul(laplaceCore(p, a, sym(s)), laplaceCore(q, a, sym(s)));
        return tidyImage(inverseLaplaceCore(image, s, sym(b)), b);
      })
    );
  });
}
