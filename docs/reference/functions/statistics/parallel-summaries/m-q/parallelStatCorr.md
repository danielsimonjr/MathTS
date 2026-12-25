# parallelStatCorr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/metrics.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function parallelStatCorr(
  args_0: Float64Array<ArrayBufferLike>,
  args_1: Float64Array<ArrayBufferLike>
): Promise<number>;
function parallelStatCorr(...args: unknown[]): Promise<number>;
```

**See Also:** [`parallelStatDistance`](parallelStatDistance.md) · [`parallelStatMAD`](parallelStatMAD.md) · [`parallelStatMeanAD`](parallelStatMeanAD.md) · [`parallelStatNorm`](parallelStatNorm.md)
<!-- END GENERATED -->

Parallel Pearson correlation of two paired samples.

## Details

- `parallelStatCorr(x, y)` requires equal lengths and computes the Pearson coefficient through the pool; the result is a promise for a number.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// const r = await parallelStatCorr([1, 2, 3], [2, 4, 6]);
```

That pair correlates with r = 1.

## See Also

[`corr`](../../api-bindings/b-s/corr.md) is the synchronous name; [`parallelKendallTau`](parallelKendallTau.md) ranks the pairs instead.
