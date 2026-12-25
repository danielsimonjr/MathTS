# dissect

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-ordering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-ordering.ts)

**Surfaces:** functions export

**Usage**

```ts
dissect(A: SparseMatrixInput): number[]
```

**See Also:** [`colamd`](../c-1/colamd.md) · [`colperm`](../c-1/colperm.md) · [`dmperm`](dmperm.md) · [`equilibrate`](../e-f/equilibrate.md) · [`etree`](../e-f/etree.md) · [`isSptriangular`](../g-i/isSptriangular.md) · [`sparseConnectedComponents`](../s-1/sparseConnectedComponents.md) · [`spaugment`](../s-2/spaugment.md)
<!-- END GENERATED -->

Nested-dissection ordering of a symmetric sparse pattern.

## Details

- `dissect(A)` returns the column permutation of the nested-dissection ordering: it recursively splits the adjacency graph of `A` with separators, orders the leaves first, and puts each separator last, which keeps fill-in small for a later sparse factorization.
- The input is a sparse or dense pattern; the permutation is an integer list.

## Options

- None.

## Examples

### Basic Examples

```ts
typeof dissect([
  [1, 1],
  [1, 1],
]); // => 'object'
```

## See Also

[`symrcm`](../s-3/symrcm.md) runs the reverse Cuthill-McKee ordering, and [`etree`](../e-f/etree.md) builds the elimination tree.
