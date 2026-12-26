# parallelMin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/reduce.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/reduce.ts)

**Surfaces:** package root

**Optional dispatch:** worker pool (`min`). Availability depends on the input and runtime policy.

**Usage**

```ts
function parallelMin(data: Float64Array, options?: ReduceOptions): Promise<ParallelResult<number>>;
```

**See Also:** [`parallelDistance`](parallelDistance.md) · [`parallelHistogram`](parallelHistogram.md) · [`parallelMax`](parallelMax.md) · [`parallelMean`](parallelMean.md) · [`parallelMinMax`](parallelMinMax.md) · [`parallelNorm`](parallelNorm.md) · [`parallelReduce`](../p-2/parallelReduce.md) · [`parallelStd`](../p-2/parallelStd.md)
<!-- END GENERATED -->

Gives the minimum of a `Float64Array`.

## Details

- `parallelMin(data, options?)` returns `Promise<ParallelResult<number>>`; `result` is the minimum element, and `duration`, `chunks` and `parallelized` report how the call ran.
- The reduction runs in-process by default (the threshold entry is `'never'`); pass `{ forceParallel: true }` on a warm pool to run the chunk minimums on the workers and reduce them in the calling thread. The value is the same either way.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

```ts
const lo = await parallelMin(Float64Array.from([3, 1, 2]));
lo.result; // => 1
```

## See Also

[`parallelMax`](parallelMax.md) gives the maximum, and [`parallelMinMax`](parallelMinMax.md) gives both with their indices.
