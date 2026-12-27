# parallelSum

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/reduce.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/reduce.ts)

**Surfaces:** package root

**Optional dispatch:** worker pool (`sum`). Availability depends on the input and runtime policy.

**Usage**

```ts
function parallelSum(data: Float64Array, options?: ReduceOptions): Promise<ParallelResult<number>>;
```

**See Also:** [`parallelDistance`](../p-1/parallelDistance.md) · [`parallelHistogram`](../p-1/parallelHistogram.md) · [`parallelMax`](../p-1/parallelMax.md) · [`parallelMean`](../p-1/parallelMean.md) · [`parallelMin`](../p-1/parallelMin.md) · [`parallelMinMax`](../p-1/parallelMinMax.md) · [`parallelNorm`](../p-1/parallelNorm.md) · [`parallelReduce`](parallelReduce.md)
<!-- END GENERATED -->

Sums a `Float64Array` in parallel form.

## Details

- `parallelSum(data, options?)` returns `Promise<ParallelResult<number>>`; `result` is the sum and `duration`, `chunks` and `parallelized` report how the call ran.
- The worker kernel accumulates with the same pairwise summation as core, so the worker result agrees bitwise with the sequential pairwise result; the default is in-process for every size (the benchmark measured no reliable worker speedup for a cold pool, and the threshold entry is `'never'`).
- Pass `{ forceParallel: true }` on a warm pool to run the partial sums on the workers; the partials reduce in the calling thread.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

```ts
const total = await parallelSum(Float64Array.from([1, 2, 3, 4]));
total.result; // => 10
```

## See Also

[`parallelMean`](../p-1/parallelMean.md) divides the sum by the count, and [`parallelNorm`](../p-1/parallelNorm.md) sums the squares.
