# tocoo

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/types/sparse-formats/formats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/types/sparse-formats/formats.ts)

**Surfaces:** functions export

**Usage**

```ts
tocoo(input: SparseMatrixInput): CooMatrix
```

**See Also:** [`issparse`](issparse.md) · [`isspmatrix`](isspmatrix.md) · [`tobsr`](tobsr.md) · [`tocsc`](tocsc.md) · [`tocsr`](tocsr.md) · [`todia`](todia.md) · [`todok`](todok.md) · [`tolil`](tolil.md)
<!-- END GENERATED -->

Convert a sparse matrix, dense matrix, or 2-D array to Coordinate (COO) triplet form.

## Details

- Returns a `CooMatrix` with `format` `'coo'` and parallel `row`, `col`, `data` arrays.
- Conversion passes through CSR, so duplicate coordinates are summed and stored sorted.

## Examples

### Basic Examples

```ts
tocoo([
  [0, 1],
  [2, 0],
]).format; // => 'coo'
Array.from(
  tocoo([
    [0, 1],
    [2, 0],
  ]).data
); // => [1, 2]
```

### Scope

```ts
Array.from(
  tocoo([
    [0, 1],
    [2, 0],
  ]).row
); // => [0, 1]
Array.from(
  tocoo([
    [0, 1],
    [2, 0],
  ]).col
); // => [1, 0]
```

## See Also

[`tocsr`](tocsr.md), [`tocsc`](tocsc.md), [`todok`](todok.md), [`tolil`](tolil.md), [`todia`](todia.md), and [`tobsr`](tobsr.md).
