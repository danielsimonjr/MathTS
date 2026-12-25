# parallelFind

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/map.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/map.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelFind<T>(
  data: T[],
  predicate: (item: T) => boolean,
  options?: MapOptions
): Promise<ParallelResult<{ found: boolean; value?: T; index?: number }>>;
```

**See Also:** [`parallelCount`](parallelCount.md) · [`parallelEvery`](parallelEvery.md) · [`parallelFilter`](parallelFilter.md) · [`parallelForEach`](parallelForEach.md) · [`parallelMap`](parallelMap.md) · [`parallelSome`](../p-2/parallelSome.md) · [`parallelSort`](../p-2/parallelSort.md)
<!-- END GENERATED -->

Finds the first element a predicate accepts, in parallel form.

## Details

- `parallelFind(data, predicate, options?)` returns `Promise<ParallelResult<{ found, value?, index? }>>`: `found` is false and `value`/`index` are absent when nothing matches.
- The pool runs the search through chunks for early termination; a size below the pool's map threshold runs in-process, which is where a fresh pool stays until a parallel dispatch starts it.
- On the worker path the predicate is serialized to the workers, so it cannot access closures or external state. Pass a self-contained predicate.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const hit = await parallelFind([1, 2, 3, 4, 5], (x) => x > 3);
// hit.result
// expected: { found: true, value: 4, index: 3 }
```

## See Also

[`parallelSome`](../p-2/parallelSome.md) collapses the same search to a boolean, and [`parallelFilter`](parallelFilter.md) keeps every matching element.
