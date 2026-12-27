# make_interp_spline

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/bspline-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/bspline-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
make_interp_spline(x: SplineVectorInput, y: SplineVectorInput, k = 3, options: MakeInterpSplineOptions = {}): BSpline
```

**See Also:** [`Binterp`](../b-1/Binterp.md) · [`spap2`](../s-2/spap2.md) · [`spapi`](../s-2/spapi.md) · [`spaps`](../s-2/spaps.md) · [`spcrv`](../s-2/spcrv.md) · [`splev`](../s-2/splev.md) · [`splrep`](../s-3/splrep.md) · [`spmak`](../s-3/spmak.md)
<!-- END GENERATED -->

SciPy-style interpolating B-spline (SciPy `make_interp_spline`).

## Details

- `make_interp_spline(x, y, k, ...)` builds the B-spline of degree `k` (default `3`) through the samples under the SciPy 1.18 knot conventions: piecewise constant for `k = 0`, linear for `k = 1`, midpoint knots for `k = 2`, and not-a-knot cubic for the default `k = 3` unless `bc_type` supplies boundary conditions.
- The result is the `{ t, c, k }` B-form tuple with the `extrapolate` flag; evaluate through `splev`/`bsplineEval` of the same tuple.

## Examples

### Basic Examples

The default cubic over four parabola samples:

```ts
make_interp_spline([0, 1, 2, 3], [0, 1, 4, 9], 3).k; // => 3
```

## See Also

[`make_smoothing_spline`](make_smoothing_spline.md) and [`make_lsq_spline`](make_lsq_spline.md) trade data fidelity, and [`splev`](../s-2/splev.md) evaluates.
