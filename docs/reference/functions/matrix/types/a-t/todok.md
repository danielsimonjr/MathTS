# todok

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/types/sparse-formats/formats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/types/sparse-formats/formats.ts)

**Surfaces:** functions export

**Usage**

```ts
todok(input: SparseMatrixInput): DokMatrix
```

**See Also:** [`issparse`](issparse.md) · [`isspmatrix`](isspmatrix.md) · [`tobsr`](tobsr.md) · [`tocoo`](tocoo.md) · [`tocsc`](tocsc.md) · [`tocsr`](tocsr.md) · [`todia`](todia.md) · [`tolil`](tolil.md)
<!-- END GENERATED -->

Convert a sparse matrix, dense matrix, or 2-D array to Dictionary-of-Keys (DOK) form.

## Details

- Returns a `DokMatrix` with `format` `'dok'`, backed by a map of `(row, col)` keys to values.
- Supports O(1) element insertion, update, and deletion before converting back to CSR or CSC.

## Examples

### Basic Examples

```ts
todok([
  [0, 1],
  [2, 0],
]).format; // => 'dok'
todok([
  [0, 1],
  [2, 0],
]).nnz; // => 2
```

### Scope

```ts
todok([
  [0, 1],
  [2, 0],
]).get(1, 0); // => 2
todok([
  [0, 1],
  [2, 0],
]).get(0, 0); // => 0
```

## See Also

[`tocsr`](tocsr.md), [`tocsc`](tocsc.md), [`tocoo`](tocoo.md), [`tolil`](tolil.md), [`todia`](todia.md), and [`tobsr`](tobsr.md).
