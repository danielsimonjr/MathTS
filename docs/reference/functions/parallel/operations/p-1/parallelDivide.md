# parallelDivide

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/elementwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/elementwise.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelDivide(
  a: Float64Array,
  b: Float64Array,
  options?: ElementwiseOptions
): Promise<ParallelResult<Float64Array>>;
```

**See Also:** [`parallelAbs`](parallelAbs.md) · [`parallelAdd`](parallelAdd.md) · [`parallelCos`](parallelCos.md) · [`parallelElementwise`](parallelElementwise.md) · [`parallelExp`](parallelExp.md) · [`parallelLog`](parallelLog.md) · [`parallelMultiply`](parallelMultiply.md) · [`parallelNegate`](parallelNegate.md)
<!-- END GENERATED -->

Divides two arrays element-wise, in parallel form.

## Details

- `parallelDivide(a, b, options?)` returns `Promise<ParallelResult<Float64Array>>`; element `i` of the result is `a[i] / b[i]`. The operands must have the same length; a zero divisor gives `Infinity` or `NaN` as IEEE 754 division does.
- The default path is in-process for every size (the threshold entry is `'never'`); pass `{ forceParallel: true }` on a warm pool to run the chunk divisions on the workers. The values are the same either way.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const c = await parallelDivide(Float64Array.from([6, 8]), Float64Array.from([2, 4]));
// Array.from(c.result)
// expected: [3, 2]
```

## See Also

[`parallelAdd`](parallelAdd.md), [`parallelSubtract`](../p-2/parallelSubtract.md) and [`parallelMultiply`](parallelMultiply.md) are the sibling binary operations, and [`parallelElementwise`](parallelElementwise.md) picks one by name.
