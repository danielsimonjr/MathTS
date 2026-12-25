# solveBatched

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/batched-linalg.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/batched-linalg.ts)

**Surfaces:** functions export

**Usage**

```ts
solveBatched<T extends TensorBoxLike>(A: T, b: PageArrayInput): T
solveBatched(A: PageArrayInput, b: PageArrayInput): unknown
```

**See Also:** [`choleskyBatched`](../c-1/choleskyBatched.md) · [`crossBatched`](../c-2/crossBatched.md) · [`detBatched`](../d/detBatched.md) · [`eigBatched`](../e-f/eigBatched.md) · [`invBatched`](../g-i/invBatched.md) · [`matmulBatched`](../m-n/matmulBatched.md) · [`svdBatched`](../s-2/svdBatched.md)
<!-- END GENERATED -->

Solve `A·x = b` for stacks of square matrices.

## Details

- `solveBatched(A, b)` solves page by page with the batch broadcast like NumPy's `linalg.solve`: `b` may be a vector per page (`(..., n)`), a matrix per page (`(..., n, k)`), or share the rank of `A`.

## Options

- None.

## Examples

### Basic Examples

```ts
solveBatched(
  [
    [
      [2, 0],
      [0, 4],
    ],
  ],
  [[[2], [8]]]
); // => [[[1], [2]]]
```

## See Also

[`invBatched`](../g-i/invBatched.md) inverts explicitly, and [`pagemldivide`](../p-1/pagemldivide.md) carries the page-axis options.
