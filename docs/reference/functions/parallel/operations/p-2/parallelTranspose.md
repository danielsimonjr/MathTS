# parallelTranspose

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/matmul.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/matmul.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelTranspose(
  data: Float64Array,
  rows: number,
  cols: number,
  options?: MatmulOptions
): Promise<ParallelResult<Float64Array>>;
```

**See Also:** [`parallelDot`](../p-1/parallelDot.md) · [`parallelMatmul`](../p-1/parallelMatmul.md) · [`parallelMatvec`](../p-1/parallelMatvec.md) · [`parallelOuter`](parallelOuter.md)
<!-- END GENERATED -->

Transposes a row-major matrix in parallel form.

## Details

- `parallelTranspose(data, rows, cols, options?)` returns `Promise<ParallelResult<Float64Array>>`: the `rows × cols` row-major matrix becomes the `cols × rows` transposed array.
- The write pattern is column-major against the input, so the benchmark measured the kernel as copy-dominated with no worker break-even; the default path is in-process at every size (the threshold entry is `'never'`). Pass `{ forceParallel: true }` on a warm pool to run the transposes on the workers.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const t = await parallelTranspose(Float64Array.from([1, 2, 3, 4, 5, 6]), 2, 3);
// Array.from(t.result)
// expected: [1, 4, 2, 5, 3, 6]
```

## See Also

[`parallelMatmul`](../p-1/parallelMatmul.md) consumes transposed operands through the same row-major layout, and [`parallelOuter`](parallelOuter.md) builds a matrix from two vectors.
