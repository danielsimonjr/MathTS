# parallelStatMAD

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/metrics.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function parallelStatMAD(args_0: Float64Array<ArrayBufferLike>): Promise<number>;
function parallelStatMAD(...args: unknown[]): Promise<number>;
```

**See Also:** [`parallelStatCorr`](parallelStatCorr.md) · [`parallelStatDistance`](parallelStatDistance.md) · [`parallelStatMeanAD`](parallelStatMeanAD.md) · [`parallelStatNorm`](parallelStatNorm.md)
<!-- END GENERATED -->

Parallel median absolute deviation about the median.

## Details

- `parallelStatMAD(data)` computes the median of `|x - median(x)|`; the result is a promise for a number.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// const mad = await parallelStatMAD([1, 2, 3, 4]);
```

The deviations from the median 2.5 are 1.5, 0.5, 0.5, 1.5, so the MAD is 1.

## See Also

[`mad`](../../api-bindings/b-s/mad.md) is the synchronous name; [`parallelStatMeanAD`](parallelStatMeanAD.md) averages instead of taking the median.
