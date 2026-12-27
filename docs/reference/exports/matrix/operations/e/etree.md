# etree

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-ordering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-ordering.ts)

**Surfaces:** functions export

**Usage**

```ts
etree(A: SparseMatrixInput, mode?: EtreeMode): number[]
```

**See Also:** [`colamd`](../c-1/colamd.md) · [`colperm`](../c-1/colperm.md) · [`dissect`](../d/dissect.md) · [`dmperm`](../d/dmperm.md) · [`equilibrate`](equilibrate.md) · [`isSptriangular`](../i-j/isSptriangular.md) · [`sparseConnectedComponents`](../s-1/sparseConnectedComponents.md) · [`spaugment`](../s-2/spaugment.md)
<!-- END GENERATED -->

Elimination tree of a sparse matrix pattern.

## Details

- `etree(A, mode?)` returns the 0-based parent array of the elimination tree: parent `[i]` is the next column whose factor column reaches row `i`, or `-1` for a root.
- `mode: 'sym'` (default) reads the symmetric pattern of `A`; `mode: 'col'` reads the column pattern of `AᵀA`.

## Options

- `mode` — `'sym'` (default) or `'col'`.

## Examples

### Basic Examples

```ts
etree([
  [2, 1],
  [1, 3],
]); // => [1, -1]
```

## See Also

[`symbfact`](../s-3/symbfact.md) counts the symbolic factor nonzeros on this tree, and [`dissect`](../d/dissect.md) orders the columns instead.
