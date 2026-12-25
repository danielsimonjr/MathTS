# todia

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/types/sparse-formats/formats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/types/sparse-formats/formats.ts)

**Surfaces:** functions export

**Usage**

```ts
todia(input: SparseMatrixInput): DiaMatrix
```

**See Also:** [`issparse`](issparse.md) · [`isspmatrix`](isspmatrix.md) · [`tobsr`](tobsr.md) · [`tocoo`](tocoo.md) · [`tocsc`](tocsc.md) · [`tocsr`](tocsr.md) · [`todok`](todok.md) · [`tolil`](tolil.md)
<!-- END GENERATED -->

Convert a sparse matrix, dense matrix, or 2-D array to Diagonal (DIA) form.

## Details

- Returns a `DiaMatrix` with `format` `'dia'` and SciPy's column-aligned convention.
- Each diagonal `k` (`0` main, `>0` superdiagonal, `<0` subdiagonal) is stored as one row in `data`, with its offset in `offsets`.

## Examples

### Basic Examples

```ts
todia([
  [4, 0],
  [0, 3],
]).format; // => 'dia'
Array.from(
  todia([
    [4, 0],
    [0, 3],
  ]).offsets
); // => [0]
```

### Scope

```ts
todia([
  [4, 0],
  [0, 3],
]).data.map((a) => Array.from(a)); // => [[4, 3]]
```

## See Also

[`tocsr`](tocsr.md), [`tocsc`](tocsc.md), [`tocoo`](tocoo.md), [`todok`](todok.md), [`tolil`](tolil.md), and [`tobsr`](tobsr.md).
