# parallelCount

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/map.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/map.ts)

**Surfaces:** package root

**Optional dispatch:** worker pool (`filter`). Availability depends on the input and runtime policy.

**Usage**

```ts
function parallelCount<T>(
  data: T[],
  predicate?: (item: T) => boolean,
  options?: MapOptions
): Promise<ParallelResult<number>>;
```

**See Also:** [`parallelEvery`](parallelEvery.md) · [`parallelFilter`](parallelFilter.md) · [`parallelFind`](parallelFind.md) · [`parallelForEach`](parallelForEach.md) · [`parallelMap`](parallelMap.md) · [`parallelSome`](../p-2/parallelSome.md) · [`parallelSort`](../p-2/parallelSort.md)
<!-- END GENERATED -->

Counts the elements a predicate accepts.

## Details

- `parallelCount(data, predicate?, options?)` returns `Promise<ParallelResult<number>>`. Without a predicate the answer is `data.length` alone: the call returns `duration: 0`, `chunks: 1` and `parallelized: false`, and never dispatches.
- With a predicate the count is the length of the filtered array from [`parallelFilter`](parallelFilter.md).
- On the worker path the predicate is serialized to the workers, so it cannot access closures or external state.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

```ts
const evens = await parallelCount([1, 2, 3, 4], (x) => x % 2 === 0);
evens.result; // => 2
const total = await parallelCount([1, 2, 3, 4]);
total.result; // => 4
```

## See Also

[`parallelFilter`](parallelFilter.md) keeps the elements instead of counting them, and [`assertArrayData`](../../workerpool/a-v/assertArrayData.md) is the length guard the call runs first.
