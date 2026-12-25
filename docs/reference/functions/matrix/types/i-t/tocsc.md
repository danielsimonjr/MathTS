# tocsc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/types/sparse-formats/formats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/types/sparse-formats/formats.ts)

**Surfaces:** functions export

**Usage**

```ts
tocsc(input: SparseMatrixInput): CscMatrix
```

**See Also:** [`issparse`](issparse.md) · [`isspmatrix`](isspmatrix.md) · [`tobsr`](tobsr.md) · [`tocoo`](tocoo.md) · [`tocsr`](tocsr.md) · [`todia`](todia.md) · [`todok`](todok.md) · [`tolil`](tolil.md)
<!-- END GENERATED -->

Convert a sparse matrix, dense matrix, or 2-D array to Compressed Sparse Column (CSC).

## Details

- Accepts any sparse format class, a `DenseMatrix`, or a nested `number[][]`.
- Returns a `CscMatrix` with `format` `'csc'`; non-zeros are stored column-by-column in `data`, `indices`, and `indptr`.

## Examples

### Basic Examples

```ts
tocsc([
  [0, 1],
  [2, 0],
]).format; // => 'csc'
tocsc([
  [0, 1],
  [2, 0],
]).toArray(); // => [[0, 1], [2, 0]]
```

## See Also

[`tocsr`](tocsr.md), [`tocoo`](tocoo.md), [`todok`](todok.md), [`tolil`](tolil.md), [`todia`](todia.md), and [`tobsr`](tobsr.md).
