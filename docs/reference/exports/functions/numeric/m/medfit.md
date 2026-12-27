# medfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/named-curve-fits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/named-curve-fits.ts)

**Surfaces:** functions export

**Usage**

```ts
medfit(vx: SplineVectorInput, vy: SplineVectorInput): [number, number]
```

**See Also:** [`Fit`](../f-1/Fit.md) · [`LeastSquaresFit`](../l-1/LeastSquaresFit.md) · [`confidence`](../c-1/confidence.md) · [`genfit`](../g-h/genfit.md) · [`lgsfit`](../l-1/lgsfit.md) · [`linfit`](../l-1/linfit.md) · [`lnfit`](../l-1/lnfit.md) · [`multidfit`](multidfit.md)
<!-- END GENERATED -->

Least-absolute-deviation straight-line fit (Mathcad `medfit`).

## Details

- `medfit(vx, vy)` fits `a * x + b` minimizing the sum of absolute residuals (the L1 line), robust to outliers the least-squares line would chase; unit samples carry end to end.
- The result is `[a, b]` in the model's order.

## Examples

### Basic Examples

```ts
medfit([1, 2, 3, 4], [1.2, 2.7, 5.1, 8.9]); // => [-1.75, 2.566666666666667]
```

## See Also

[`linfit`](../l-1/linfit.md) minimizes squares instead, and [`ThreeSigma`](../t-w/ThreeSigma.md) screens outliers before the fit.
