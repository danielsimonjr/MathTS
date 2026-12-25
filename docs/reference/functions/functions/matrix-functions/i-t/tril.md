# tril

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/matrix-functions/shape/triangular-part.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/matrix-functions/shape/triangular-part.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
tril(a: Rows, k?: number): number[][]
tril(a: DenseMatrix, k?: number): DenseMatrix
tril(a: SparseMatrix, k?: number): SparseMatrix
tril(a: BridgeDenseMatrix, k?: number): BridgeDenseMatrix
tril(a: BridgeSparseMatrix, k?: number): BridgeSparseMatrix
tril(a: Input, k?: number): number[][] | DenseMatrix | SparseMatrix | BridgeDenseMatrix | BridgeSparseMatrix
```

**See Also:** [`triu`](triu.md)

<!-- END GENERATED -->

Lower triangular part of a matrix, including the k-th diagonal, in the storage of the input.

## Details

- `tril(a, k?)` keeps entry `a[i][j]` when its diagonal index `j - i <= k` and writes a zero elsewhere; `k` defaults to `0`, so the main diagonal and below survive. [`triu`](triu.md) is the mirror with `j - i >= k`.
- A negative `k` removes diagonals nearer the main diagonal: `tril(a, -1)` keeps only what lies strictly below it.
- The result is a new value in the storage of the input: a plain array stays an array, a `DenseMatrix` or `SparseMatrix` of the matrix package maps and returns its own class, and a boxed `matrix()` / `sparse()` value maps in place. A boxed dense input must be two-dimensional; otherwise the call throws `RangeError`.
- Entries outside the kept band become the number `0`. For a sparse input the map writes the zeros into the output structure too, so the shape is unchanged.

## Examples

### Basic Examples

```ts
tril([
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
]); // => [[1,0,0],[4,5,0],[7,8,9]]
tril(
  [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9],
  ],
  1
); // => [[1,2,0],[4,5,6],[7,8,9]]
tril(
  [
    [1, 2, 3],
    [4, 5, 6],
    [7, 8, 9],
  ],
  -1
); // => [[0,0,0],[4,0,0],[7,8,0]]
```

## See Also

[`triu`](triu.md) is the upper mirror with the same `k` convention.
