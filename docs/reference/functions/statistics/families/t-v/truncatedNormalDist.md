# truncatedNormalDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/shape-families/truncated-normal.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/shape-families/truncated-normal.ts)

**Surfaces:** functions export

**Usage**

```ts
truncatedNormalDist(a: f64, b: f64, mu?: f64, sigma?: f64): Distribution
```

<!-- END GENERATED -->

Normal distribution conditioned on the interval `[a, b]`.

## Details

- The bounds must satisfy `a < b`; either may be infinite. `mu` finite and `sigma` positive.
- The parent normal is `N(mu, sigma^2)`; the bounds are on the scale of the data.
- `truncatedNormalDist(0, Infinity)` is the half-normal law.

## Examples

### Basic Examples

```ts
truncatedNormalDist(0, Infinity).mean; // => 0.7978845608028662
truncatedNormalDist(0, Infinity).variance; // => 0.36338022763241873
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`halfNormalDist`](../h-j/halfNormalDist.md), [`truncatedDist`](../t-v/truncatedDist.md), and [`censoredDist`](../c-d/censoredDist.md).
