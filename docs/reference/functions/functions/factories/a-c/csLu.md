# csLu

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-13.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-13.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
csLu(m: SparseMatrixData | null, s: SymbolicAnalysis | null, tol: number): LuResult | null
```

**See Also:** [`column`](column.md) · [`cross`](cross.md) · [`csChol`](csChol.md) · [`csSpsolve`](csSpsolve.md) · [`diff`](../d-h/diff.md) · [`freqz`](../d-h/freqz.md) · [`indexFn`](../i-l/indexFn.md) · [`intersect`](../i-l/intersect.md)
<!-- END GENERATED -->

Numeric LU factorization of a sparse matrix with partial pivoting (the CSparse port `cs_lu`).

## Details

- Given CSC matrix data, the symbolic analysis and a pivoting threshold `tol` relative to the largest entry of the column, the function computes the `L` and `U` factors, the row permutation `pinv` and the completion marker of the factorization; it returns `null` when a required argument is `null`.
- A `tol` of `0` keeps the diagonal pivot whenever it is non-zero, and `1` always takes the largest entry of the column; values in between interpolate the two rules.
- This function is the numeric core of [`slu`](../s-t/slu.md), which adds the ordering ([`csAmd`](csAmd.md)) and the symbolic analysis ([`csSqr`](csSqr.md)) and returns the boxed sparse factors.

## Examples

### Basic Examples

The `null` gate:

```ts
csLu(null, null, 1); // => null
```

## See Also

[`csAmd`](csAmd.md) and [`csSqr`](csSqr.md) produce the ordering and the analysis, and [`slu`](../s-t/slu.md) is the public LU end point.
