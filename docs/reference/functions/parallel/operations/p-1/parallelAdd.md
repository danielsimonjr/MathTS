# parallelAdd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/elementwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/elementwise.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelAdd(
  a: Float64Array,
  b: Float64Array,
  options?: ElementwiseOptions
): Promise<ParallelResult<Float64Array>>;
```

**See Also:** [`parallelAbs`](parallelAbs.md) · [`parallelCos`](parallelCos.md) · [`parallelDivide`](parallelDivide.md) · [`parallelElementwise`](parallelElementwise.md) · [`parallelExp`](parallelExp.md) · [`parallelLog`](parallelLog.md) · [`parallelMultiply`](parallelMultiply.md) · [`parallelNegate`](parallelNegate.md)
<!-- END GENERATED -->

Adds two arrays element-wise, in parallel form.

## Details

- `parallelAdd(a, b, options?)` returns `Promise<ParallelResult<Float64Array>>`; element `i` of the result is `a[i] + b[i]`. The operands must have the same length.
- The default path is in-process for every size: the benchmark measured element-wise arithmetic as overhead-dominated with no reliable worker speedup (the threshold entry is `'never'`). Pass `{ forceParallel: true }` on a warm pool to run the chunk additions on the workers.
- On the worker path the input chunks transfer by buffer at and above the configured chunk size, so the result equals the inline result element for element.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const c = await parallelAdd(Float64Array.from([1, 2, 3]), Float64Array.from([4, 5, 6]));
// Array.from(c.result)
// expected: [5, 7, 9]
```

## See Also

[`parallelSubtract`](../p-2/parallelSubtract.md), [`parallelMultiply`](parallelMultiply.md) and [`parallelDivide`](parallelDivide.md) are the other pair-wise binary operations, and [`parallelElementwise`](parallelElementwise.md) picks one by name.
