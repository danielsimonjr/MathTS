# make_splrep

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/dierckx-splines/smoothing-curves.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/dierckx-splines/smoothing-curves.ts)

**Surfaces:** functions export

**Usage**

```ts
make_splrep(x: SplineVectorInput, y: SplineVectorInput, options: MakeSplrepOptions = {}): BSpline
```

**See Also:** [`generate_knots`](../g-h/generate_knots.md) · [`make_lsq_spline`](make_lsq_spline.md) · [`make_smoothing_spline`](make_smoothing_spline.md) · [`make_splprep`](make_splprep.md) · [`splprep`](../s-3/splprep.md)
<!-- END GENERATED -->

FITPACK-style least-squares/interpolating spline fit (SciPy `make_splrep`).

## Details

- `make_splrep(x, y, options?)` fits a degree-`k` (default `3`) spline to the samples under the smoothing condition `sum (w (y - g(x)))^2 <= s`; `s = 0` interpolates.
- Knots join where the residual is largest until `s` is met (or the knot cap `nest`), started from the boundary conditions `bc_type`, weights `w`, the interval `xb`/`xe` and, on `task: -1`, the given interior knots `t`.
- The result is the B-form `{ t, c, k }` with `evaluate` available through the spline object wrappers.

## Examples

### Basic Examples

Interpolate the parabola exactly (`s = 0`): the knots clamp both ends:

```ts
make_splrep([0, 1, 2, 3], [0, 1, 4, 9]).k; // => 3
make_splrep([0, 1, 2, 3], [0, 1, 4, 9]).t; // => [0, 0, 0, 0, 3, 3, 3, 3]
```

## See Also

[`make_splprep`](make_splprep.md) is the parametric-curve sibling, [`spap2`](../s-2/spap2.md) takes given knots, and [`generate_knots`](../g-h/generate_knots.md) returns every knot vector tried.
