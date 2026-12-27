# spearman

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-stats.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
spearman(x: Vec | VectorMatrix, y: Vec | VectorMatrix): number
```

**See Also:** [`_kendallTauCore`](../_-c/_kendallTauCore.md) · [`describe`](../d-h/describe.md) · [`gmean`](../d-h/gmean.md) · [`histogram`](../d-h/histogram.md) · [`hmean`](../d-h/hmean.md) · [`iqr`](../i-l/iqr.md) · [`kendallTau`](../i-l/kendallTau.md) · [`ptp`](../p-r/ptp.md)
<!-- END GENERATED -->

Spearman's ρ rank correlation of two paired samples: the Pearson correlation of the rank transformations.

## Details

- Ties enter as average ranks (`rankdata`), so ρ holds in [−1, 1] with ties.
- It measures any monotonic relationship. A monotonic non-linear pair gives ρ = 1 where the Pearson correlation is below 1.
- An empty pair returns `NaN`.
- A constant rank vector throws; inputs of unequal length throw.

## Examples

### Basic Examples

```ts
spearman([1, 2, 3, 4, 5], [2, 1, 4, 3, 5]); // => 0.8
```

### Properties and Relations

```ts
spearman([1, 2, 3, 4], [1, 4, 9, 16]); // => 1
```

## See Also

[`kendallTau`](../i-l/kendallTau.md) is the tie-corrected cousin.
