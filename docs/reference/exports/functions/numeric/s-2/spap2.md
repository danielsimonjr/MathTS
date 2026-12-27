# spap2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/bspline-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/bspline-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
spap2(knotsOrPieces: number | SplineVectorInput, k: number, x: SplineVectorInput, y: SplineVectorInput, w?: SplineVectorInput): BForm
```

**See Also:** [`Binterp`](../b-1/Binterp.md) · [`make_interp_spline`](../m/make_interp_spline.md) · [`spapi`](spapi.md) · [`spaps`](spaps.md) · [`spcrv`](spcrv.md) · [`splev`](splev.md) · [`splrep`](../s-3/splrep.md) · [`spmak`](../s-3/spmak.md)
<!-- END GENERATED -->

Weighted least-squares B-spline approximation (MATLAB `spap2`).

## Details

- `spap2(knotsOrPieces, k, x, y, w?)` fits the order-`k` B-spline on given knots — or `l` equal pieces auto-knotted — to the data by weighted least squares `sum w (y - f(x))^2`, returning the `BForm`.
- The data must determine every B-spline coefficient on the chosen knots; a singular system throws.

## Examples

### Basic Examples

Two pieces under four samples:

```ts
spap2(2, 3, [0, 1, 2, 3], [0, 1, 4, 9]).coefs; // => [2.7585815150877294e-17, -1.58861713530618e-16, 4.5, 9]
```

## See Also

[`spapi`](spapi.md) interpolates instead, [`make_splrep`](../m/make_splrep.md) searches knots, and [`fnbrk`](../f-2/fnbrk.md) reads the fit.
