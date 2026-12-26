# parallelStd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/reduce.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/reduce.ts)

**Surfaces:** package root

**Optional dispatch:** worker pool (`std`). Availability depends on the input and runtime policy.

**Usage**

```ts
function parallelStd(data: Float64Array, options?: ReduceOptions): Promise<ParallelResult<number>>;
```

**See Also:** [`parallelDistance`](../p-1/parallelDistance.md) · [`parallelHistogram`](../p-1/parallelHistogram.md) · [`parallelMax`](../p-1/parallelMax.md) · [`parallelMean`](../p-1/parallelMean.md) · [`parallelMin`](../p-1/parallelMin.md) · [`parallelMinMax`](../p-1/parallelMinMax.md) · [`parallelNorm`](../p-1/parallelNorm.md) · [`parallelReduce`](parallelReduce.md)
<!-- END GENERATED -->

Computes the standard deviation of a `Float64Array`.

## Details

- `parallelStd(data, options?)` returns `Promise<ParallelResult<number>>`; the value derives from [`parallelVariance`](parallelVariance.md), so a call runs the same Welford accumulation and reports only `std`.
- The computation runs in-process by default (the threshold entry is `'never'`); pass `{ forceParallel: true }` on a warm pool to run the chunk accumulators on the workers.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

```ts
const sd = await parallelStd(Float64Array.from([2, 4, 4, 4, 5, 5, 7, 9]));
sd.result; // => 2
```

## See Also

[`parallelVariance`](parallelVariance.md) reports mean, variance and [`std`](../../../arithmetic/arith-dispatch/m-s/std.md) together, and [`parallelMean`](../p-1/parallelMean.md) the mean alone.
