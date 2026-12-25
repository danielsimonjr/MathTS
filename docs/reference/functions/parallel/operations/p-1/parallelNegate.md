# parallelNegate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/elementwise.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/elementwise.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelNegate(
  data: Float64Array,
  options?: ElementwiseOptions
): Promise<ParallelResult<Float64Array>>;
```

**See Also:** [`parallelAbs`](parallelAbs.md) · [`parallelAdd`](parallelAdd.md) · [`parallelCos`](parallelCos.md) · [`parallelDivide`](parallelDivide.md) · [`parallelElementwise`](parallelElementwise.md) · [`parallelExp`](parallelExp.md) · [`parallelLog`](parallelLog.md) · [`parallelMultiply`](parallelMultiply.md)
<!-- END GENERATED -->

Negates every element of a `Float64Array`.

## Details

- `parallelNegate(data, options?)` returns `Promise<ParallelResult<Float64Array>>`; element `i` of the result is `-data[i]`.
- The default path is in-process for every size (the threshold entry is `'never'`); pass `{ forceParallel: true }` on a warm pool to run the chunk operations on the workers. The values are the same either way.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const n = await parallelNegate(Float64Array.from([1, -2, 3]));
// Array.from(n.result)
// expected: [-1, 2, -3]
```

## See Also

[`parallelAbs`](parallelAbs.md) removes the sign, and [`parallelScale`](../p-2/parallelScale.md) multiplies by a scalar.
