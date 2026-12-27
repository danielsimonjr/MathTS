# csAmd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-04.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-04.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
csAmd(order: number, a: SparseMatrixData | null): number[] | null
```

**See Also:** [`concat`](concat.md) · [`csCounts`](csCounts.md) · [`csSqr`](csSqr.md) · [`csSymperm`](csSymperm.md) · [`inv`](../i-l/inv.md) · [`isInteger`](../i-l/isInteger.md) · [`lsolve`](../i-l/lsolve.md) · [`lsolveAll`](../i-l/lsolveAll.md)
<!-- END GENERATED -->

Approximate minimum degree ordering of a sparse matrix (the CSparse port `cs_amd`).

## Details

- Given an ordering request `order` (1: Cholesky, 2: LU, 3: QR) and the compressed-column (CSC) data of a sparse matrix, the function computes a permutation that reduces fill in the factorization of `P·A·P'`; it returns the permutation as an array of column indices, or `null` when `order` is 0 or above 3, or when the matrix data is `null`.
- The input is the CSC triple `_size`, `_values`, `_index`, `_ptr` (a boxed `SparseMatrix` carries those fields as-is). Rows or columns dense beyond the limit `max(16, 10·sqrt(n))` are dropped during the analysis, which is the rule the reference CSparse applies.
- In this package the function is the ordering step of [`slu`](../s-t/slu.md); the `slu` call assembles the ordering, the numeric factorization and the permutation bookkeeping for you.

## Examples

### Basic Examples

The refusals of the gate:

```ts
csAmd(0, null); // => null
csAmd(1, null); // => null
```

## See Also

[`csSqr`](csSqr.md) turns an ordering into the symbolic analysis, and [`slu`](../s-t/slu.md) is the assembled LU decomposition that consumes both.
