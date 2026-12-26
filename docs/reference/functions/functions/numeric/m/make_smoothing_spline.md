# make_smoothing_spline

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/dierckx-splines/smoothing-curves.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/dierckx-splines/smoothing-curves.ts)

**Surfaces:** functions export

**Usage**

```ts
make_smoothing_spline(x: SplineVectorInput, y: SplineVectorInput, w?: SplineVectorInput, lam?: number): BSpline
```

**See Also:** [`generate_knots`](../g-h/generate_knots.md) · [`make_lsq_spline`](make_lsq_spline.md) · [`make_splprep`](make_splprep.md) · [`make_splrep`](make_splrep.md) · [`splprep`](../s-3/splprep.md)
<!-- END GENERATED -->

Smoothing spline with automatic parameter (SciPy `make_smoothing_spline`).

## Details

- `make_smoothing_spline(x, y, w?, lam?)` builds the cubic smoothing spline that trades residual size against second-derivative energy, returning its B-form; the smoothing parameter comes from the generalized cross-validation default when `lam` is omitted.
- At least 5 strictly increasing sites are needed; explicit weights and a fixed `lam` overwrite the default choice.

## Examples

### Basic Examples

Fit the parabola samples and read the coefficient list:

```ts
make_smoothing_spline([0, 1, 2, 3, 4], [0, 1, 4, 9, 16]).c.at(-1); // => 15.999999991867602
```

## See Also

[`make_interp_spline`](make_interp_spline.md) interpolates, [`csaps`](../c-1/csaps.md) takes an explicit parameter, and [`spaps`](../s-2/spaps.md) targets a residual.
