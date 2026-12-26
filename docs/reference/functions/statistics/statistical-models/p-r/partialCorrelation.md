# partialCorrelation

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-models/robust-stats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-models/robust-stats.ts)

**Surfaces:** functions export

**Usage**

```ts
partialCorrelation(x: Vec, y: Vec, z: Vec): number
```

**See Also:** [`gstd`](../g-k/gstd.md) · [`gzscore`](../g-k/gzscore.md) · [`pmean`](pmean.md) · [`siegelSlopes`](../s/siegelSlopes.md) · [`theilSen`](../t-x/theilSen.md)
<!-- END GENERATED -->

Partial correlation of two vectors given a conditioning vector.

## Details

- `partialCorrelation(x, y, z)` returns `(r(x,y) - r(x,z) * r(y,z)) / sqrt((1 - r(x,z)^2) * (1 - r(y,z)^2))`, the Pearson correlation of `x` and `y` with the linear influence of `z` removed.
- The three inputs must have equal lengths, and each degeneracy the formula needs (`1 - r^2 = 0`) yields `NaN`, as the algebra does.
- Each pairwise correlation is computed with the stable pairwise sums of the core, so extreme magnitudes cannot underflow the numerator or denominator (#1280).

## Examples

### Basic Examples

```ts
Math.round(partialCorrelation([1, 2, 3, 4, 5], [2, 4, 6, 8, 10], [1, 0, 1, 0, 1]) * 1e12) / 1e12; // => 1
```

## See Also

[`linearRegression`](../l/linearRegression.md) fits the line, and [`corrcoef`](../../correlation-measures/a-n/corrcoef.md) (functions-root records) the pairwise correlations.
