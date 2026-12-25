# parallelSqrt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/elementwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/elementwise.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelSqrt(
  data: Float64Array,
  options?: ElementwiseOptions
): Promise<ParallelResult<Float64Array>>;
```

**See Also:** [`parallelAbs`](../p-1/parallelAbs.md) · [`parallelAdd`](../p-1/parallelAdd.md) · [`parallelCos`](../p-1/parallelCos.md) · [`parallelDivide`](../p-1/parallelDivide.md) · [`parallelElementwise`](../p-1/parallelElementwise.md) · [`parallelExp`](../p-1/parallelExp.md) · [`parallelLog`](../p-1/parallelLog.md) · [`parallelMultiply`](../p-1/parallelMultiply.md)
<!-- END GENERATED -->

Gives the square roots of a `Float64Array`.

## Details

- `parallelSqrt(data, options?)` returns `Promise<ParallelResult<Float64Array>>`; element `i` of the result is `sqrt(data[i])`, and a negative element gives `NaN`.
- The default path is in-process for every size (the threshold entry is `'never'`); pass `{ forceParallel: true }` on a warm pool to run the chunk square roots on the workers. The values are the same either way.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const r = await parallelSqrt(Float64Array.from([9, 2]));
// Array.from(r.result)
// expected: [3, 1.4142135623730951]
```

## See Also

[`parallelSquare`](parallelSquare.md) is the inverse on non-negative input, and [`parallelUnary`](parallelUnary.md) names the same operation by string.
