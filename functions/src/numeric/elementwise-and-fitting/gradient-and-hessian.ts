/**
 * Calculus connectors (Wave C / bridge C3, extended in #1633).
 *
 * `gradient` supports 1-D and N-D sampled grids with `edgeOrder: 1 | 2`, `axis`, and
 * uniform or per-axis spacings (matching `numpy.gradient`).
 * `hessian` computes numeric central differences over any `f: ℝⁿ → ℝ` (no AD-compatibility
 * required); complements the symbolic `jacobian`/`gradientSymbolic` and the AD `gradientAt`.
 *
 * @packageDocumentation
 */
import {
  gradientND,
  type AxisSpacing,
  type GradientOptions,
} from '../differentiation/gradient-nd.js';
import type { NDNumericArray, NDNumericInput } from '../differentiation/nd-array-utils.js';

type Vec = readonly number[] | Float64Array;
type ScalarField = (x: number[]) => number;

/**
 * Numeric gradient of sampled data `y` over abscissae `x` (unit spacing, scalar `dx`,
 * explicit 1-D grid, or per-axis N-D spacings with optional `{ edgeOrder, axis, spacing }`).
 * Matches `numpy.gradient`. Distinct from the AD `gradientAt` (this works on sampled values,
 * not a differentiable function).
 *
 * @param y - 1-D or N-D sampled values
 * @param args - Optional spacing scalar(s)/coordinate vector(s) and/or trailing {@link GradientOptions}
 * @returns 1-D gradient array, single-axis N-D gradient, or array of N-D partial derivatives
 */
export function gradient(
  y: Vec,
  x?: AxisSpacing | GradientOptions,
  opts?: GradientOptions
): number[];
export function gradient(
  y: NDNumericInput,
  ...args: (AxisSpacing | GradientOptions | undefined)[]
): NDNumericArray | NDNumericArray[];
export function gradient(
  y: NDNumericInput,
  ...args: (AxisSpacing | GradientOptions | undefined)[]
): NDNumericArray | NDNumericArray[] {
  return gradientND(y, ...args);
}

/**
 * Numeric Hessian (matrix of second partials) of `f` at `x` via central
 * differences. Symmetric by construction. `h` is the step (default 1e-4, a good
 * tradeoff between truncation and round-off for double precision).
 *
 * @param f - Scalar field `f: R^n -> R`
 * @param x - Evaluation point
 * @param h - Finite-difference step size (default `1e-4`)
 * @returns Symmetric `n x n` Hessian matrix
 */
export function hessian(f: ScalarField, x: readonly number[], h = 1e-4): number[][] {
  const n = x.length;
  const base = Array.from(x);
  const f0 = f(base);
  const at = (mods: Array<[number, number]>): number => {
    const p = base.slice();
    for (const [i, d] of mods) p[i] += d;
    return f(p);
  };
  const H: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  const h2 = h * h;
  for (let i = 0; i < n; i++) {
    // diagonal: (f(x+h eᵢ) − 2f(x) + f(x−h eᵢ)) / h²
    H[i][i] = (at([[i, h]]) - 2 * f0 + at([[i, -h]])) / h2;
    for (let j = i + 1; j < n; j++) {
      // off-diagonal: symmetric mixed partial
      const v =
        (at([
          [i, h],
          [j, h],
        ]) -
          at([
            [i, h],
            [j, -h],
          ]) -
          at([
            [i, -h],
            [j, h],
          ]) +
          at([
            [i, -h],
            [j, -h],
          ])) /
        (4 * h2);
      H[i][j] = v;
      H[j][i] = v;
    }
  }
  return H;
}
