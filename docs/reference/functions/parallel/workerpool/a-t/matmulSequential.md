# matmulSequential

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-parallel`](https://www.npmjs.com/package/@danielsimonjr/mathts-parallel)

**Source:** [`parallel/src/workerpool/numeric-kernels/matmul-sequential.ts`](https://github.com/danielsimonjr/MathTS/blob/main/parallel/src/workerpool/numeric-kernels/matmul-sequential.ts)

**Surfaces:** package root

**Usage**

```ts
matmulSequential(a: Float64Array, aRows: number, aCols: number, b: Float64Array, bCols: number): Float64Array
```

<!-- END GENERATED -->

Multiplies two row-major matrices on the main thread.

## Details

- `matmulSequential(a, aRows, aCols, b, bCols)` returns a new `Float64Array` of `aRows × bCols` elements; the inputs do not change. Shapes must match: `a` holds `aRows * aCols` elements and `b` holds `aCols * bCols`.
- The kernel packs the rows of `a` and two columns of `b` into plain arrays and computes each result element as a contiguous dot product, with the sum order `k = 0, 1, ..., aCols - 1`. Every result element is equal bit for bit to the plain triple loop.
- This is the one GEMM kernel of the package: the worker task `matmulRows` runs the same `matmulRowBlock` over a row block, so the sequential and worker products agree bit for bit, and the synchronous `matmul` of `@danielsimonjr/mathts-functions` uses it at every size.
- A shape mismatch throws: non-integer or negative dimensions throw `RangeError('dimensions')`; a length that does not match the shape throws `Error` with a message that names the expected count.

## Examples

### Basic Examples

```ts
const ab = matmulSequential(
  Float64Array.from([1, 2, 3, 4, 5, 6]),
  2,
  3,
  Float64Array.from([7, 8, 9, 10, 11, 12]),
  2
);
Array.from(ab); // => [58, 64, 139, 154]
```

## See Also

[`parallelMatmul`](../../operations/p-1/parallelMatmul.md) dispatches the same product by threshold, and [`chunkTyped`](chunkTyped.md) splits a typed input for the worker form.
