# parallelMean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/reduce.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/reduce.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelMean(data: Float64Array, options?: ReduceOptions): Promise<ParallelResult<number>>;
```

**See Also:** [`parallelDistance`](parallelDistance.md) · [`parallelHistogram`](parallelHistogram.md) · [`parallelMax`](parallelMax.md) · [`parallelMin`](parallelMin.md) · [`parallelMinMax`](parallelMinMax.md) · [`parallelNorm`](parallelNorm.md) · [`parallelReduce`](../p-2/parallelReduce.md) · [`parallelStd`](../p-2/parallelStd.md)
<!-- END GENERATED -->

Computes the mean of a `Float64Array` in parallel form.

## Details

- `parallelMean(data, options?)` returns `Promise<ParallelResult<number>>`; `result` is the mean and `duration`, `chunks` and `parallelized` report how the call ran.
- The default path is in-process for every size (the benchmark-measured threshold entry is `'never'`), which keeps the result bitwise equal to the sequential pairwise mean.
- Pass `{ forceParallel: true }` on a warm pool to compute the partial statistics on the workers; the partials merge in the calling thread.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const m = await parallelMean(Float64Array.from([1, 2, 3, 4]));
// m.result
// expected: 2.5
```

## See Also

[`parallelVariance`](../p-2/parallelVariance.md) reports mean, variance and standard deviation together, and [`parallelSum`](../p-2/parallelSum.md) is the numerator.
