# mnpdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/multivariate-families/matlab-multivariate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/multivariate-families/matlab-multivariate.ts)

**Surfaces:** functions export

**Usage**

```ts
mnpdf(x: NumericArg, prob: NumericArg): number | number[]
```

**See Also:** [`mnrnd`](mnrnd.md) · [`mvncdf`](mvncdf.md) · [`mvtcdf`](mvtcdf.md) · [`mvtpdf`](mvtpdf.md) · [`mvtrnd`](mvtrnd.md)
<!-- END GENERATED -->

Multinomial probabilities (MATLAB `mnpdf`).

## Details

- `x` is one row of counts (or one per observation); `prob` is one row of probabilities for all, or one per row.
- The number of trials of a row is its sum.

## Examples

### Basic Examples

```ts
mnpdf([1, 3, 4], [0.3, 0.2, 0.5]); // => 0.042
```

## See Also

[`multinomialDist`](../m/multinomialDist.md), [`mnrnd`](../m/mnrnd.md), [`multinomial`](../../counting/b-s/multinomial.md), and [`mvncdf`](../m/mvncdf.md).
