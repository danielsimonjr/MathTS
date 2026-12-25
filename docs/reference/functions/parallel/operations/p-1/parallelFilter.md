# parallelFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/map.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/map.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelFilter<T>(
  data: T[],
  predicate: (item: T) => boolean,
  options?: MapOptions
): Promise<ParallelResult<T[]>>;
```

**See Also:** [`parallelCount`](parallelCount.md) · [`parallelEvery`](parallelEvery.md) · [`parallelFind`](parallelFind.md) · [`parallelForEach`](parallelForEach.md) · [`parallelMap`](parallelMap.md) · [`parallelSome`](../p-2/parallelSome.md) · [`parallelSort`](../p-2/parallelSort.md)
<!-- END GENERATED -->

Keeps the elements a predicate keeps, in parallel form.

## Details

- `parallelFilter(data, predicate, options?)` returns `Promise<ParallelResult<T[]>>`; `result` is the kept elements in input order and `duration`, `chunks` and `parallelized` report how the call ran.
- The pool runs the filter through chunks; a size below the pool's map threshold runs in-process, which is where a fresh pool stays until a parallel dispatch starts it.
- On the worker path the predicate is serialized to the workers, so it cannot access closures or external state. Pass a self-contained predicate.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const kept = await parallelFilter([1, 2, 3, 4, 5, 6], (x) => x % 2 === 0);
// kept.result
// expected: [2, 4, 6]
```

## See Also

[`parallelMap`](parallelMap.md) applies a function, and [`parallelCount`](parallelCount.md) counts instead of keeping.
