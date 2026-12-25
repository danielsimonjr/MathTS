# parallelStatHistogram

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/cumulative-and-quantiles.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/cumulative-and-quantiles.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function parallelStatHistogram(
  args_0: Float64Array<ArrayBufferLike>,
  args_1: number
): Promise<number[]>;
function parallelStatHistogram(
  args_0: Float64Array<ArrayBufferLike>,
  args_1: number,
  args_2: number,
  args_3: number
): Promise<number[]>;
function parallelStatHistogram(...args: unknown[]): Promise<number[]>;
```

**See Also:** [`parallelStatCumsum`](parallelStatCumsum.md) · [`parallelStatPercentile`](parallelStatPercentile.md) · [`parallelStatQuantile`](parallelStatQuantile.md)
<!-- END GENERATED -->

Parallel histogram: promise for the counts of `bins` equal-width bins.

## Details

- `parallelStatHistogram(data, bins)` allocates the counts through the pool after an allocation-size check.
- The result is a promise for an array of counts.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// const counts = await parallelStatHistogram(new Float64Array([1, 2, 3, 4]), 2);
```

The two bins above and below the middle count 2 each.

## See Also

[`parallelStatQuantile`](parallelStatQuantile.md) ranks the same sample.
