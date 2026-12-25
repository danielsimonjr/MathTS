# parallelMultiply

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/elementwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/elementwise.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelMultiply(
  a: Float64Array,
  b: Float64Array,
  options?: ElementwiseOptions
): Promise<ParallelResult<Float64Array>>;
```

**See Also:** [`parallelAbs`](parallelAbs.md) · [`parallelAdd`](parallelAdd.md) · [`parallelCos`](parallelCos.md) · [`parallelDivide`](parallelDivide.md) · [`parallelElementwise`](parallelElementwise.md) · [`parallelExp`](parallelExp.md) · [`parallelLog`](parallelLog.md) · [`parallelNegate`](parallelNegate.md)
<!-- END GENERATED -->

Multiplies two arrays element-wise, in parallel form.

## Details

- `parallelMultiply(a, b, options?)` returns `Promise<ParallelResult<Float64Array>>`; element `i` of the result is `a[i] * b[i]`. The operands must have the same length.
- The default path is in-process for every size (the threshold entry is `'never'`); pass `{ forceParallel: true }` on a warm pool to run the chunk products on the workers. The result values are the same either way.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const c = await parallelMultiply(Float64Array.from([1.5, 2]), Float64Array.from([2, 4]));
// Array.from(c.result)
// expected: [3, 8]
```

## See Also

[`parallelAdd`](parallelAdd.md), [`parallelSubtract`](../p-2/parallelSubtract.md) and [`parallelDivide`](parallelDivide.md) are the sibling binary operations, and [`parallelScale`](../p-2/parallelScale.md) multiplies by one scalar.
