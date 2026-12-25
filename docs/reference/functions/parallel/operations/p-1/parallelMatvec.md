# parallelMatvec

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/operations/matmul.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/operations/matmul.ts)

**Surfaces:** package root

**Usage**

```ts
function parallelMatvec(
  matrix: Float64Array,
  rows: number,
  cols: number,
  vector: Float64Array,
  options?: MatmulOptions
): Promise<ParallelResult<Float64Array>>;
```

**See Also:** [`parallelDot`](parallelDot.md) · [`parallelMatmul`](parallelMatmul.md) · [`parallelOuter`](../p-2/parallelOuter.md) · [`parallelTranspose`](../p-2/parallelTranspose.md)
<!-- END GENERATED -->

Multiplies a matrix by a vector, dispatching by threshold.

## Details

- `parallelMatvec(matrix, rows, cols, vector, options?)` returns `Promise<ParallelResult<Float64Array>>`: the `rows × cols` row-major matrix times the `cols`-element vector gives a `rows`-element result.
- The default path is in-process for every size (the benchmark measured copy-dominated, memory-bound kernels with no break-even, so the entry is `'never'`); pass `{ forceParallel: true }` on a warm pool to run the row products on the workers.
- `options` accepts `pool`, `forceParallel` and `forceSequential`.

## Examples

### Basic Examples

The doc-test does not await promises, so this page carries no `ts` example. In a caller that awaits:

```ts
// const y = await parallelMatvec(
//   Float64Array.from([1, 2, 3, 4]),
//   2, 2,
//   Float64Array.from([5, 6])
// );
// Array.from(y.result)
// expected: [17, 39]
```

## See Also

[`parallelMatmul`](parallelMatmul.md) is the matrix product, and [`parallelDot`](parallelDot.md) is one contraction of the same kernel.
