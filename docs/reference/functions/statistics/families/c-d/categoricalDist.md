# categoricalDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/sample-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/sample-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
categoricalDist<T>(categories: readonly T[], weights?: ArrayLike<number>): CategoricalDistribution<T>
```

**See Also:** [`dataDist`](dataDist.md) · [`histogramDist`](../h-j/histogramDist.md) · [`jointCategoricalDist`](../h-j/jointCategoricalDist.md)
<!-- END GENERATED -->

Categorical distribution on a finite set of unordered labels.

## Details

- `categories` must be distinct; `weights` are non-negative and scaled to sum 1.
- The `mode` is the most probable category (the first of several ties).

## Examples

### Basic Examples

```ts
categoricalDist(['red', 'green'], [1, 3]).pmf('green'); // => 0.75
categoricalDist(['red', 'green'], [1, 3]).mode; // => 'green'
```

## See Also

[`jointCategoricalDist`](../h-j/jointCategoricalDist.md), [`discreteUniformDist`](../c-d/discreteUniformDist.md), [`benfordDist`](../a-b/benfordDist.md), and [`multinomialDist`](../m/multinomialDist.md).
