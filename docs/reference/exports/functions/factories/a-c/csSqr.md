# csSqr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-04.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-04.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
csSqr(order: number, a: SparseMatrixData, qr: boolean): SymbolicAnalysis | null
```

**See Also:** [`concat`](concat.md) · [`csAmd`](csAmd.md) · [`csCounts`](csCounts.md) · [`csSymperm`](csSymperm.md) · [`inv`](../i-l/inv.md) · [`isInteger`](../i-l/isInteger.md) · [`lsolve`](../i-l/lsolve.md) · [`lsolveAll`](../i-l/lsolveAll.md)
<!-- END GENERATED -->

Symbolic ordering and analysis for a sparse LU, Cholesky or QR factorization (the CSparse port `cs_sqr`).

## Details

- `csSqr(order, a, qr)` runs the [`csAmd`](csAmd.md) fill-reducing ordering over the CSC data and, for `qr = true`, adds the elimination tree, the postorder, the column counts and the row bookkeeping of the QR analysis; for `qr = false` it only fills the estimated `lnz`/`unz` nonzero counts that the LU step reads.
- The result is the symbolic analysis object (`q`, and for QR `parent`, `cp`, `pinv`, `leftmost`, `lnz`, `unz`) or `null`, which happens when a non-zero `order` could not be ordered.
- `order` 0 keeps the natural order (the `q` of the result is `null`), and an order above 3 returns `null` through the ordering gate.

## Examples

### Basic Examples

The natural-order LU analysis of a one-by-one matrix:

```ts
csSqr(0, { _size: [1, 1], _index: [0], _ptr: [0, 1], _values: [4] }, false); // => { "q": null, "unz": 5, "lnz": 5 }
```

An order above 3 is refused:

```ts
csSqr(4, { _size: [1, 1], _index: [0], _ptr: [0, 1], _values: [4] }, false); // => null
```

## See Also

[`csAmd`](csAmd.md) is the ordering inside this analysis, and [`slu`](../s-t/slu.md) is the assembled decomposition that pairs it with the numeric step.
