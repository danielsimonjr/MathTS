# transformedDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/derived/composites.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/derived/composites.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
transformedDist(dist: Distribution, spec: TransformedDistSpec): Distribution
```

**See Also:** [`censoredDist`](../c-d/censoredDist.md) · [`mixtureDist`](../m/mixtureDist.md) · [`truncatedDist`](truncatedDist.md)
<!-- END GENERATED -->

Smoothly transformed distribution `Y = forward(X)`.

## Details

- `dist` is the base continuous distribution; `spec` provides `forward` and `inverse` (and optionally `inverseDerivative`, `monotonic`, `support`).
- The density follows the change-of-variables formula `f_Y(y) = f_X(g^{-1}(y)) |(g^{-1})'(y)|`.

## Examples

### Basic Examples

```ts
transformedDist(normalDist(0, 1), {
  forward: (x) => x * x,
  inverse: (y) => Math.sqrt(y),
  support: [0, Infinity],
}).mean; // => 1
transformedDist(normalDist(0, 1), {
  forward: (x) => x * x,
  inverse: (y) => Math.sqrt(y),
  support: [0, Infinity],
}).cdf(1); // => 0.8413447460685428
```

## See Also

[`orderDist`](../n-o/orderDist.md), [`truncatedDist`](../t-v/truncatedDist.md), [`censoredDist`](../c-d/censoredDist.md), and [`withLocScale`](../w-z/withLocScale.md).
