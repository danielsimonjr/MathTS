# parallelVariance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/reduce.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/reduce.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelVariance(
  data: Float64Array,
  options?: ReduceOptions
): Promise<ParallelResult<{ mean: number; variance: number; std: number }>>;
```

**See Also:** [`parallelDistance`](../p-1/parallelDistance.md) · [`parallelHistogram`](../p-1/parallelHistogram.md) · [`parallelMax`](../p-1/parallelMax.md) · [`parallelMean`](../p-1/parallelMean.md) · [`parallelMin`](../p-1/parallelMin.md) · [`parallelMinMax`](../p-1/parallelMinMax.md) · [`parallelNorm`](../p-1/parallelNorm.md) · [`parallelReduce`](parallelReduce.md)
<!-- END GENERATED -->

Computes the mean, variance and standard deviation of a `Float64Array`.

## Details

- `parallelVariance(data, options?)` returns `Promise<ParallelResult<{ mean, variance, std }>>`. The variance is the population variance (divide by n), and `std` is its square root.
- The computation runs in-process by default (the threshold entry is `'never'`); pass `{ forceParallel: true }` on a warm pool to run the per-chunk Welford accumulators on the workers and merge them in the calling thread. Welford's algorithm keeps the variance stable when the mean is far larger than the spread.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const stats = await parallelVariance(Float64Array.from([2, 4, 4, 4, 5, 5, 7, 9]));
// stats.result
// expected: { mean: 5, variance: 4, std: 2 }
```

## See Also

[`parallelStd`](parallelStd.md) gives the standard deviation alone, and [`parallelMean`](../p-1/parallelMean.md) the mean alone.
