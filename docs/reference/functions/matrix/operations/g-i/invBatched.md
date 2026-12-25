# invBatched

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/batched-linalg.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/batched-linalg.ts)

**Surfaces:** functions export

**Usage**

```ts
invBatched<T extends TensorBoxLike>(A: T): T
invBatched(A: DenseMatrix): DenseMatrix
invBatched(A: PageArrayInput): unknown
```

**See Also:** [`choleskyBatched`](../c-1/choleskyBatched.md) · [`crossBatched`](../c-2/crossBatched.md) · [`detBatched`](../d/detBatched.md) · [`eigBatched`](../e-f/eigBatched.md) · [`matmulBatched`](../m-n/matmulBatched.md) · [`solveBatched`](../s-1/solveBatched.md) · [`svdBatched`](../s-2/svdBatched.md)
<!-- END GENERATED -->

Invert every matrix page in a stack.

## Details

- `invBatched(A)` inverts the last two square axes of `A` page by page; every leading axis is a batch dimension. It is `pageinv` with the last-page order.
- Input forms: nested arrays, `DenseMatrix`, or `Tensor`-like boxes; the return keeps the input's batch shape.

## Options

- None.

## Examples

### Basic Examples

```ts
invBatched([
  [
    [2, 0],
    [0, 4],
  ],
])[0]; // => [[0.5, 0], [0, 0.25]]
```

## See Also

[`solveBatched`](../s-1/solveBatched.md) avoids the explicit inverse, and [`pageinv`](../p-1/pageinv.md) exposes the page-wise API.
