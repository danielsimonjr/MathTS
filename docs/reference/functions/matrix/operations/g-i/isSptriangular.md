# isSptriangular

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-ordering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-ordering.ts)

**Surfaces:** functions export

**Usage**

```ts
isSptriangular(A: SparseMatrixInput): IsSptriangularResult
```

**See Also:** [`colamd`](../c-1/colamd.md) · [`colperm`](../c-1/colperm.md) · [`dissect`](../d/dissect.md) · [`dmperm`](../d/dmperm.md) · [`equilibrate`](../e-f/equilibrate.md) · [`etree`](../e-f/etree.md) · [`sparseConnectedComponents`](../s-1/sparseConnectedComponents.md) · [`spaugment`](../s-2/spaugment.md)
<!-- END GENERATED -->

Test whether a sparse matrix's stored pattern is triangular.

## Details

- `isSptriangular(A)` reads only the stored structure (no densification): `true` when no stored entry sits strictly below the diagonal (upper) or strictly above it (lower).

## Options

- None.

## Examples

### Basic Examples

```ts
isSptriangular([
  [1, 2],
  [0, 3],
]).upper; // => true
```

## See Also

[`splu`](../s-2/splu.md) needs triangularity for its cheap path, and [`spbandwidth`](../s-2/spbandwidth.md) measures the band instead.
