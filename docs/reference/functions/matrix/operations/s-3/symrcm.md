# symrcm

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-ordering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-ordering.ts)

**Surfaces:** functions export

**Usage**

```ts
symrcm(A: SparseMatrixInput): number[]
```

**See Also:** [`colamd`](../c-1/colamd.md) · [`colperm`](../c-1/colperm.md) · [`dissect`](../d/dissect.md) · [`dmperm`](../d/dmperm.md) · [`equilibrate`](../e-f/equilibrate.md) · [`etree`](../e-f/etree.md) · [`isSptriangular`](../g-i/isSptriangular.md) · [`sparseConnectedComponents`](../s-1/sparseConnectedComponents.md)
<!-- END GENERATED -->

Reverse Cuthill-McKee ordering of a symmetric pattern.

## Details

- `symrcm(A)` returns the node permutation of the reverse Cuthill-McKee ordering: a breadth-first walk from pseudo-peripheral seeds keeps each block's bandwidth narrow, which cuts sparse factorization fill.
- The input must be square; disconnected components order independently.

## Options

- None.

## Examples

### Basic Examples

```ts
typeof symrcm([
  [2, 1],
  [1, 3],
]); // => 'object'
```

## See Also

[`symamd`](symamd.md) minimizes degree instead, and [`spbandwidth`](../s-2/spbandwidth.md) measures what the ordering changes.
