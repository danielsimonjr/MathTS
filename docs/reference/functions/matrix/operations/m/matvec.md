# matvec

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/array-products.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/array-products.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
matvec(matrix: Float64Array, rows: number, cols: number, vector: Float64Array): Float64Array
matvec(matrix: readonly (readonly number[])[], vector: readonly number[] | Float64Array): number[]
matvec(matrix: PageArrayInput, vector: PageArrayInput | Float64Array): unknown
```

**See Also:** [`multiDot`](multiDot.md) · [`pagelsqminnorm`](../p-1/pagelsqminnorm.md) · [`pagepinv`](../p-1/pagepinv.md) · [`tensorinv`](../t-u/tensorinv.md) · [`tensorsolve`](../t-u/tensorsolve.md) · [`vecdot`](../v-w/vecdot.md) · [`vecmat`](../v-w/vecmat.md)
<!-- END GENERATED -->

Apply a matrix (or a stack of them) to a vector.

## Details

- `matvec(A, x)` computes the product of the last two axes of `A` with vector `x`, broadcasting the batch axes like NumPy; a complex operand promotes the result.
- The flat-buffer form `matvec(data, rows, cols, vector)` applies a row-major `Float64Array`.
- The vector's trailing length must match the column count.

## Options

- None.

## Examples

### Basic Examples

```ts
matvec(
  [
    [2, 0],
    [0, 3],
  ],
  [1, 1]
); // => [2, 3]
```

## See Also

[`matmulBatched`](matmulBatched.md) multiplies two stacks, and [`aslinearoperator`](../a-b/aslinearoperator.md) wraps the apply in an object.
