# Spline2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/dierckx-splines/durbin-watson-spline.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/dierckx-splines/durbin-watson-spline.ts)

**Surfaces:** functions export

**Usage**

```ts
Spline2(vx: SplineVectorInput, vy: SplineVectorInput, n: 1 | 2 | 3 = 3, options: Spline2Options = {}): Spline2Result
```

**See Also:** [`DWS`](../d/DWS.md)
<!-- END GENERATED -->

Mathcad segment-wise adaptive spline fit (Mathcad `Spline2`).

## Details

- `Spline2(vx, vy, n, options?)` fits a degree-`n` (1, 2 or 3) spline that breaks the data into the fewest intervals the Durbin-Watson test allows: more intervals pass the independence test at a higher `level` (`vw` and `u` shape the test window).
- The result carries `spline`, the break points, the test statistic `dw` and an `evaluate(x)` method; when no interval count passes, the best-probability fit returns with `accepted: false`.
- Reference: Thijsse, Hollanders and Hendrikse, Computers in Physics 12 (1998); the break selection may differ from the unpublished Mathcad order.

## Examples

### Basic Examples

```ts
const s = Spline2([0, 1, 2, 3, 4, 5, 6], [0, 1, 3.8, 9.2, 15.9, 25.2, 36.1], 2);
s.evaluate(3.5); // => 12.266071428571426
```

## See Also

[`Binterp`](../b-1/Binterp.md) runs the same selection over a B-spline, [`DWS`](../d/DWS.md) reads the statistic, and [`lspline`](../l-1/lspline.md) is the plain natural spline.
