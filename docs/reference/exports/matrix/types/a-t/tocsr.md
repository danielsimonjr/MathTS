# tocsr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/types/sparse-formats/formats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/types/sparse-formats/formats.ts)

**Surfaces:** functions export

**Usage**

```ts
tocsr(input: SparseMatrixInput): CsrMatrix
```

**See Also:** [`issparse`](issparse.md) · [`isspmatrix`](isspmatrix.md) · [`tobsr`](tobsr.md) · [`tocoo`](tocoo.md) · [`tocsc`](tocsc.md) · [`todia`](todia.md) · [`todok`](todok.md) · [`tolil`](tolil.md)
<!-- END GENERATED -->

Convert a sparse matrix, dense matrix, or 2-D array to Compressed Sparse Row (CSR).

## Details

- Accepts any sparse format class, a `DenseMatrix`, or a nested `number[][]`.
- Returns a `CsrMatrix` (also a `SparseMatrix`) with `format` `'csr'`; explicit zeros are dropped.

## Examples

### Basic Examples

```ts
tocsr([
  [0, 1],
  [2, 0],
]).format; // => 'csr'
tocsr([
  [0, 1],
  [2, 0],
]).toArray(); // => [[0, 1], [2, 0]]
```

### Scope

```ts
tocsr(
  todia([
    [4, 0],
    [0, 3],
  ])
).toArray(); // => [[4, 0], [0, 3]]
```

### Properties and Relations

An empty row and a column of zeros still contribute to the shape when changing sparse formats.

```ts
const rows = tocsr([
  [0, 7, 0],
  [0, 0, 0],
]);
tocsc(rows).toArray(); // => [[0, 7, 0], [0, 0, 0]]
```

## See Also

[`tocsc`](tocsc.md), [`tocoo`](tocoo.md), [`todok`](todok.md), [`tolil`](tolil.md), [`todia`](todia.md), and [`tobsr`](tobsr.md).
