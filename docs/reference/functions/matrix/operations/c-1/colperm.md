# colperm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-ordering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-ordering.ts)

**Surfaces:** functions export

**Usage**

```ts
colperm(A: SparseMatrixInput): number[]
```

**See Also:** [`colamd`](colamd.md) · [`dissect`](../d/dissect.md) · [`dmperm`](../d/dmperm.md) · [`equilibrate`](../e-f/equilibrate.md) · [`etree`](../e-f/etree.md) · [`isSptriangular`](../g-i/isSptriangular.md) · [`sparseConnectedComponents`](../s-1/sparseConnectedComponents.md) · [`spaugment`](../s-2/spaugment.md)
<!-- END GENERATED -->

Sort the columns of a sparse matrix by nonzero counts.

## Details

- `colperm(A)` returns the column indices ordered by increasing count of stored nonzeros, ties broken by ascending column index.

## Options

- None.

## Examples

### Basic Examples

```ts
colperm([
  [1, 0, 2],
  [1, 0, 2],
  [1, 0, 2],
]); // => [1, 0, 2]
```

## See Also

[`colamd`](colamd.md) minimizes expected fill-in, and [`dmperm`](../d/dmperm.md) finds a block triangular form.
