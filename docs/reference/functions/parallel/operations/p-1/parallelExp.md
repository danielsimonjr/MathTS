# parallelExp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/elementwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/elementwise.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelExp(
  data: Float64Array,
  options?: ElementwiseOptions
): Promise<ParallelResult<Float64Array>>;
```

**See Also:** [`parallelAbs`](parallelAbs.md) · [`parallelAdd`](parallelAdd.md) · [`parallelCos`](parallelCos.md) · [`parallelDivide`](parallelDivide.md) · [`parallelElementwise`](parallelElementwise.md) · [`parallelLog`](parallelLog.md) · [`parallelMultiply`](parallelMultiply.md) · [`parallelNegate`](parallelNegate.md)
<!-- END GENERATED -->

Gives e^x for every element of a `Float64Array`.

## Details

- `parallelExp(data, options?)` returns `Promise<ParallelResult<Float64Array>>`; element `i` of the result is `exp(data[i])`.
- The benchmark measured the pool's transcendental element-wise operations as a win only on a warm pool with the kernel pre-run, so the threshold entry is `'never'` and the default path is in-process at every size.
- For repeated large calls, await the pool's `warmup` first and pass `{ forceParallel: true }` to engage the workers.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const r = await parallelExp(Float64Array.from([0, 1]));
// Array.from(r.result)
// expected: [1, 2.718281828459045]
```

## See Also

[`parallelLog`](parallelLog.md) is the inverse, and [`parallelSin`](../p-2/parallelSin.md) the next transcendental.
