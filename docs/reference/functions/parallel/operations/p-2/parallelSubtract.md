# parallelSubtract

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/elementwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/elementwise.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelSubtract(
  a: Float64Array,
  b: Float64Array,
  options?: ElementwiseOptions
): Promise<ParallelResult<Float64Array>>;
```

**See Also:** [`parallelAbs`](../p-1/parallelAbs.md) · [`parallelAdd`](../p-1/parallelAdd.md) · [`parallelCos`](../p-1/parallelCos.md) · [`parallelDivide`](../p-1/parallelDivide.md) · [`parallelElementwise`](../p-1/parallelElementwise.md) · [`parallelExp`](../p-1/parallelExp.md) · [`parallelLog`](../p-1/parallelLog.md) · [`parallelMultiply`](../p-1/parallelMultiply.md)
<!-- END GENERATED -->

Subtracts two arrays element-wise, in parallel form.

## Details

- `parallelSubtract(a, b, options?)` returns `Promise<ParallelResult<Float64Array>>`; element `i` of the result is `a[i] - b[i]`. The operands must have the same length.
- The default path is in-process for every size (the threshold entry is `'never'`); pass `{ forceParallel: true }` on a warm pool to run the chunk subtractions on the workers. The result path reports `parallelized: true` and the same values.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const c = await parallelSubtract(Float64Array.from([5, 7]), Float64Array.from([2, 4]));
// Array.from(c.result)
// expected: [3, 3]
```

## See Also

[`parallelAdd`](../p-1/parallelAdd.md), [`parallelMultiply`](../p-1/parallelMultiply.md) and [`parallelDivide`](../p-1/parallelDivide.md) are the sibling binary operations, and [`parallelElementwise`](../p-1/parallelElementwise.md) picks one by name.
