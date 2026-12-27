# censoredDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/derived/composites.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/derived/composites.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
censoredDist(dist: Distribution, low: f64, high: f64): Distribution
```

**See Also:** [`mixtureDist`](../m/mixtureDist.md) · [`transformedDist`](../t-v/transformedDist.md) · [`truncatedDist`](../t-v/truncatedDist.md)
<!-- END GENERATED -->

Censored (clamped) distribution `min(max(X, low), high)`.

## Details

- `dist` is the base distribution; `low` and `high` may be infinite, with `low < high`.
- Mass below `low` concentrates at `low`, and mass above `high` at `high`.

## Examples

### Basic Examples

```ts
censoredDist(normalDist(0, 1), 0, Infinity).mean; // => 0.39894228040143276
censoredDist(normalDist(0, 1), 0, Infinity).cdf(0); // => 0.5
censoredDist(normalDist(0, 1), 0, Infinity).pdf(0); // => 0.5
```

## See Also

[`truncatedDist`](../t-v/truncatedDist.md), [`transformedDist`](../t-v/transformedDist.md), [`mixtureDist`](../m/mixtureDist.md), and [`normalDist`](../n-o/normalDist.md).
