# truncatedExponentialDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/closed-form-families/truncated-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/closed-form-families/truncated-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
truncatedExponentialDist(b: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`truncatedParetoDist`](truncatedParetoDist.md) · [`truncatedWeibullDist`](truncatedWeibullDist.md)
<!-- END GENERATED -->

Exponential distribution cut at `b`.

## Details

- The upper end `b > 0` (in units of the scale) must be positive; `loc` finite and `scale` positive.
- The density is proportional to `exp(-x)` on `[0, b]`.
- The CDF at `x` is `(1 - e^-x)/(1 - e^-b)`.

## Examples

### Basic Examples

```ts
truncatedExponentialDist(1).cdf(0.5); // => 0.6224593312018546
truncatedExponentialDist(1).mean; // => 0.41802329313067355
```

## See Also

[`exponentialDist`](../e-f/exponentialDist.md), [`truncatedParetoDist`](../t-v/truncatedParetoDist.md), [`truncatedWeibullDist`](../t-v/truncatedWeibullDist.md), and [`truncatedDist`](../t-v/truncatedDist.md).
