# parallelSort

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/map.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/map.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelSort<T>(
  data: T[],
  compare?: (a: T, b: T) => number,
  options?: MapOptions
): Promise<ParallelResult<T[]>>;
```

**See Also:** [`parallelCount`](../p-1/parallelCount.md) · [`parallelEvery`](../p-1/parallelEvery.md) · [`parallelFilter`](../p-1/parallelFilter.md) · [`parallelFind`](../p-1/parallelFind.md) · [`parallelForEach`](../p-1/parallelForEach.md) · [`parallelMap`](../p-1/parallelMap.md) · [`parallelSome`](parallelSome.md)
<!-- END GENERATED -->

Sorts an array with the pool's merge sort.

## Details

- `parallelSort(data, compare?, options?)` returns `Promise<ParallelResult<T[]>>`; the result is a new sorted array, the input does not change.
- Each chunk is sorted in parallel and the sorted chunks are merged; a size below the pool's map threshold runs in-process, which is where a fresh pool stays until a parallel dispatch starts it.
- The default comparison is ascending. Passing a `compare` function gives it the same `(a, b) => number` contract as `Array.prototype.sort`; on the worker path the function must be self-contained.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const asc = await parallelSort([3, 1, 4, 1, 5, 9, 2, 6]);
// asc.result
// expected: [1, 1, 2, 3, 4, 5, 6, 9]
// const desc = await parallelSort([3, 1, 2], (a, b) => b - a);
// desc.result
// expected: [3, 2, 1]
```

## See Also

[`parallelMap`](../p-1/parallelMap.md) transforms instead of ordering, and [`mergeArrayChunks`](../../strategies/c-s/mergeArrayChunks.md) is the merge step of the worker merge sort.
