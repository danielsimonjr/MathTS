# isspmatrix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/types/sparse-formats/formats.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/types/sparse-formats/formats.ts)

**Surfaces:** functions export

**Usage**

```ts
isspmatrix(value: unknown): value is AnySparseMatrix
```

**See Also:** [`issparse`](issparse.md) · [`tobsr`](tobsr.md) · [`tocoo`](tocoo.md) · [`tocsc`](tocsc.md) · [`tocsr`](tocsr.md) · [`todia`](todia.md) · [`todok`](todok.md) · [`tolil`](tolil.md)
<!-- END GENERATED -->

Alias of `issparse` (SciPy `isspmatrix`); the same predicate under a second name.

## Details

- Returns the same value as `issparse` for every input.
- Kept for SciPy API parity; prefer `issparse` in new code.

## Examples

### Basic Examples

```ts
isspmatrix(
  tocsc([
    [0, 1],
    [0, 0],
  ])
); // => true
isspmatrix([
  [1, 0],
  [0, 1],
]); // => false
```

## See Also

[`issparse`](issparse.md).
