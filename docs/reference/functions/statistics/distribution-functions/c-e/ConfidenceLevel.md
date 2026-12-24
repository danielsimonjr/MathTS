# ConfidenceLevel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-functions/fit-generic.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-functions/fit-generic.ts)

**Surfaces:** functions export

**Usage**

```ts
ConfidenceLevel(level?: number): ConfidenceLevelSpec
```

**See Also:** [`AlternativeHypothesis`](../a-b/AlternativeHypothesis.md) · [`BarlowProschanImportance`](../a-b/BarlowProschanImportance.md) · [`ConfidenceTransform`](ConfidenceTransform.md) · [`fit`](../f-k/fit.md) · [`rvAbs`](../r-w/rvAbs.md) · [`statsAbs`](../r-w/statsAbs.md)
<!-- END GENERATED -->

Normalize a confidence level into a structured descriptor (Wolfram `ConfidenceLevel` parity).

## Details

- Returns `{ level, alpha, zCritical }` with `alpha = 1 − level` and the two-sided normal critical value.
- The level must be strictly between 0 and 1.

## Examples

### Basic Examples

```ts
ConfidenceLevel(0.95).zCritical; // => 1.9599639845400538
ConfidenceLevel(0.95).alpha; // => 0.05
```

## See Also

[`ConfidenceTransform`](ConfidenceTransform.md) and [`normalQuantile`](../n-q/normalQuantile.md).
