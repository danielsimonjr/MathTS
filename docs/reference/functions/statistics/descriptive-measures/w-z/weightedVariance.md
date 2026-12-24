# weightedVariance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/weighted-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/weighted-stats.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
weightedVariance(x: Vec, w: Vec, opts?: { ddof?: 0 | 1; }): number
```

**See Also:** [`weightedMean`](weightedMean.md) · [`weightedMedian`](weightedMedian.md) · [`weightedQuantile`](weightedQuantile.md)
<!-- END GENERATED -->

Weighted variance of a sample: `Σw(x − m)²/Σw` (`ddof = 0` default).

## Details

- `{ ddof: 1 }` replaces the denominator `Σw` with `Σw − 1`.
- Weights are non-negative, of the data length, and not summing to zero.

## Examples

### Basic Examples

```ts
weightedVariance([1, 2, 3], [1, 1, 1]); // => 0.6666666666666666
weightedVariance([1, 2, 3], [1, 1, 1], { ddof: 1 }); // => 1
```

## See Also

[`weightedMean`](weightedMean.md) and [`weightedQuantile`](weightedQuantile.md).
