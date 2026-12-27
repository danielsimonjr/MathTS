# parallelStatCumsum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/cumulative-and-quantiles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/cumulative-and-quantiles.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
parallelStatCumsum(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
parallelStatCumsum(...args: unknown[]): number[] | Float64Array<ArrayBufferLike>
```

**See Also:** [`parallelStatHistogram`](parallelStatHistogram.md) · [`parallelStatPercentile`](parallelStatPercentile.md) · [`parallelStatQuantile`](parallelStatQuantile.md)
<!-- END GENERATED -->

Cumulative sum with a Neumaier-compensated prefix scan.

## Details

- This one is synchronous: a Float64Array returns a Float64Array and an array an array, each of prefix sums, exact where an ordinary prefix scan drifts by `O(n) epsilon`.
- No worker runs.

## Examples

### Basic Examples

```ts
parallelStatCumsum([1, 2, 3]); // => [1, 3, 6]
```

## See Also

[`parallelStatSum`](parallelStatSum.md) totals it; [`cumsum`](../../../functions/factories/a-c/cumsum.md) (a mathjs factory name without a page) is the un-compensated surface.
