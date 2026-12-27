# mnrnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/multivariate-families/matlab-multivariate.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/multivariate-families/matlab-multivariate.ts)

**Surfaces:** functions export

**Usage**

```ts
mnrnd(n: NumericArg, prob: NumericArg, m?: number, options?: StreamOptions): number[][]
```

**See Also:** [`mnpdf`](mnpdf.md) · [`mvncdf`](mvncdf.md) · [`mvtcdf`](mvtcdf.md) · [`mvtpdf`](mvtpdf.md) · [`mvtrnd`](mvtrnd.md)
<!-- END GENERATED -->

Multinomial random counts (MATLAB `mnrnd`).

## Details

- `n` is the number of trials (a scalar, or one per row), `prob` the outcome probabilities, and `m` the number of rows.
- The output is `m` rows of counts, each summing to `n`.

## Examples

### Basic Examples

```ts
mnrnd(10, [0.2, 0.3, 0.5], 4, { seed: 1 }).length; // => 4
```

## See Also

[`multinomialDist`](../m/multinomialDist.md), [`mnpdf`](../m/mnpdf.md), [`mvtrnd`](../m/mvtrnd.md), and [`categoricalDist`](../c-d/categoricalDist.md).
