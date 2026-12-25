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

Multiplies the row-major matrix A (aRows x aCols) by the row-major matrix B (aCols x bCols) in flat `Float64Array` buffers.

## Details

- `matmulSequential(a, aRows, aCols, b, bCols)` returns a new `Float64Array` of `aRows * bCols` elements holding `A * B`; the inputs stay unchanged.
- The kernel packs each row of A and two columns of B into plain arrays and computes every result element as a contiguous dot product with the sum in ascending `k` order, so every result is equal bit for bit to the plain triple loop `sum += a[i][k] * b[k][j]`.
- This is the one GEMM kernel of the package: the worker task `matmulRows` runs the same row-block kernel over a block, so a worker result and a sequential result match bit for bit, and the synchronous `matmul` of the functions package runs it at every size.
- A shape that its buffer does not hold throws: `a` must hold `aRows * aCols` elements, `b` must hold `aCols * bCols` elements, and the dimensions must be non-negative integers.

## Examples

### Basic Examples

```ts
const a = Float64Array.from([1, 2, 3, 4, 5, 6]); // 2 x 3, row-major
const b = Float64Array.from([7, 8, 9, 10, 11, 12]); // 3 x 2, row-major
Array.from(matmulSequential(a, 2, 3, b, 2)); // => [58, 64, 139, 154]
```

A 1 x 2 by 2 x 2 product:

```ts
Array.from(matmulSequential(Float64Array.from([1, 2]), 1, 2, Float64Array.from([3, 4, 5, 6]), 2)); // => [13, 16]
```

## See Also

[`tensordotRange`](tensordotRange.md) contracts tensors over chosen axes.
