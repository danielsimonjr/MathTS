# parallelDistance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/reduce.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/reduce.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelDistance(
  a: Float64Array,
  b: Float64Array,
  options?: ReduceOptions
): Promise<ParallelResult<number>>;
```

**See Also:** [`parallelHistogram`](parallelHistogram.md) · [`parallelMax`](parallelMax.md) · [`parallelMean`](parallelMean.md) · [`parallelMin`](parallelMin.md) · [`parallelMinMax`](parallelMinMax.md) · [`parallelNorm`](parallelNorm.md) · [`parallelReduce`](../p-2/parallelReduce.md) · [`parallelStd`](../p-2/parallelStd.md)
<!-- END GENERATED -->

Computes the Euclidean distance between two vectors.

## Details

- `parallelDistance(a, b, options?)` returns `Promise<ParallelResult<number>>`; `result` is `‖a − b‖`.
- The worker kernel accumulates the squared differences with the same scaled accumulation as core's `scaledDistance`, so worker and sequential results agree bitwise; the reduction runs in-process by default (the threshold entry is `'never'`).
- Pass `{ forceParallel: true }` on a warm pool to run the chunk distances on the workers.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const d = await parallelDistance(Float64Array.from([1, 0]), Float64Array.from([0, 1]));
// d.result
// expected: 1.4142135623730951
```

## See Also

[`parallelNorm`](parallelNorm.md) is the distance from the origin, and [`parallelDot`](parallelDot.md) the contraction that shares the pairwise kernel.
