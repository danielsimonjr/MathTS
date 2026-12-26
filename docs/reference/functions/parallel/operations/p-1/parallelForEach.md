# parallelForEach

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/map.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/map.ts)

**Surfaces:** package root

**Optional dispatch:** worker pool (`map`). Availability depends on the input and runtime policy.

**Usage**

```ts
function parallelForEach<T>(
  data: T[],
  fn: (item: T) => void,
  options?: MapOptions
): Promise<ParallelResult<void[]>>;
```

**See Also:** [`parallelCount`](parallelCount.md) · [`parallelEvery`](parallelEvery.md) · [`parallelFilter`](parallelFilter.md) · [`parallelFind`](parallelFind.md) · [`parallelMap`](parallelMap.md) · [`parallelSome`](../p-2/parallelSome.md) · [`parallelSort`](../p-2/parallelSort.md)
<!-- END GENERATED -->

Runs a function over every element, for side effects only.

## Details

- `parallelForEach(data, fn, options?)` returns `Promise<ParallelResult<void[]>>`: one `undefined` per element, because the loop runs as a map that discards the callback’s return value.
- Workers receive the source of `fn`, so the callback must be self-contained. Side effects on a worker stay on that worker. To update a local array in the calling thread, force sequential execution.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

```ts
const seen = [];
await parallelForEach([1, 2, 3], (x) => seen.push(x), { forceSequential: true });
seen; // => [1, 2, 3]
```

## See Also

[`parallelMap`](parallelMap.md) returns the transformed elements, and [`parallelCount`](parallelCount.md) counts instead of acting.
