# parallelOuter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/matmul.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/matmul.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelOuter(
  a: Float64Array,
  b: Float64Array,
  options?: MatmulOptions
): Promise<ParallelResult<Float64Array>>;
```

**See Also:** [`parallelDot`](../p-1/parallelDot.md) · [`parallelMatmul`](../p-1/parallelMatmul.md) · [`parallelMatvec`](../p-1/parallelMatvec.md) · [`parallelTranspose`](parallelTranspose.md)
<!-- END GENERATED -->

Computes the outer product of two vectors.

## Details

- `parallelOuter(a, b, options?)` returns `Promise<ParallelResult<Float64Array>>`: a `a.length × b.length` row-major matrix where element `(i, j)` is `a[i] * b[j]`.
- The write pattern is column-major against the input, so the benchmark measured the kernel as copy-dominated with no worker break-even; the default path is in-process at every size (the threshold entry is `'never'`). Pass `{ forceParallel: true }` on a warm pool to run the outer products on the workers.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const ab = await parallelOuter(Float64Array.from([1, 2]), Float64Array.from([3, 4, 5]));
// Array.from(ab.result)
// expected: [3, 4, 5, 6, 8, 10]
```

## See Also

[`parallelDot`](../p-1/parallelDot.md) contracts to a scalar instead, and [`parallelTranspose`](parallelTranspose.md) reorders a row-major matrix.
