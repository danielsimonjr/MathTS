# truncatedParetoDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/truncated-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/truncated-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
truncatedParetoDist(b: number, c: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`truncatedExponentialDist`](truncatedExponentialDist.md) · [`truncatedWeibullDist`](truncatedWeibullDist.md)
<!-- END GENERATED -->

Pareto distribution cut at `c`.

## Details

- The shape `b > 0` must be positive and the upper end `c > 1` (in units of the scale).
- The density is proportional to `x^(-b-1)` on `[1, c]`.

## Examples

### Basic Examples

```ts
truncatedParetoDist(1, 2).cdf(1.5); // => 0.6666666666666667
truncatedParetoDist(1, 2).mean; // => 1.3862943611198908
```

## See Also

[`paretoDist`](../p-q/paretoDist.md), [`truncatedExponentialDist`](../t-v/truncatedExponentialDist.md), [`truncatedWeibullDist`](../t-v/truncatedWeibullDist.md), and [`lomaxDist`](../k-l/lomaxDist.md).
