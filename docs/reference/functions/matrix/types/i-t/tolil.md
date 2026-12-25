# tolil

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/types/sparse-formats/formats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/types/sparse-formats/formats.ts)

**Surfaces:** functions export

**Usage**

```ts
tolil(input: SparseMatrixInput): LilMatrix
```

**See Also:** [`issparse`](issparse.md) · [`isspmatrix`](isspmatrix.md) · [`tobsr`](tobsr.md) · [`tocoo`](tocoo.md) · [`tocsc`](tocsc.md) · [`tocsr`](tocsr.md) · [`todia`](todia.md) · [`todok`](todok.md)
<!-- END GENERATED -->

Convert a sparse matrix, dense matrix, or 2-D array to List-of-Lists (LIL) form.

## Details

- Returns a `LilMatrix` with `format` `'lil'`, storing sorted per-row column indices in `rowCols` and matching values in `rowData`.
- Suited to incremental row-oriented assembly and slicing before conversion to CSR or CSC.

## Examples

### Basic Examples

```ts
tolil([
  [0, 1],
  [2, 0],
]).format; // => 'lil'
tolil([
  [0, 1],
  [2, 0],
]).rowCols; // => [[1], [0]]
```

### Scope

```ts
tolil([
  [0, 1],
  [2, 0],
]).toArray(); // => [[0, 1], [2, 0]]
```

## See Also

[`tocsr`](tocsr.md), [`tocsc`](tocsc.md), [`tocoo`](tocoo.md), [`todok`](todok.md), [`todia`](todia.md), and [`tobsr`](tobsr.md).
