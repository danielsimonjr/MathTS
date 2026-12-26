# choleskyBatched

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/batched-page/batched-linalg.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/batched-page/batched-linalg.ts)

**Surfaces:** functions export

**Usage**

```ts
choleskyBatched<T extends TensorBoxLike>(A: T, options?: CholeskyModeOption): T
choleskyBatched(A: DenseMatrix, options?: CholeskyModeOption): DenseMatrix
choleskyBatched(A: PageArrayInput, options?: CholeskyModeOption): unknown
```

**See Also:** [`crossBatched`](../c-2/crossBatched.md) · [`detBatched`](../d/detBatched.md) · [`eigBatched`](../e/eigBatched.md) · [`invBatched`](../i-j/invBatched.md) · [`matmulBatched`](../m/matmulBatched.md) · [`solveBatched`](../s-1/solveBatched.md) · [`svdBatched`](../s-2/svdBatched.md)
<!-- END GENERATED -->

Factor a stack of Hermitian positive-definite matrices page by page.

## Details

- `choleskyBatched(A, options?)` applies the Cholesky factorization to the last two axes of `A`, which must be square; every leading axis is a batch page.
- The result has the shape of `A`, each page holding the lower factor `L` by default; the triangle option `'upper'` (or the matching options object) returns `U` instead.
- The input may be a `DenseMatrix`, a `Tensor`-like box, or nested arrays.

## Options

- `options` — the Cholesky options object (`{ upper, lower, checkFinite }`), or the string `'upper'` / `'lower'`. Default `'lower'`.

## Examples

### Basic Examples

```ts
choleskyBatched([
  [
    [4, 2],
    [2, 3],
  ],
])[0]; // => [[2, 0], [1, 1.4142135623730951]]
```

## See Also

[`chol`](chol.md) factors one dense matrix, and [`svdBatched`](../s-2/svdBatched.md), [`eigBatched`](../e/eigBatched.md), [`detBatched`](../d/detBatched.md) run batched variants of the other decompositions.
