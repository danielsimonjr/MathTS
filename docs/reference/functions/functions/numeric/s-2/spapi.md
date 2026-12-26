# spapi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/bspline-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/bspline-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
spapi(knotsOrOrder: number | SplineVectorInput, x: SplineVectorInput, y: SplineVectorInput): BForm
spapi(knotsOrOrder: readonly [number | SplineVectorInput, number | SplineVectorInput], x: readonly [SplineVectorInput, SplineVectorInput], y: readonly (readonly number[])[]): BForm2D
spapi(knotsOrOrder: number | SplineVectorInput | readonly [number | SplineVectorInput, number | SplineVectorInput], x: SplineVectorInput | readonly [SplineVectorInput, SplineVectorInput], y: SplineVectorInput | readonly (readonly number[])[])...
```

**See Also:** [`Binterp`](../b-1/Binterp.md) · [`make_interp_spline`](../m/make_interp_spline.md) · [`spap2`](spap2.md) · [`spaps`](spaps.md) · [`spcrv`](spcrv.md) · [`splev`](splev.md) · [`splrep`](../s-3/splrep.md) · [`spmak`](../s-3/spmak.md)
<!-- END GENERATED -->

Spline interpolation at given knots (MATLAB `spapi`).

## Details

- `spapi(k, x, y)` interpolates the data with the order-`k` spline on the Schoenberg-Whitney knots implied by the sites; `spapi(knots, x, y)` interpolates on explicit knots instead.
- The result is the `BForm` with one coefficient per site count.

## Examples

### Basic Examples

The cubic interpolant of the parabola samples:

```ts
spapi(3, [0, 1, 2, 3], [0, 1, 4, 9]).coefs; // => [0, 0, 4.5, 9]
```

## See Also

[`chbpnt`](../c-1/chbpnt.md)/[`optknt`](../o/optknt.md) supply better knots, [`spap2`](spap2.md) smooths, and [`fnval`](../f-2/fnval.md) evaluates.
