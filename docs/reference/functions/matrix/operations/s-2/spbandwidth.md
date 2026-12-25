# spbandwidth

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-ordering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-ordering.ts)

**Surfaces:** functions export

**Usage**

```ts
spbandwidth(A: SparseMatrixInput): SpbandwidthResult
```

**See Also:** [`colamd`](../c-1/colamd.md) · [`colperm`](../c-1/colperm.md) · [`dissect`](../d/dissect.md) · [`dmperm`](../d/dmperm.md) · [`equilibrate`](../e-f/equilibrate.md) · [`etree`](../e-f/etree.md) · [`isSptriangular`](../g-i/isSptriangular.md) · [`sparseConnectedComponents`](../s-1/sparseConnectedComponents.md)
<!-- END GENERATED -->

Lower and upper half-bandwidth of a sparse matrix's stored structure.

## Details

- `spbandwidth(A)` returns `{ lower, upper }` from the stored nonzeros: `lower` the largest `i - j` and `upper` the largest `j - i`; stored zeros skip out.

## Options

- None.

## Examples

### Basic Examples

```ts
spbandwidth([
  [1, 0, 0],
  [2, 1, 0],
  [0, 3, 1],
]); // => { lower: 1, upper: 0 }
```

## See Also

[`bandwidth`](../a-b/bandwidth.md) takes the dense route, and [`isSptriangular`](../g-i/isSptriangular.md) checks one corner.
