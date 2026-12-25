# csChol

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-13.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-13.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
csChol(m: SparseMatrixData | null, s: SymbolicAnalysis): CholResult | null
```

**See Also:** [`column`](column.md) · [`cross`](cross.md) · [`csLu`](csLu.md) · [`csSpsolve`](csSpsolve.md) · [`diff`](../d-h/diff.md) · [`freqz`](../d-h/freqz.md) · [`indexFn`](../i-l/indexFn.md) · [`intersect`](../i-l/intersect.md)
<!-- END GENERATED -->

Numeric Cholesky factorization of a sparse matrix (the CSparse port `cs_chol`).

## Details

- Given CSC matrix data and the symbolic analysis (the elimination tree `parent`, column counts `cp` and optional permutation `pinv`), the function computes `L` (and the permutation matrix `P` when the analysis carries a pinv) so that `L·L' = P·A·P'`; it returns `{ L, P? }`, or `null` when the matrix data is `null`.
- Only the **upper triangular part** of the input is read. A permutation in the analysis symmetrizes the input through [`csSymperm`](csSymperm.md) first, and the injected `conj`, `re` and `im` keep a complex sparse matrix factoring without a separate path.
- In this package the numeric factorization is exercised by [`schur`](../s-t/schur.md), which assembles the symbolic and numeric steps for you.

## Examples

### Basic Examples

The `null` gate:

```ts
csChol(null, { parent: [0], cp: [0] }); // => null
```

## See Also

[`csSqr`](csSqr.md) produces the symbolic analysis this function consumes, and [`slu`](../s-t/slu.md) is the assembled LU path the package exercises end to end.
