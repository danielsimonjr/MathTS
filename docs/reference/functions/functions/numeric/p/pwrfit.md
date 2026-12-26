# pwrfit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/regression-fits/named-curve-fits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/regression-fits/named-curve-fits.ts)

**Surfaces:** functions export

**Usage**

```ts
pwrfit(vx: SplineVectorInput, vy: SplineVectorInput, vg?: SplineVectorInput): number[]
```

**See Also:** [`Fit`](../f-1/Fit.md) · [`LeastSquaresFit`](../l-1/LeastSquaresFit.md) · [`confidence`](../c-1/confidence.md) · [`genfit`](../g-h/genfit.md) · [`lgsfit`](../l-1/lgsfit.md) · [`linfit`](../l-1/linfit.md) · [`lnfit`](../l-1/lnfit.md) · [`medfit`](../m/medfit.md)
<!-- END GENERATED -->

Power curve with offset fit (Mathcad `pwrfit`).

## Details

- `pwrfit(vx, vy, vg, E?)` fits `a * x^b + c` to the data from the three-entry guess `[a, b, c]` (or leaves the guess to a scan over the exponent); the optional `E` adds the common caller weighting.
- The result is the parameter vector `[a, b, c]`; abscissae must not be negative.
- `powerfit` drops the offset, fitting `a x^b` through the logarithms.

## Examples

### Basic Examples

```ts
pwrfit([1, 2, 3, 4], [1, 2.6, 5.2, 8.6], [1, 1, 1]); // => [0.613339827522482, 1.8729969289964286, 0.3774154820216454]
```

## See Also

[`lnfit`](../l-1/lnfit.md) and [`lgsfit`](../l-1/lgsfit.md) are the log and logistic curve fits, and [`LeastSquaresFit`](../l-1/LeastSquaresFit.md) bounds the parameters.
