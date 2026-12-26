# parallelSome

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/map.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/map.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelSome<T>(
  data: T[],
  predicate: (item: T) => boolean,
  options?: MapOptions
): Promise<ParallelResult<boolean>>;
```

**See Also:** [`parallelCount`](../p-1/parallelCount.md) · [`parallelEvery`](../p-1/parallelEvery.md) · [`parallelFilter`](../p-1/parallelFilter.md) · [`parallelFind`](../p-1/parallelFind.md) · [`parallelForEach`](../p-1/parallelForEach.md) · [`parallelMap`](../p-1/parallelMap.md) · [`parallelSort`](parallelSort.md)
<!-- END GENERATED -->

Tests whether at least one element passes a predicate.

## Details

- `parallelSome(data, predicate, options?)` returns `Promise<ParallelResult<boolean>>`: true when the search of [`parallelFind`](../p-1/parallelFind.md) finds a match, false otherwise.
- The decision runs the same chunked find, so it early-terminates like the search; a size below the threshold runs in-process.
- On the worker path the predicate is serialized to the workers, so it cannot access closures or external state.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const any = await parallelSome([1, 2, 3], (x) => x > 2);
// any.result
// expected: true
```

## See Also

[`parallelEvery`](../p-1/parallelEvery.md) tests all elements, and [`parallelFind`](../p-1/parallelFind.md) reports the value and index of the match.
