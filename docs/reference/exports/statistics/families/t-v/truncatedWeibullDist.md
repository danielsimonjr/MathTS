# truncatedWeibullDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/truncated-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/truncated-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
truncatedWeibullDist(c: number, a: number, b: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`truncatedExponentialDist`](truncatedExponentialDist.md) · [`truncatedParetoDist`](truncatedParetoDist.md)
<!-- END GENERATED -->

Weibull (minimum) distribution cut to `[a, b]`.

## Details

- The shape `c > 0` must be positive, with `0 <= a < b` (in units of the scale).
- The density is proportional to `x^(c-1) exp(-x^c)` on `[a, b]`.

## Examples

### Basic Examples

```ts
truncatedWeibullDist(2, 0.5, 2).support(); // => [0.5, 2]
truncatedWeibullDist(2, 0.5, 2).cdf(1); // => 0.5403410507664803
```

## See Also

[`weibullDist`](../w-z/weibullDist.md), [`truncatedExponentialDist`](../t-v/truncatedExponentialDist.md), [`truncatedParetoDist`](../t-v/truncatedParetoDist.md), and [`truncatedDist`](../t-v/truncatedDist.md).
