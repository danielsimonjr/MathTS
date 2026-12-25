# equilibrate

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-matrix`](https://www.npmjs.com/package/@danielsimonjr/mathts-matrix)

**Source:** [`matrix/src/operations/sparse-linalg/sparse-ordering.ts`](https://github.com/danielsimonjr/MathTS/blob/main/matrix/src/operations/sparse-linalg/sparse-ordering.ts)

**Surfaces:** functions export

**Usage**

```ts
equilibrate(A: SparseMatrixInput): EquilibrateResult
```

**See Also:** [`colamd`](../c-1/colamd.md) · [`colperm`](../c-1/colperm.md) · [`dissect`](../d/dissect.md) · [`dmperm`](../d/dmperm.md) · [`etree`](etree.md) · [`isSptriangular`](../g-i/isSptriangular.md) · [`sparseConnectedComponents`](../s-1/sparseConnectedComponents.md) · [`spaugment`](../s-2/spaugment.md)
<!-- END GENERATED -->

Permute and scale a square sparse matrix toward a well-conditioned form.

## Details

- `equilibrate(A)` computes the MC64-style equilibrium: row permutation `p`, positive row scalings `r`, and column scalings `c` maximizing the smallest `|A[p[i]][j]·r[i]·c[j]|` on the diagonal (the product form).
- Returns `{ p, r, c, P, R, C }` with `P`, `R`, `C` the matching sparse permutation and diagonal scaling matrices, so `R·P·A·C` carries near-unit diagonal entries.

## Examples

### Basic Examples

```ts
const r = equilibrate([
  [2, 1],
  [3, 4],
]);
typeof r.R; // => 'object'
```

## See Also

[`balance`](../a-b/balance.md) and [`matrixBalance`](../m-n/matrixBalance.md) scale dense matrices, and [`splu`](../s-2/splu.md) accepts a permutation from this routine.
