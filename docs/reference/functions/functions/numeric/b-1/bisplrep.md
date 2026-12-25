# bisplrep

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/bivariate-splines.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/bivariate-splines.ts)

**Surfaces:** functions export

**Usage**

```ts
bisplrep(x: SplineVectorInput | readonly (readonly number[])[], y: SplineVectorInput | readonly (readonly number[])[], z: SplineVectorInput | readonly (readonly number[])[], options: BisplrepOptions = {}): BivariateBSplineTuple
```

**See Also:** [`Bicubic2D`](Bicubic2D.md) · [`bisplev`](bisplev.md)
<!-- END GENERATED -->

FITPACK-style bivariate B-spline fit of scattered data.

## Details

- `bisplrep(x, y, z, options?)` returns the tensor-product B-spline tuple `{ tx, ty, c, kx, ky }` of a surface through (or smoothed over) the points `(x[i], y[i], z[i])`.
- The degrees default to `(3, 3)` and stay in `[1, 5]`; the fit needs at least `(kx + 1) * (ky + 1)` points.
- Knots join where the residual is largest until the weighted sum of squares of the residuals reaches `s` (default `m - sqrt(2 * m)`; `s = 0` interpolates), then the jumps of the highest derivatives shrink until the sum matches `s` inside the relative tolerance `1e-3`.
- `options.w` holds strictly positive weights, `options.xb/xe/yb/ye` set the bounding box (it must contain every point), `options.kx`, `options.ky`, `options.s`, `options.eps`, `options.tx/ty` (initial inner knots), and `options.nxest/nyest` (knot-count caps, `>= 2k + 2`) complete the FITPACK `surfit` surface.
- The input arrays accept 1-D point lists or 2-D meshgrid matrices, which flatten automatically; the coefficients `c` are row-major of length `(tx.length - kx - 1) * (ty.length - ky - 1)`.

## Examples

### Basic Examples

Fit the bilinear surface `z = x + y` on a 4 by 4 grid and evaluate inside it:

```ts
const x = [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3];
const y = [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3];
const z = [1, 2, 3, 4, 2, 3, 4, 5, 3, 4, 5, 6, 4, 5, 6, 7];
const tck = bisplrep(x, y, z, { s: 0 });
bisplev(0.5, 0.5, tck); // => 2.0000000000000004
```

The tuple carries the knots and degrees:

```ts
const tck = bisplrep(
  [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3],
  [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3],
  [1, 2, 3, 4, 2, 3, 4, 5, 3, 4, 5, 6, 4, 5, 6, 7],
  { s: 0 }
);
tck.kx; // => 3
tck.ky; // => 3
```

## See Also

[`bisplev`](bisplev.md) evaluates the fitted tuple, [`Bicubic2D`](Bicubic2D.md) interpolates a rectangular grid with a bicubic instead, and `SmoothBivariateSpline` wraps the fit as an object.
