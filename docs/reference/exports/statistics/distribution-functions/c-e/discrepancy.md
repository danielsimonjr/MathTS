# discrepancy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/qmc-discrepancy.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/qmc-discrepancy.ts)

**Surfaces:** functions export

**Usage**

```ts
discrepancy(sample: readonly (readonly number[])[], options?: DiscrepancyOptions): number
```

**See Also:** [`geometricDiscrepancy`](../f-k/geometricDiscrepancy.md) · [`scale`](../r-w/scale.md) · [`updateDiscrepancy`](../r-w/updateDiscrepancy.md)
<!-- END GENERATED -->

Discrepancy of a 2-D point set (`scipy.stats.qmc.discrepancy` parity).

## Details

- Measures how far a `[0, 1]^d` point set is from uniform; lower is more uniform.
- Methods: `'CD'` (centered, default), `'WD'` (wrap-around), `'MD'` (mixture), and `'L2-star'`. `{ workers }` is accepted for SciPy API compatibility.
- `{ iterative: true }` computes the value for an upcoming incremental update through [`updateDiscrepancy`](../r-w/updateDiscrepancy.md).

## Examples

### Basic Examples

```ts
discrepancy([
  [0.25, 0.25],
  [0.75, 0.75],
]); // => 0.06228298611111094
```

## See Also

[`updateDiscrepancy`](../r-w/updateDiscrepancy.md).
