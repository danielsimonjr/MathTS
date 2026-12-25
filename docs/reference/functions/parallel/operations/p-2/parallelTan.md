# parallelTan

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/elementwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/elementwise.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelTan(
  data: Float64Array,
  options?: ElementwiseOptions
): Promise<ParallelResult<Float64Array>>;
```

**See Also:** [`parallelAbs`](../p-1/parallelAbs.md) · [`parallelAdd`](../p-1/parallelAdd.md) · [`parallelCos`](../p-1/parallelCos.md) · [`parallelDivide`](../p-1/parallelDivide.md) · [`parallelElementwise`](../p-1/parallelElementwise.md) · [`parallelExp`](../p-1/parallelExp.md) · [`parallelLog`](../p-1/parallelLog.md) · [`parallelMultiply`](../p-1/parallelMultiply.md)
<!-- END GENERATED -->

Gives the tangents of a `Float64Array`, in parallel form.

## Details

- `parallelTan(data, options?)` returns `Promise<ParallelResult<Float64Array>>`; element `i` of the result is `tan(data[i])`, the angle in radians.
- The default path is in-process for every size (the threshold entry is `'never'`); pass `{ forceParallel: true }` on a warm pool to run the chunk operations on the workers. The values are the same either way.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const r = await parallelTan(Float64Array.from([0, Math.PI / 4]));
// Array.from(r.result)
// expected: [0, 0.9999999999999999]
```

The tangent of π/4 is the double just below 1.

## See Also

[`parallelSin`](parallelSin.md) and [`parallelCos`](../p-1/parallelCos.md) are the sibling circular functions, and [`parallelUnary`](parallelUnary.md) names the operation by string.
