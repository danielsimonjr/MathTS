# unmesh

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-ordering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-ordering.ts)

**Surfaces:** functions export

**Usage**

```ts
unmesh(edges: ReadonlyArray<readonly [number, number]> | SparseMatrixInput, numNodes?: number): UnmeshResult
```

**See Also:** [`colamd`](../c-1/colamd.md) · [`colperm`](../c-1/colperm.md) · [`dissect`](../d/dissect.md) · [`dmperm`](../d/dmperm.md) · [`equilibrate`](../e-f/equilibrate.md) · [`etree`](../e-f/etree.md) · [`isSptriangular`](../g-i/isSptriangular.md) · [`sparseConnectedComponents`](../s-1/sparseConnectedComponents.md)
<!-- END GENERATED -->

Oriented edge-node incidence structure of a mesh.

## Details

- `unmesh(...)` — read the source for the accepted input forms; the result carries `{ L, M }`, with `M` the oriented edge-node incidence matrix (one row per edge) and `L = Mᵀ·M` the symmetric graph Laplacian, both sparse.

## Options

- None.

## Examples

### Basic Examples

```ts
typeof unmesh([
  [1, 2],
  [2, 3],
]); // => 'object'
```

## See Also

[`sparseConnectedComponents`](../s-1/sparseConnectedComponents.md) reads the same adjacency pattern, and [`dissect`](../d/dissect.md) orders its nodes for factorization.
