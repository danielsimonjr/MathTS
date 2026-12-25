# parallelCos

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/elementwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/elementwise.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelCos(
  data: Float64Array,
  options?: ElementwiseOptions
): Promise<ParallelResult<Float64Array>>;
```

**See Also:** [`parallelAbs`](parallelAbs.md) · [`parallelAdd`](parallelAdd.md) · [`parallelDivide`](parallelDivide.md) · [`parallelElementwise`](parallelElementwise.md) · [`parallelExp`](parallelExp.md) · [`parallelLog`](parallelLog.md) · [`parallelMultiply`](parallelMultiply.md) · [`parallelNegate`](parallelNegate.md)
<!-- END GENERATED -->

Gives the cosines of a `Float64Array`, in parallel form.

## Details

- `parallelCos(data, options?)` returns `Promise<ParallelResult<Float64Array>>`; element `i` of the result is `cos(data[i])`, the angle in radians.
- The default path is in-process for every size (the threshold entry is `'never'`); pass `{ forceParallel: true }` on a warm pool to run the chunk operations on the workers. The values are the same either way.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const r = await parallelCos(Float64Array.from([0, Math.PI / 2]));
// Array.from(r.result)
// expected: [1, 6.123233995736766e-17]
```

The cosine of π/2 is the next representable double above zero.

## See Also

[`parallelSin`](../p-2/parallelSin.md) and [`parallelTan`](../p-2/parallelTan.md) are the sibling circular functions, and [`parallelUnary`](../p-2/parallelUnary.md) names the operation by string.
