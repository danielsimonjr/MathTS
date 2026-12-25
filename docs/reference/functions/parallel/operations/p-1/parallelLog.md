# parallelLog

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/elementwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/elementwise.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelLog(
  data: Float64Array,
  options?: ElementwiseOptions
): Promise<ParallelResult<Float64Array>>;
```

**See Also:** [`parallelAbs`](parallelAbs.md) · [`parallelAdd`](parallelAdd.md) · [`parallelCos`](parallelCos.md) · [`parallelDivide`](parallelDivide.md) · [`parallelElementwise`](parallelElementwise.md) · [`parallelExp`](parallelExp.md) · [`parallelMultiply`](parallelMultiply.md) · [`parallelNegate`](parallelNegate.md)
<!-- END GENERATED -->

Gives the natural logarithm of every element of a `Float64Array`.

## Details

- `parallelLog(data, options?)` returns `Promise<ParallelResult<Float64Array>>`; element `i` of the result is `ln(data[i])`. A non-positive element gives `-Infinity` or `NaN` as IEEE 754 logarithm does.
- The default path is in-process for every size (the threshold entry is `'never'`); pass `{ forceParallel: true }` on a warm pool to run the chunk logarithms on the workers. The values are the same either way.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const r = await parallelLog(Float64Array.from([Math.E, 1]));
// Array.from(r.result)
// expected: [1, 0]
```

## See Also

[`parallelExp`](parallelExp.md) is the inverse, and [`parallelSqrt`](../p-2/parallelSqrt.md) the next element-wise transcendental.
