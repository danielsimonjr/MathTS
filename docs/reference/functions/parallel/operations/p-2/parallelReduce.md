# parallelReduce

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/reduce.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/reduce.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelReduce<T, R>(
  data: T[],
  fn: (acc: R, item: T) => R,
  initial: R,
  options?: ReduceOptions
): Promise<ParallelResult<R>>;
```

**See Also:** [`parallelDistance`](../p-1/parallelDistance.md) · [`parallelHistogram`](../p-1/parallelHistogram.md) · [`parallelMax`](../p-1/parallelMax.md) · [`parallelMean`](../p-1/parallelMean.md) · [`parallelMin`](../p-1/parallelMin.md) · [`parallelMinMax`](../p-1/parallelMinMax.md) · [`parallelNorm`](../p-1/parallelNorm.md) · [`parallelStd`](parallelStd.md)
<!-- END GENERATED -->

Reduces an array with a caller-supplied function in parallel form.

## Details

- `parallelReduce(data, fn, initial, options?)` returns `Promise<ParallelResult<R>>`: chunks reduce to partial values and the partials reduce to the result.
- For an associative operation prefer the specialized functions — [`parallelSum`](parallelSum.md), [`parallelMin`](../p-1/parallelMin.md) and the rest — which avoid the serializing cost of a caller-supplied function.
- On the worker path `fn` is serialized to the workers, so it cannot access closures or external state.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const total = await parallelReduce([1, 2, 3, 4], (acc, x) => acc + x, 0);
// total.result
// expected: 10
// const text = await parallelReduce(['a', 'b'], (acc, x) => acc + x, '');
// text.result
// expected: 'ab'
```

## See Also

[`parallelSum`](parallelSum.md) is the specialized additive reduction, and [`parallelMean`](../p-1/parallelMean.md) computes the mean directly.
