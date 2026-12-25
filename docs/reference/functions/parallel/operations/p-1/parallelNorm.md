# parallelNorm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/reduce.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/reduce.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelNorm(data: Float64Array, options?: ReduceOptions): Promise<ParallelResult<number>>;
```

**See Also:** [`parallelDistance`](parallelDistance.md) · [`parallelHistogram`](parallelHistogram.md) · [`parallelMax`](parallelMax.md) · [`parallelMean`](parallelMean.md) · [`parallelMin`](parallelMin.md) · [`parallelMinMax`](parallelMinMax.md) · [`parallelReduce`](../p-2/parallelReduce.md) · [`parallelStd`](../p-2/parallelStd.md)
<!-- END GENERATED -->

Computes the Euclidean (L2) norm of a `Float64Array`.

## Details

- `parallelNorm(data, options?)` returns `Promise<ParallelResult<number>>`; `result` is `sqrt(Σx²)`.
- The worker kernel accumulates the squares with the same scaled accumulation as core's `norm2`, so the worker result agrees bitwise with the sequential one; the reduction runs in-process by default (the threshold entry is `'never'`).
- Pass `{ forceParallel: true }` on a warm pool to run the partial square-sums on the workers.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const n = await parallelNorm(Float64Array.from([3, 4]));
// n.result
// expected: 5
```

## See Also

[`parallelDot`](parallelDot.md) gives the contraction that shares the pairwise kernel, and [`parallelDistance`](parallelDistance.md) is the norm of the pairwise difference.
