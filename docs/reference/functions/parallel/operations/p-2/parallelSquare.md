# parallelSquare

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/elementwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/elementwise.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelSquare(
  data: Float64Array,
  options?: ElementwiseOptions
): Promise<ParallelResult<Float64Array>>;
```

**See Also:** [`parallelAbs`](../p-1/parallelAbs.md) · [`parallelAdd`](../p-1/parallelAdd.md) · [`parallelCos`](../p-1/parallelCos.md) · [`parallelDivide`](../p-1/parallelDivide.md) · [`parallelElementwise`](../p-1/parallelElementwise.md) · [`parallelExp`](../p-1/parallelExp.md) · [`parallelLog`](../p-1/parallelLog.md) · [`parallelMultiply`](../p-1/parallelMultiply.md)
<!-- END GENERATED -->

Squares every element of a `Float64Array`.

## Details

- `parallelSquare(data, options?)` returns `Promise<ParallelResult<Float64Array>>`; element `i` of the result is `data[i]²`.
- The default path is in-process for every size (the threshold entry is `'never'`); pass `{ forceParallel: true }` on a warm pool to run the chunk operations on the workers. The values are the same either way.
- The squares of [`parallelSum`](parallelSum.md)'s input are what [`parallelNorm`](../p-1/parallelNorm.md) accumulates.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const s = await parallelSquare(Float64Array.from([-2, 3]));
// Array.from(s.result)
// expected: [4, 9]
```

## See Also

[`parallelSqrt`](parallelSqrt.md) is the inverse on non-negative input, and [`parallelExp`](../p-1/parallelExp.md) applies a base-`e` power instead.
