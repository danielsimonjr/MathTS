# csCounts

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-04.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-04.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
csCounts(a: SparseMatrixData | null, parent: number[] | null, post: number[] | null, ata: boolean): number[] | null
```

**See Also:** [`concat`](concat.md) · [`csAmd`](csAmd.md) · [`csSqr`](csSqr.md) · [`csSymperm`](csSymperm.md) · [`inv`](../i-l/inv.md) · [`isInteger`](../i-l/isInteger.md) · [`lsolve`](../i-l/lsolve.md) · [`lsolveAll`](../i-l/lsolveAll.md)
<!-- END GENERATED -->

Column counts of the symbolic factor of a sparse matrix (the CSparse port `cs_counts`).

## Details

- `csCounts(a, parent, post, ata)` counts, per column, the nonzeros of the symbolic factor: with `ata = false` those of `A` itself, with `ata = true` those of `A·A'` (the QR path). The `parent` and `post` arrays come from the elimination-tree and postorder steps, and a `null` argument pair returns `null`.
- The result is one integer per column; the symbolic analysis turns the counts into the `cp` arrays that the numeric factorizations read.
- The function is one step of the [`csSqr`](csSqr.md) analysis; a caller that wants the analysis already assembled calls `csSqr` instead.

## Examples

### Basic Examples

The `null` gate:

```ts
csCounts(null, null, null, false); // => null
```

## See Also

[`csSqr`](csSqr.md) assembles this count into the full symbolic analysis, and [`slu`](../s-t/slu.md) consumes the analysis for the LU factorization.
