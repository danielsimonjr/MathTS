# symamd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-ordering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-ordering.ts)

**Surfaces:** functions export

**Usage**

```ts
symamd(A: SparseMatrixInput): number[]
```

**See Also:** [`colamd`](../c-1/colamd.md) · [`colperm`](../c-1/colperm.md) · [`dissect`](../d/dissect.md) · [`dmperm`](../d/dmperm.md) · [`equilibrate`](../e-f/equilibrate.md) · [`etree`](../e-f/etree.md) · [`isSptriangular`](../g-i/isSptriangular.md) · [`sparseConnectedComponents`](../s-1/sparseConnectedComponents.md)
<!-- END GENERATED -->

Symmetric approximate minimum-degree ordering.

## Details

- `symamd(A)` returns the column permutation for a symmetric factorization, from the minimum-degree heuristic on the symmetrized adjacency of the square pattern `A`.

## Options

- None.

## Examples

### Basic Examples

```ts
typeof symamd([
  [2, 1],
  [1, 3],
]); // => 'object'
```

## See Also

[`colamd`](../c-1/colamd.md) is the unsymmetric variant, and [`symbfact`](symbfact.md) predicts the factor nonzeros.
