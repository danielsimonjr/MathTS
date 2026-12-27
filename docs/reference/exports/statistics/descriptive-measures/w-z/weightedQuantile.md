# weightedQuantile

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/weighted-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/weighted-stats.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
weightedQuantile(x: Vec, w: Vec, p: number): number
```

**See Also:** [`weightedMean`](weightedMean.md) · [`weightedMedian`](weightedMedian.md) · [`weightedVariance`](weightedVariance.md)
<!-- END GENERATED -->

Weighted quantile of a sample at probability `p`, lower rule.

## Details

- Sorting by `x`, it returns the first value whose cumulative weight reaches `p` times the total; `p` is in `[0, 1]`.
- Zero-weight points never contribute.

## Examples

### Basic Examples

```ts
weightedQuantile([1, 2, 3, 4], [1, 2, 3, 4], 0.5); // => 3
```

## See Also

[`weightedMedian`](weightedMedian.md) is the `p = 0.5` case.
