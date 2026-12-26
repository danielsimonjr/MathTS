# splrep

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/bspline-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/bspline-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
splrep(x: SplineVectorInput, y: SplineVectorInput, options: SplrepOptions = {}): BSplineTuple
```

**See Also:** [`Binterp`](../b-1/Binterp.md) · [`make_interp_spline`](../m/make_interp_spline.md) · [`spap2`](../s-2/spap2.md) · [`spapi`](../s-2/spapi.md) · [`spaps`](../s-2/spaps.md) · [`spcrv`](../s-2/spcrv.md) · [`splev`](../s-2/splev.md) · [`spmak`](spmak.md)
<!-- END GENERATED -->

FITPACK spline fit (SciPy `splrep`).

## Details

- `splrep(x, y, opts?)` fits the spline of degree `k` (default `3`) to the data with the FITPACK `curfit` algorithm: weights `w`, the interval `xb`/`xe`, the smoothing factor `s` (knots join where the residual is largest until `sum (w (y - g(x)))^2 <= s`, then the jumps of the highest derivative shrink), and the explicit knots `t` under `task: -1`.
- The result `{ t, c, k }` is the B-form; `per` closes the spline with the period of the data.

## Examples

### Basic Examples

The interpolating fit (`s = 0`) of the parabola samples clamps both ends:

```ts
splrep([0, 1, 2, 3], [0, 1, 4, 9], { s: 0 }).k; // => 3
splrep([0, 1, 2, 3], [0, 1, 4, 9], { s: 0 }).t; // => [0, 0, 0, 0, 3, 3, 3, 3]
```

## See Also

[`make_splrep`](../m/make_splrep.md) is the SciPy-1.18 sibling, [`splev`](../s-2/splev.md) evaluates, and [`spap2`](../s-2/spap2.md) fits fixed knots.
