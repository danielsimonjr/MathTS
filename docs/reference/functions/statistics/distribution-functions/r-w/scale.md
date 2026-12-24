# scale

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/qmc-discrepancy.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/qmc-discrepancy.ts)

**Surfaces:** functions export

**Usage**

```ts
scale(sample: readonly (readonly number[])[], lBounds: number | readonly number[], uBounds: number | readonly number[], options?: ScaleOptions): number[][]
```

**See Also:** [`discrepancy`](../c-e/discrepancy.md) · [`geometricDiscrepancy`](../f-k/geometricDiscrepancy.md) · [`updateDiscrepancy`](updateDiscrepancy.md)
<!-- END GENERATED -->

Affine map between `[0, 1]^d` and `[lBounds, uBounds]` (`scipy.stats.qmc.scale` parity).

## Details

- Maps `sample` forward by default; `{ reverse: true }` maps from the bounds back to the unit hypercube.
- Bounds accept scalars or per-dimension vectors; the sample must be a rectangular finite 2-D array.

## Examples

### Basic Examples

```ts
scale([[0.2, 0.3]], 2, 3, 4, 5); // => [[2.2, 2.3]]
```

## See Also

[`discrepancy`](../c-e/discrepancy.md) expects the unit-hypercube output.
