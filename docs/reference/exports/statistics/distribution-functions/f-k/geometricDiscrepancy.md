# geometricDiscrepancy

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/qmc-discrepancy.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/qmc-discrepancy.ts)

**Surfaces:** functions export

**Usage**

```ts
geometricDiscrepancy(sample: readonly (readonly number[])[], options?: GeometricDiscrepancyOptions): number
```

**See Also:** [`discrepancy`](../c-e/discrepancy.md) · [`scale`](../r-w/scale.md) · [`updateDiscrepancy`](../r-w/updateDiscrepancy.md)
<!-- END GENERATED -->

Geometric discrepancy of a point set (`scipy.stats.qmc.geometric_discrepancy` parity).

## Details

- Criterion: `'mindist'` (the smallest pairwise distance, default) or `'mst'` (the mean minimum-spanning-tree edge length).
- The metric is `'euclidean'` (default), `'cityblock'`, `'chebyshev'`, `'sqeuclidean'`, or a custom `(u, v) => number`.

## Examples

### Basic Examples

```ts
geometricDiscrepancy([
  [0, 0],
  [1, 1],
  [0.2, 0.8],
]); // => 0.8246211251235323
```

## See Also

[`discrepancy`](../c-e/discrepancy.md) measures uniformity by cell counts instead.
