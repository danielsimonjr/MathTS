# parallelMinMax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/reduce.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/reduce.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelMinMax(
  data: Float64Array,
  options?: ReduceOptions
): Promise<ParallelResult<{ min: number; max: number; minIdx: number; maxIdx: number }>>;
```

**See Also:** [`parallelDistance`](parallelDistance.md) · [`parallelHistogram`](parallelHistogram.md) · [`parallelMax`](parallelMax.md) · [`parallelMean`](parallelMean.md) · [`parallelMin`](parallelMin.md) · [`parallelNorm`](parallelNorm.md) · [`parallelReduce`](../p-2/parallelReduce.md) · [`parallelStd`](../p-2/parallelStd.md)
<!-- END GENERATED -->

Gives the minimum and maximum of a `Float64Array` with their indices.

## Details

- `parallelMinMax(data, options?)` returns `Promise<ParallelResult<{ min, max, minIdx, maxIdx }>>`; the indices are the positions in the input array of the extreme values.
- The reduction runs in-process by default (the threshold entry is `'never'`); pass `{ forceParallel: true }` on a warm pool to run the chunk scans on the workers and reduce them in the calling thread. The values and indices are the same either way.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const extrema = await parallelMinMax(Float64Array.from([5, -1, 7, 3]));
// extrema.result
// expected: { min: -1, max: 7, minIdx: 1, maxIdx: 2 }
```

## See Also

[`parallelMin`](parallelMin.md) and [`parallelMax`](parallelMax.md) give one extreme each, and [`parallelVariance`](../p-2/parallelVariance.md) reports the mean alongside the spread.
