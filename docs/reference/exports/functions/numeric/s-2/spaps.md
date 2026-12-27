# spaps

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/bspline-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/bspline-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
spaps(x: SplineVectorInput, y: SplineVectorInput, tol: number, w?: SplineVectorInput, m: 1 | 2 | 3 = 2): SpapsResult
```

**See Also:** [`Binterp`](../b-1/Binterp.md) · [`make_interp_spline`](../m/make_interp_spline.md) · [`spap2`](spap2.md) · [`spapi`](spapi.md) · [`spcrv`](spcrv.md) · [`splev`](splev.md) · [`splrep`](../s-3/splrep.md) · [`spmak`](../s-3/spmak.md)
<!-- END GENERATED -->

Smoothing spline under a tolerance (MATLAB `spaps`).

## Details

- `spaps(x, y, tol, w?, m)` smooths with the roughness penalty whose residual sum squares stays within `tol` — `tol = 0` interpolates, a negative value sets the penalty `rho = -tol` directly; the roughness derivative order `m` (default `2`) picks the penalty's smoothness.
- The result `{ sp, values, rho }` carries the spline, the smoothed values and the chosen penalty.

## Examples

### Basic Examples

A noisy parabola smoothed under `tol = 0.05`:

```ts
const r = spaps([0, 1, 2, 3, 4], [0.1, 0.9, 4.2, 8.9, 16.1], 0.05);
r.rho; // => 39.118805463962794
```

## See Also

[`csaps`](../c-1/csaps.md) trades by a parameter instead, [`smooth`](smooth.md) smooths series, and [`spap2`](spap2.md) fits fixed knots.
