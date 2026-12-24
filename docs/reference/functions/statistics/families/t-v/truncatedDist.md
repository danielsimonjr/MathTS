# truncatedDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/derived/composites.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/derived/composites.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
truncatedDist(dist: Distribution, low: f64, high: f64): Distribution
```

**See Also:** [`censoredDist`](../c-d/censoredDist.md) · [`mixtureDist`](../m/mixtureDist.md) · [`transformedDist`](transformedDist.md)
<!-- END GENERATED -->

Distribution truncated (conditioned) to the interval `[low, high]`.

## Details

- `dist` is the base distribution; `low` and `high` may be infinite, with `low < high`.
- It conditions on `low <= X <= high`; the truncation interval must have positive mass.

## Examples

### Basic Examples

```ts
truncatedDist(normalDist(0, 1), 0, Infinity).mean; // => 0.7978845608028655
truncatedDist(normalDist(0, 1), 0, Infinity).variance; // => 0.3633802276324187
```

## See Also

[`censoredDist`](../c-d/censoredDist.md), [`transformedDist`](../t-v/transformedDist.md), [`truncatedNormalDist`](../t-v/truncatedNormalDist.md), and [`truncatedExponentialDist`](../t-v/truncatedExponentialDist.md).
