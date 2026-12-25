# bsplineFit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/elementwise-and-fitting/bspline.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/elementwise-and-fitting/bspline.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bsplineFit(coordinates: SplineVector, samples: SplineVector, opts?: BSplineFitOptions): BSplineTuple
```

**See Also:** [`bsplineEval`](bsplineEval.md)
<!-- END GENERATED -->

B-spline fit of tabulated data in SciPy `tck` form.

## Details

- `bsplineFit(x, y, options?)` fits a B-spline to the data `(x, y)` and returns the `{ t, c, k }` tuple (knot vector, coefficients, degree) of the SciPy `splrep` convention; [`bsplineEval`](bsplineEval.md) round-trips it.
- With the default `s = 0` the fit interpolates: the de Boor collocation construction of Piegl & Tiller places one basis function per point, and the spline passes through every `(x_i, y_i)` exactly.
- `s > 0` or an explicit `nknots` switches to a least-squares smoothing spline with fewer knots than points, spaced `'uniform'` or selected adaptively with `knotSelection: 'durbin-watson'` and target statistic `dwTarget` (default `1.5`); `k` is the degree (default `3`).
- The smoothing branch solves linear least squares on a fixed knot count, so it approximates the FITPACK `s` target rather than iterating knots to hit it.

## Examples

### Basic Examples

An interpolating fit of `y = x^2` on four points and its evaluation through [`bsplineEval`](bsplineEval.md):

```ts
bsplineEval(bsplineFit([0, 1, 2, 3], [0, 1, 4, 9]), 0.5); // => 0.25
bsplineFit([0, 1, 2, 3], [0, 1, 4, 9]).k; // => 3
```

### Properties & Relations

A smoothing request returns fewer knots than the interpolating fit:

```ts
const xs = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
const ys = [0, 1, 4, 9, 16, 25, 36, 49, 64, 81];
bsplineFit(xs, ys, { s: 10000 }).t.length; // => 8
bsplineFit(xs, ys).t.length; // => 14
```

## See Also

[`bsplineEval`](bsplineEval.md) evaluates the tuple, [`spline`](../s-2/spline.md) is the MATLAB-shaped wrapper, and [`spaps`(../s-2/spaps.md) smooths with a target residual as well.
