# weightedMedian

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/weighted-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/weighted-stats.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
weightedMedian(x: Vec, w: Vec): number
```

**See Also:** [`weightedMean`](weightedMean.md) · [`weightedQuantile`](weightedQuantile.md) · [`weightedVariance`](weightedVariance.md)
<!-- END GENERATED -->

Weighted median: the weighted quantile at `0.5`.

## Details

- Lower rule: sorting by `x`, it returns the first value whose cumulative weight reaches half the total.
- Zero-weight points never contribute.

## Examples

### Basic Examples

```ts
weightedMedian([1, 2, 3, 4], [1, 1, 1, 1]); // => 2
```

## See Also

[`weightedQuantile`](weightedQuantile.md) generalizes to any probability, and [`median`](../../api-bindings/b-s/median.md) is the unweighted form.
