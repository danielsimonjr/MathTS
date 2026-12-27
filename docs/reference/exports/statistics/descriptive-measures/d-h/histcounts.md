# histcounts

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/hist-detrend-ext.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/hist-detrend-ext.ts)

**Surfaces:** functions export

**Usage**

```ts
histcounts(x: Vec | VectorMatrix, binsOrEdgesOrOpts?: number | readonly number[] | HistCountsOptions, opts?: HistCountsOptions): HistCountsResult
```

**See Also:** [`histcounts2`](histcounts2.md)
<!-- END GENERATED -->

Bin counts and edges for a sample (`histcounts` parity).

## Details

- Returns `{ counts, edges }`; a positive-integer `bins` gives equal-width bins, and array or bin-method forms are supported.
- NaN handling and normalization follow the extended options `{ binMethod, normalization, binEdges, binLimits, binWidth, numBins }`.

## Examples

### Basic Examples

```ts
const h = histcounts([1, 2, 3, 4, 5], 5);
h.counts; // => [1, 1, 1, 1, 1]
```

## See Also

[`histcounts2`](histcounts2.md) is the 2-D form.
