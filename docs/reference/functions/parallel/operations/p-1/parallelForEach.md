# parallelForEach

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/map.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/map.ts)

**Surfaces:** package root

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

- `parallelForEach(data, fn, options?)` returns `Promise<ParallelResult<void[]>>`: one `null` per element, because the loop runs as a map over a wrapper that discards its input.
- The wrapper embeds the source of `fn`, so the worker path receives a self-contained source text even though `fn` closes over state; the sequential path calls the closure directly and accepts every callable.
- A function whose source text has a free variable would throw `ReferenceError` in the worker; the inlined source text is what avoids that. Side effects happen in the worker and do not appear on the calling thread.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example.
In a caller that awaits:

```ts
// const done = await parallelForEach([1, 2, 3], (x) => record(x));
// done.result
// expected: [null, null, null]
```

## See Also

[`parallelMap`](parallelMap.md) returns the transformed elements, and [`parallelCount`](parallelCount.md) counts instead of acting.
