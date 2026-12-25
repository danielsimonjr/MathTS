# issparse

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/types/sparse-formats/formats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/types/sparse-formats/formats.ts)

**Surfaces:** functions export

**Usage**

```ts
issparse(value: unknown): value is AnySparseMatrix
```

**See Also:** [`isspmatrix`](isspmatrix.md) · [`tobsr`](tobsr.md) · [`tocoo`](tocoo.md) · [`tocsc`](tocsc.md) · [`tocsr`](tocsr.md) · [`todia`](todia.md) · [`todok`](todok.md) · [`tolil`](tolil.md)
<!-- END GENERATED -->

SciPy `issparse` parity: reports whether a value is any MathTS sparse matrix.

## Details

- Returns `true` for `SparseMatrix`, `CsrMatrix`, `CscMatrix`, `CooMatrix`, `DokMatrix`, `LilMatrix`, `DiaMatrix`, and `BsrMatrix`.
- Returns `false` for a `DenseMatrix` and for a plain nested array; it checks the type, not the contents.

## Examples

### Basic Examples

```ts
issparse(
  tocsr([
    [0, 1],
    [0, 0],
  ])
); // => true
issparse([
  [0, 1],
  [0, 0],
]); // => false
```

### Scope

```ts
issparse(new DenseMatrix(2, 2)); // => false
issparse(new CooMatrix(2, 2, [0], [1], [3])); // => true
```

## See Also

[`isspmatrix`](isspmatrix.md), [`tocsr`](tocsr.md), and [`tocsc`](tocsc.md).
