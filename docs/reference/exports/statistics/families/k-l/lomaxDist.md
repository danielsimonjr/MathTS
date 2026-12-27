# lomaxDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/heavy-tailed-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/heavy-tailed-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
lomaxDist(c: number, scale?: number): Distribution
```

**See Also:** [`kappa3Dist`](kappa3Dist.md) · [`leftSkewedLevyDist`](leftSkewedLevyDist.md) · [`levyDist`](levyDist.md) · [`logGammaDist`](logGammaDist.md) · [`logLaplaceDist`](logLaplaceDist.md) · [`logOfGammaDist`](logOfGammaDist.md) · [`mielkeDist`](../m/mielkeDist.md) · [`skewCauchyDist`](../s/skewCauchyDist.md)
<!-- END GENERATED -->

Lomax (Pareto type II) distribution.

## Details

- The shape `c > 0` and scale must be positive.
- The survival function is `(1 + x/scale)^-c` on `[0, Infinity)`.
- The mean is `scale/(c-1)` for `c > 1`; it is the generalized Pareto law with shape `1/c` and scale `scale/c`.

## Examples

### Basic Examples

```ts
lomaxDist(2).sf(1); // => 0.25
lomaxDist(2).pdf(1); // => 0.25
lomaxDist(2).mean; // => 1
```

## See Also

[`paretoDist`](../p-q/paretoDist.md), [`generalizedParetoDist`](../g/generalizedParetoDist.md), [`logLogisticDist`](../k-l/logLogisticDist.md), and [`burrDist`](../a-b/burrDist.md).
