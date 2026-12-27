# lnfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/named-curve-fits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/named-curve-fits.ts)

**Surfaces:** functions export

**Usage**

```ts
lnfit(vx: SplineVectorInput, vy: SplineVectorInput): number[]
```

**See Also:** [`Fit`](../f-1/Fit.md) · [`LeastSquaresFit`](LeastSquaresFit.md) · [`confidence`](../c-1/confidence.md) · [`genfit`](../g-h/genfit.md) · [`lgsfit`](lgsfit.md) · [`linfit`](linfit.md) · [`medfit`](../m/medfit.md) · [`multidfit`](../m/multidfit.md)
<!-- END GENERATED -->

Logarithmic-model fit (Mathcad `lnfit`).

## Details

- `lnfit(vx, vy, vg?, E?)` fits `a * ln(x) + b` to the data — so every abscissa must be positive; the optional `E` applies a caller weighting as in the other Mathcad curve fits.
- The result is the parameter vector `[a, b]`.

## Examples

### Basic Examples

```ts
lnfit([1, 2, 3, 4], [1.2, 2.7, 5.1, 8.9]); // => [5.156438244203968, 0.3781404217637361]
```

## See Also

[`lgsfit`](lgsfit.md) and [`lspline`](lspline.md) cover growth curves and splines, and [`linfit`](linfit.md) fits arbitrary linear bases.
