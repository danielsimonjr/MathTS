# parallelStatMean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/moments.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/moments.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function parallelStatMean(args_0: Float64Array<ArrayBufferLike>): Promise<number>;
parallelStatMean(args_0: number, args_1: number): number
parallelStatMean(args_0: number, args_1: number, args_2: number): number
parallelStatMean(args_0: number, args_1: number, args_2: number, args_3: number): number
parallelStatMean(...args: unknown[]): number | Promise<number>
```

**See Also:** [`parallelStatStd`](parallelStatStd.md) · [`parallelStatSum`](parallelStatSum.md) · [`parallelStatVariance`](parallelStatVariance.md)
<!-- END GENERATED -->

Parallel mean: a promise for the mean of a sample, or the mean of two to four numbers.

## Details

- An array or a Float64Array dispatches through the shared compute pool; two to four plain numbers average inline.
- The result is a promise for a number, so a caller awaits it.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// const mean = await parallelStatMean([1, 2, 3]);
```

`parallelStatMean([1, 2, 3])` gives the mean 2, and two to four plain numbers average inline.

## See Also

[`parallelStatMedian`](parallelStatMedian.md) selects an order statistic instead of summing.
