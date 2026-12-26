# sprank

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-ordering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-ordering.ts)

**Surfaces:** functions export

**Usage**

```ts
sprank(A: SparseMatrixInput): number
```

**See Also:** [`colamd`](../c-1/colamd.md) · [`colperm`](../c-1/colperm.md) · [`dissect`](../d/dissect.md) · [`dmperm`](../d/dmperm.md) · [`equilibrate`](../e/equilibrate.md) · [`etree`](../e/etree.md) · [`isSptriangular`](../i-j/isSptriangular.md) · [`sparseConnectedComponents`](../s-1/sparseConnectedComponents.md)
<!-- END GENERATED -->

Structural rank of a sparse pattern.

## Details

- `sprank(A)` returns the size of the maximum bipartite matching of the nonzero pattern (the Hopcroft-Karp count) — how many rows can pair distinct columns structurally, independent of the values.

## Options

- None.

## Examples

### Basic Examples

```ts
sprank([
  [1, 2],
  [3, 4],
]); // => 2
```

## See Also

[`dmperm`](../d/dmperm.md) exposes the matching itself, and [`rank`](../../../functions/typed/r-1/rank.md)-style numeric ranks come from SVD.
