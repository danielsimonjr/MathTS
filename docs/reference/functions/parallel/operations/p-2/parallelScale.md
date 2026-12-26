# parallelScale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/elementwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/elementwise.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelScale(
  data: Float64Array,
  scalar: number,
  options?: ElementwiseOptions
): Promise<ParallelResult<Float64Array>>;
```

**See Also:** [`parallelAbs`](../p-1/parallelAbs.md) · [`parallelAdd`](../p-1/parallelAdd.md) · [`parallelCos`](../p-1/parallelCos.md) · [`parallelDivide`](../p-1/parallelDivide.md) · [`parallelElementwise`](../p-1/parallelElementwise.md) · [`parallelExp`](../p-1/parallelExp.md) · [`parallelLog`](../p-1/parallelLog.md) · [`parallelMultiply`](../p-1/parallelMultiply.md)
<!-- END GENERATED -->

Multiplies every element by a scalar, in parallel form.

## Details

- `parallelScale(data, scalar, options?)` returns `Promise<ParallelResult<Float64Array>>`; element `i` of the result is `data[i] * scalar`.
- The default path is in-process for every size (the threshold entry is `'never'`); pass `{ forceParallel: true }` on a warm pool to run the chunk products on the workers. The values are the same either way.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const s = await parallelScale(Float64Array.from([1, 2, 3]), 2);
// Array.from(s.result)
// expected: [2, 4, 6]
```

## See Also

[`parallelMultiply`](../p-1/parallelMultiply.md) multiplies two arrays, and [`parallelNegate`](../p-1/parallelNegate.md) is the scale of −1.
