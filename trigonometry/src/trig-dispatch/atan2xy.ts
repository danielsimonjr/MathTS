/**
 * Two-argument arc tangent in the argument order of Mathcad `atan2(x, y)` and Wolfram
 * `ArcTan[x, y]` (#1712).
 *
 * @packageDocumentation
 */
import { mathTyped } from '@danielsimonjr/mathts-core';
import { atan2 } from './trigonometry.js';

/**
 * Angle of the point `(x, y)` in `(-pi, pi]`, with the abscissa first: Mathcad `atan2(x, y)`
 * and Wolfram `ArcTan[x, y]`.
 *
 * `atan2xy(x, y)` is `atan2(y, x)`. The public `atan2` keeps the order `(y, x)` of mathjs,
 * MATLAB, NumPy and C. The function accepts the types of `atan2` (number, BigNumber, arrays and
 * matrices with broadcast) and has its result at the origin: `atan2xy(0, 0)` is 0, where Wolfram
 * gives `Indeterminate` and Mathcad reports an error.
 *
 * @param x - Abscissa
 * @param y - Ordinate
 * @returns The angle of `(x, y)`, element-wise for arrays and matrices
 *
 * @example
 * atan2xy(1, 2); // 1.1071487177940904
 * atan2(2, 1); // 1.1071487177940904
 */
export const atan2xy = /* @__PURE__ */ (() =>
  mathTyped(
    'atan2xy',
    // Each signature of atan2 with its arguments exchanged, so a type error names this function.
    Object.fromEntries(
      Object.entries(atan2.signatures).map(([types, angle]) => [
        types.split(',').reverse().join(','),
        (x: never, y: never): unknown => angle(y, x),
      ])
    )
  ))();
