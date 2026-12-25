# symbfact

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-ordering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-ordering.ts)

**Surfaces:** functions export

**Usage**

```ts
symbfact(A: SparseMatrixInput, mode?: EtreeMode): SymbfactResult
```

**See Also:** [`colamd`](../c-1/colamd.md) · [`colperm`](../c-1/colperm.md) · [`dissect`](../d/dissect.md) · [`dmperm`](../d/dmperm.md) · [`equilibrate`](../e-f/equilibrate.md) · [`etree`](../e-f/etree.md) · [`isSptriangular`](../g-i/isSptriangular.md) · [`sparseConnectedComponents`](../s-1/sparseConnectedComponents.md)
<!-- END GENERATED -->

Symbolic Cholesky factorization of a sparse pattern.

## Details

- `symbfact(A, mode?)` walks the elimination tree of the pattern (symmetric `A + Aᵀ` by default, or `AᵀA` with `mode: 'col'`) and returns `{ count, height, parent, post, L }`: per-column nonzero counts, the tree height, the 0-based parents (`-1` roots), the postorder, and the unit `L` pattern of the symbolic factor.

## Options

- `mode` — `'sym'` (default) or `'col'`.

## Examples

### Basic Examples

```ts
typeof symbfact([
  [2, 1],
  [1, 3],
]).L; // => 'object'
```

## See Also

[`etree`](../e-f/etree.md) gives just the parents, and [`splu`](../s-2/splu.md)-style factors drop fill where this predicts it.
