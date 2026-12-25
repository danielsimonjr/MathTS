# tobsr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/types/sparse-formats/formats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/types/sparse-formats/formats.ts)

**Surfaces:** functions export

**Usage**

```ts
tobsr(input: SparseMatrixInput, blocksize?: [number, number]): BsrMatrix
```

**See Also:** [`issparse`](issparse.md) · [`isspmatrix`](isspmatrix.md) · [`tocoo`](tocoo.md) · [`tocsc`](tocsc.md) · [`tocsr`](tocsr.md) · [`todia`](todia.md) · [`todok`](todok.md) · [`tolil`](tolil.md)
<!-- END GENERATED -->

Convert a sparse matrix, dense matrix, or 2-D array to Block Sparse Row (BSR) form.

## Details

- Returns a `BsrMatrix` with `format` `'bsr'`, storing dense `R × C` sub-blocks in compressed-row block order.
- The optional `blocksize` `[R, C]` must divide `[rows, cols]`; the default is `[1, 1]`.

## Examples

### Basic Examples

```ts
tobsr([
  [0, 1],
  [2, 0],
]).format; // => 'bsr'
tobsr([
  [0, 1],
  [2, 0],
]).blocksize; // => [1, 1]
```

### Scope

```ts
tobsr(
  [
    [1, 0],
    [0, 1],
  ],
  [1, 1]
).toArray(); // => [[1, 0], [0, 1]]
```

## See Also

[`tocsr`](tocsr.md), [`tocsc`](tocsc.md), [`tocoo`](tocoo.md), [`todok`](todok.md), [`tolil`](tolil.md), and [`todia`](todia.md).
