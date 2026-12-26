# parallelMap

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/map.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/map.ts)

**Surfaces:** package root

**Optional dispatch:** worker pool (`map`). Availability depends on the input and runtime policy.

**Usage**

```ts
function parallelMap<T, R>(
  data: T[],
  fn: (item: T) => R,
  options?: MapOptions
): Promise<ParallelResult<R[]>>;
```

**See Also:** [`parallelCount`](parallelCount.md) · [`parallelEvery`](parallelEvery.md) · [`parallelFilter`](parallelFilter.md) · [`parallelFind`](parallelFind.md) · [`parallelForEach`](parallelForEach.md) · [`parallelSome`](../p-2/parallelSome.md) · [`parallelSort`](../p-2/parallelSort.md)
<!-- END GENERATED -->

Applies a function to every element of an array in parallel form.

## Details

- `parallelMap(data, fn, options?)` returns `Promise<ParallelResult<R[]>>`. The plain result is the mapped array; `duration`, `chunks` and `parallelized` report how the call ran.
- The pool runs the map through chunks; a size below the pool's map threshold runs in-process, which is where a fresh pool stays until a parallel dispatch starts it.
- On the worker path the function is serialized to the workers, so it cannot access closures or external state. Pass a self-contained function.
- `options` accepts `pool` (a custom `ComputePool`), `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

```ts
const mapped = await parallelMap([1, 2, 3], (x) => x * x);
mapped.result; // => [1, 4, 9]
```

### Options

Force sequential execution when the callback reads a local variable. The result reports how the call ran.

```ts
const offset = 10;
const mapped = await parallelMap([1, 2], (x) => x + offset, { forceSequential: true });
mapped.result; // => [11, 12]
mapped.parallelized; // => false
```

## See Also

[`parallelFilter`](parallelFilter.md) keeps the elements a predicate keeps, and [`parallelForEach`](parallelForEach.md) runs the same loop for side effects only.
