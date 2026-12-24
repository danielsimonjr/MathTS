# weightedMean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/weighted-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/weighted-stats.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
weightedMean(x: object, w: object | null | undefined, options: WeightedMeanOptions & { returned: true; }): [average: unknown, sumOfWeights: unknown]
weightedMean(x: object, w: object | null | undefined, options: WeightedMeanOptions): unknown
weightedMean(x: Vec, w: Vec): number
```

**See Also:** [`weightedMedian`](weightedMedian.md) · [`weightedQuantile`](weightedQuantile.md) · [`weightedVariance`](weightedVariance.md)
<!-- END GENERATED -->

Weighted arithmetic mean: `Σwᵢxᵢ / Σwᵢ`.

## Details

- Weights are frequency-style: non-negative, of the data length, and not summing to zero.
- With an options object this is `numpy.average`: `{ axis }` selects the averaged axes, `{ keepdims }` keeps them, and `{ returned: true }` also returns the sum of the weights; `null` weights give every element weight 1.

## Examples

### Basic Examples

```ts
weightedMean([1, 2, 3], [3, 2, 1]); // => 1.6666666666666667
```

## See Also

[`weightedVariance`](weightedVariance.md) and [`weightedMedian`](weightedMedian.md).
