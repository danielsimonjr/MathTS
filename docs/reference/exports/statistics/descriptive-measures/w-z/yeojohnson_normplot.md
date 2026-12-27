# yeojohnson_normplot

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/yeojohnson.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/yeojohnson.ts)

**Surfaces:** functions export

**Usage**

```ts
yeojohnson_normplot(x: DescriptiveVector, la: number, lb: number, N?: number): YeoJohnsonNormplotResult
```

**See Also:** [`yeojohnson`](yeojohnson.md) · [`yeojohnson_llf`](yeojohnson_llf.md) · [`yeojohnson_normmax`](yeojohnson_normmax.md)
<!-- END GENERATED -->

Probability-plot correlation coefficients over a Yeo-Johnson lambda grid (`scipy.stats.yeojohnson_normplot` parity).

## Details

- Returns `{ lmbdas, ppcc }`, evaluating Filliben-based PPCC at `N` (default `80`) linearly spaced lambdas across `[la, lb]`; `ppcc` peaks at the normalizing lambda.

## Examples

### Basic Examples

```ts
const p = yeojohnson_normplot([1, 2, 3, 4, 5], -1, 1, 3);
p.lmbdas; // => [-1, 0, 1]
p.ppcc; // => [0.9531470183320522, 0.9871157771822954, 0.9983523729245841]
```

## See Also

[`yeojohnson_normmax`](yeojohnson_normmax.md) locates the peak, and [`boxcox_normplot`](../_-c/boxcox_normplot.md) the positive-data version.
