# parallelStatMeanAD

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/metrics.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function parallelStatMeanAD(args_0: Float64Array<ArrayBufferLike>): Promise<number>;
function parallelStatMeanAD(...args: unknown[]): Promise<number>;
```

**See Also:** [`parallelStatCorr`](parallelStatCorr.md) · [`parallelStatDistance`](parallelStatDistance.md) · [`parallelStatMAD`](parallelStatMAD.md) · [`parallelStatNorm`](parallelStatNorm.md)
<!-- END GENERATED -->

Parallel mean absolute deviation.

## Details

- `parallelStatMeanAD(data)` averages `|x - mean(x)|`; the result is a promise for a number.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// const meanAD = await parallelStatMeanAD([1, 2, 3, 4]);
```

The deviations from the mean of 2.5 average to 1.

## See Also

[`parallelStatMAD`](parallelStatMAD.md) takes the median of the deviations instead.
