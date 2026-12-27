# halfNormalDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/parametric-families/symmetric-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/parametric-families/symmetric-families.ts)

**Surfaces:** functions export

**Usage**

```ts
halfNormalDist(sigma?: number, mu?: number): Distribution
```

**See Also:** [`cauchyDist`](../c-d/cauchyDist.md)
<!-- END GENERATED -->

Half-normal distribution: the law of `mu + sigma |Z|` for a standard normal `Z`.

## Details

- The scale `sigma` must be positive and the location `mu` finite; `mu` is the lower end of the support.
- The mean is `mu + sigma sqrt(2/pi)` and the variance is `sigma^2 (1 - 2/pi)`.

## Examples

### Basic Examples

```ts
halfNormalDist(1).mean; // => 0.7978845608028654
halfNormalDist(1).variance; // => 0.3633802276324186
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`foldedNormalDist`](../e-f/foldedNormalDist.md), [`truncatedNormalDist`](../t-v/truncatedNormalDist.md), and [`halfCauchyDist`](../h-j/halfCauchyDist.md).
