# parallelEvery

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/map.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/map.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelEvery<T>(
  data: T[],
  predicate: (item: T) => boolean,
  options?: MapOptions
): Promise<ParallelResult<boolean>>;
```

**See Also:** [`parallelCount`](parallelCount.md) · [`parallelFilter`](parallelFilter.md) · [`parallelFind`](parallelFind.md) · [`parallelForEach`](parallelForEach.md) · [`parallelMap`](parallelMap.md) · [`parallelSome`](../p-2/parallelSome.md) · [`parallelSort`](../p-2/parallelSort.md)
<!-- END GENERATED -->

Tests whether every element passes a predicate.

## Details

- `parallelEvery(data, predicate, options?)` returns `Promise<ParallelResult<boolean>>`: true when the negated-predicate search of [`parallelFind`](parallelFind.md) finds no counterexample.
- The decision runs the same chunked find on `!(predicate(item))`, so one failing element ends the search; a size below the threshold runs in-process.
- On the worker path the predicate is serialized to the workers, so it cannot access closures or external state.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const all = await parallelEvery([1, 2, 3], (x) => x > 0);
// all.result
// expected: true
```

## See Also

[`parallelSome`](../p-2/parallelSome.md) tests at least one element, and [`parallelFilter`](parallelFilter.md) keeps the passing elements.
