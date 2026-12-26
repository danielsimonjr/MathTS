# blendNumber

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/quantile-numpy-methods.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/quantile-numpy-methods.ts)

**Surfaces:** package root

**Usage**

```ts
blendNumber(left: number, right: number, gamma: number): number
```

**See Also:** [`assertNumpyQuantileMethod`](assertNumpyQuantileMethod.md) · [`assertQuantileParams`](assertQuantileParams.md) · [`harrellDavisQuantile`](harrellDavisQuantile.md) · [`orderStatistics`](orderStatistics.md) · [`parseQuantileThirdArg`](parseQuantileThirdArg.md) · [`quantileOfSorted`](quantileOfSorted.md) · [`quantileOfUnsorted`](quantileOfUnsorted.md) · [`quantilePlan`](quantilePlan.md)
<!-- END GENERATED -->

Blends two neighbouring observations at the weight a quantile plan gives, keeping NumPy's `_lerp` behaviour at every weight.

## Details

- [`blendNumber`](blendNumber.md)`(left, right, gamma)` returns `left` when `gamma` is 0 or the two ends are equal, `right` when `gamma` is 1, and the weighted blend otherwise, so the quantile at probability 0 is the minimum and the quantile at 1 is the maximum.
- For a finite difference `right - left` it blends from the nearer end, as NumPy `_lerp` does: `right - (right - left) * (1 - gamma)` at a weight of at least 0.5, `left + (right - left) * gamma` below.
- For an infinite or overflowing difference it falls back to `left * (1 - gamma) + right * gamma`, so a quantile never goes down as the probability goes up (#1131).

## Examples

### Basic Examples

```ts
blendNumber(0, 10, 0.25); // => 2.5
blendNumber(0, 10, 0.75); // => 7.5
blendNumber(0, 10, 0); // => 0
blendNumber(0, 10, 1); // => 10
blendNumber(5, 10, 0.5); // => 7.5
```

## See Also

[`quantileOfSorted`](quantileOfSorted.md) and [`quantileOfUnsorted`](quantileOfUnsorted.md) apply the weight a [`quantilePlan`](quantilePlan.md) names to their two order statistics.
