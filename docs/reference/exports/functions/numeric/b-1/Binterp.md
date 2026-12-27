# Binterp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/bspline-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/bspline-ops.ts)

**Surfaces:** functions export

**Usage**

```ts
Binterp(vx: SplineVectorInput, vy: SplineVectorInput, options?: BinterpOptions): BinterpResult
Binterp(x: number, b: BinterpResult): number[]
Binterp(vx: SplineVectorInput | number, vy: SplineVectorInput | BinterpResult, options: BinterpOptions = {}): BinterpResult | number[]
```

**See Also:** [`make_interp_spline`](../m/make_interp_spline.md) · [`spap2`](../s-2/spap2.md) · [`spapi`](../s-2/spapi.md) · [`spaps`](../s-2/spaps.md) · [`spcrv`](../s-2/spcrv.md) · [`splev`](../s-2/splev.md) · [`splrep`](../s-3/splrep.md) · [`spmak`](../s-3/spmak.md)
<!-- END GENERATED -->

Mathcad B-spline interpolation with Durbin-Watson knot selection.

## Details

- `Binterp(vx, vy, options?)` fits a least-squares B-spline of `options.degree` (default `3`) to `(vx, vy)` and returns a `BinterpResult` with `spline`, `knots`, `tck`, `dw` and an `evaluate(x)` method.
- The knot count grows until the Durbin-Watson statistic `dw` of the fit residuals reaches `options.dwThreshold` (default `1.5`, targeting uncorrelated residuals near `DW = 2`), capped at `options.maxKnots`; explicit `options.knots` skip the selection.
- `Binterp(x, b)` evaluates a fit `b` (from `Binterp` or `Spline2`) at a scalar `x` in the Mathcad way, returning `[value, d1, d2, d3]` — the value and the first three derivatives.

## Examples

### Basic Examples

```ts
const b = Binterp([0, 1, 2, 3, 4, 5], [1, 2, 3, 2, 1, 1], { degree: 2 });
b.evaluate(1.5); // => 2.2258928571428576
b.dw; // => 2.293650793650794
```

The Mathcad evaluation returns the value and three derivatives:

```ts
Binterp(1.5, Binterp([0, 1, 2, 3, 4, 5], [1, 2, 3, 2, 1, 1], { degree: 2, knots: [2, 4] })); // => [2.5500000000000007, 0.42857142857142827, -0.8571428571428583, 0]
```

## See Also

[`DWS`](../d/DWS.md) measures the statistic the knot selection drives, [`Spline2`](../s-1/Spline2.md) is the Mathcad sibling that segment-smooths to the same end, and [`bsplineFit`](bsplineFit.md) is the SciPy-tuple-shaped fit.
