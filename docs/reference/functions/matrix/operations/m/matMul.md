# matMul

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/common.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/common.ts)

**Surfaces:** package root

**Usage**

```ts
matMul(A: number[][], B: number[][]): number[][]
```

**See Also:** [`transposeNestedArray`](../t-u/transposeNestedArray.md)
<!-- END GENERATED -->

The matrix product of two nested arrays.

## Details

- `matMul(A, B)` returns `C[i][j] = sum(A[i][k] · B[k][j])` for an `m × p` matrix `A` and a `p × n` matrix `B`.
- The flat kernel contracts through the SIMD GEMM and skips the zero entries of `A`, so a sparse leading factor costs only its nonzero entries.
- The inputs are plain nested `number[][]` arrays; the decomposition reader of `@danielsimonjr/mathts-matrix` keeps the shape checks of the dense solvers on the other entry points.

## Examples

### Basic Examples

```ts
matMul(
  [
    [1, 2],
    [3, 4],
  ],
  [
    [5, 6],
    [7, 8],
  ]
); // => [[19, 22], [43, 50]]
```

## See Also

[`mpower`](mpower.md) raises a matrix to a power, and [`transposeNestedArray`](../t-u/transposeNestedArray.md) swaps the operands of a product.
