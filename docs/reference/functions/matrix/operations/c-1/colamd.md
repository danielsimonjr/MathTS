# colamd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-ordering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-ordering.ts)

**Surfaces:** functions export

**Usage**

```ts
colamd(A: SparseMatrixInput): number[]
```

**See Also:** [`colperm`](colperm.md) · [`dissect`](../d/dissect.md) · [`dmperm`](../d/dmperm.md) · [`equilibrate`](../e-f/equilibrate.md) · [`etree`](../e-f/etree.md) · [`isSptriangular`](../g-i/isSptriangular.md) · [`sparseConnectedComponents`](../s-1/sparseConnectedComponents.md) · [`spaugment`](../s-2/spaugment.md)
<!-- END GENERATED -->

Order the columns of a sparse matrix by the approximate minimum-degree heuristic.

## Details

- `colamd(A)` returns a permutation of the columns that keeps fill-in small in a later factorization, computed from the symmetrized adjacency pattern of the nonzero structure.
- Dense rows (more entries than `10·sqrt(n)` or 16, whichever is larger) are ignored when building the adjacency.

## Options

- None.

## Examples

### Basic Examples

```ts
colamd([
  [0, 1, 0],
  [1, 0, 1],
  [0, 1, 0],
]); // => [1, 0, 2]
```

## See Also

[`colperm`](colperm.md) sorts by column counts, and [`symamd`](../s-3/symamd.md) runs the symmetric variant.
