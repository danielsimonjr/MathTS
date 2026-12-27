# triu

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/matrix-functions/shape/triangular-part.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/matrix-functions/shape/triangular-part.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
triu(a: Rows, k?: number): number[][]
triu(a: DenseMatrix, k?: number): DenseMatrix
triu(a: SparseMatrix, k?: number): SparseMatrix
triu(a: BridgeDenseMatrix, k?: number): BridgeDenseMatrix
triu(a: BridgeSparseMatrix, k?: number): BridgeSparseMatrix
triu(a: Input, k?: number): number[][] | DenseMatrix | SparseMatrix | BridgeDenseMatrix | BridgeSparseMatrix
```

**See Also:** [`tril`](tril.md)
<!-- END GENERATED -->

Upper triangular part of a matrix, including the k-th diagonal, in the storage of the input.

## Details

- `triu(a, k?)` keeps entry `a[i][j]` when its diagonal index `j - i >= k` and writes a zero elsewhere; `k` defaults to `0`. [`tril`](tril.md) is the mirror with `j - i <= k`.
- A positive `k` removes diagonals nearer the main diagonal: `triu(a, 1)` keeps only what lies strictly above it, and a negative `k` adds sub-diagonals back.
- The result is a new value in the storage of the input: a plain array stays an array, a `DenseMatrix` or `SparseMatrix` of the matrix package maps and returns its own class, and a boxed `matrix()` / `sparse()` value maps in place. A boxed dense input must be two-dimensional; otherwise the call throws `RangeError`.
- Entries outside the kept band become the number `0`; the shape of the result matches the input in every storage.

## Examples

### Basic Examples

```ts
triu([
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
]); // => [[1,2,3],[0,5,6],[0,0,9]]
triu(
  [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9],
  ],
  1
); // => [[0,2,3],[0,0,6],[0,0,0]]
triu(
  [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9],
  ],
  -1
); // => [[1,2,3],[4,5,6],[0,8,9]]
```

## See Also

[`tril`](tril.md) is the lower mirror with the same `k` convention.
