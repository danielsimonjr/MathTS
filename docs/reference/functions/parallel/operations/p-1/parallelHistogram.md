# parallelHistogram

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/reduce.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/reduce.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelHistogram(
  data: Float64Array,
  bins: number,
  min?: number,
  max?: number,
  options?: ReduceOptions
): Promise<ParallelResult<number[]>>;
```

**See Also:** [`parallelDistance`](parallelDistance.md) · [`parallelMax`](parallelMax.md) · [`parallelMean`](parallelMean.md) · [`parallelMin`](parallelMin.md) · [`parallelMinMax`](parallelMinMax.md) · [`parallelNorm`](parallelNorm.md) · [`parallelReduce`](../p-2/parallelReduce.md) · [`parallelStd`](../p-2/parallelStd.md)
<!-- END GENERATED -->

Bins values into a histogram.

## Details

- `parallelHistogram(data, bins, min?, max?, options?)` returns `Promise<ParallelResult<number[]>>`: one count per bin, `bins` counts in total.
- With `min` or `max` omitted, the call detects them from the data first, so the bins span exactly the data range. Given values, the span `max − min` is fixed and the bin width is `span / bins`.
- The counting runs in-process by default (the threshold entry is `'never'`); pass `{ forceParallel: true }` on a warm pool to run per-chunk counts on the workers and sum the partial histograms in the calling thread.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const auto = await parallelHistogram(Float64Array.from([-3, -1, -0.5, 0.5, 1, 3]), 2);
// auto.result
// expected: [3, 3]
// const fixed = await parallelHistogram(Float64Array.from([1, 2, 3, 4]), 4, 0.5, 4.5);
// fixed.result
// expected: [1, 1, 1, 1]
```

## See Also

[`parallelMax`](parallelMax.md) and [`parallelMin`](parallelMin.md) give the detected endpoints, and [`parallelCount`](parallelCount.md) counts through a predicate.
