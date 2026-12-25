# spaugment

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-ordering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-ordering.ts)

**Surfaces:** functions export

**Usage**

```ts
spaugment(A: SparseMatrixInput, c?: number): SparseMatrix
```

**See Also:** [`colamd`](../c-1/colamd.md) · [`colperm`](../c-1/colperm.md) · [`dissect`](../d/dissect.md) · [`dmperm`](../d/dmperm.md) · [`equilibrate`](../e-f/equilibrate.md) · [`etree`](../e-f/etree.md) · [`isSptriangular`](../g-i/isSptriangular.md) · [`sparseConnectedComponents`](../s-1/sparseConnectedComponents.md)
<!-- END GENERATED -->

Build the `[c·I, A; Aᵀ, 0]` augmented block matrix.

## Details

- `spaugment(A, c?)` returns the square sparse form `[c·I  A; Aᵀ  0]` used for least-squares solves through the normal equations; `c` defaults to `max|A|/1000` (or `1` for a zero matrix) and a non-numeric `c` throws.

## Options

- `c` — the scaling constant.

## Examples

### Basic Examples

```ts
spaugment([[2]], 1).toArray(); // => [[1, 2], [2, 0]]
```

## See Also

[`lstsq`](../j-l/lstsq.md) solves the same problem directly, and [`splu`](splu.md) factors the augmented form.
