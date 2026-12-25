# parallelMax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/reduce.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/reduce.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelMax(data: Float64Array, options?: ReduceOptions): Promise<ParallelResult<number>>;
```

**See Also:** [`parallelDistance`](parallelDistance.md) · [`parallelHistogram`](parallelHistogram.md) · [`parallelMean`](parallelMean.md) · [`parallelMin`](parallelMin.md) · [`parallelMinMax`](parallelMinMax.md) · [`parallelNorm`](parallelNorm.md) · [`parallelReduce`](../p-2/parallelReduce.md) · [`parallelStd`](../p-2/parallelStd.md)
<!-- END GENERATED -->

Gives the maximum of a `Float64Array`.

## Details

- `parallelMax(data, options?)` returns `Promise<ParallelResult<number>>`; `result` is the maximum element, and `duration`, `chunks` and `parallelized` report how the call ran.
- The reduction runs in-process by default (the threshold entry is `'never'`); pass `{ forceParallel: true }` on a warm pool to run the chunk maximums on the workers and reduce them in the calling thread. The value is the same either way.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const hi = await parallelMax(Float64Array.from([3, 1, 2]));
// hi.result
// expected: 3
```

## See Also

[`parallelMin`](parallelMin.md) gives the minimum, and [`parallelMinMax`](parallelMinMax.md) gives both with their indices.
