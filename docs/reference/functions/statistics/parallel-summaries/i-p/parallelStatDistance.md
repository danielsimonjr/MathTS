# parallelStatDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/parallel-summaries/metrics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/parallel-summaries/metrics.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
function parallelStatDistance(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Promise<number>;
parallelStatDistance(args_0: number, args_1: number, args_2: number, args_3: number): number
parallelStatDistance(...args: unknown[]): number | Promise<number>
```

**See Also:** [`parallelStatCorr`](parallelStatCorr.md) · [`parallelStatMAD`](parallelStatMAD.md) · [`parallelStatMeanAD`](parallelStatMeanAD.md) · [`parallelStatNorm`](parallelStatNorm.md)
<!-- END GENERATED -->

Parallel Euclidean distance between two vectors, or of two 2-D points.

## Details

- The promise resolves with the pool's distance for two Float64Array or array inputs; four numbers take the sqrt form of the plane inline.
- The vectors must have the same length.

## Examples

### Basic Examples

In a caller that awaits the promise:

```ts
// const d = await parallelStatDistance([0, 0], [3, 4]);
```

The distance of that pair is 5.

## See Also

[`parallelStatNorm`](parallelStatNorm.md) is the one-vector form.
