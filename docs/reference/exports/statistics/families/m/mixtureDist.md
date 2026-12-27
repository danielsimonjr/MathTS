# mixtureDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/derived/composites.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/derived/composites.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
mixtureDist(components: readonly Distribution[], weights: readonly f64[]): Distribution
```

**See Also:** [`censoredDist`](../c-d/censoredDist.md) · [`transformedDist`](../t-v/transformedDist.md) · [`truncatedDist`](../t-v/truncatedDist.md)
<!-- END GENERATED -->

Finite mixture distribution `sum_i weights[i] * components[i]`.

## Details

- `components` is non-empty and `weights` non-negative, of the same length; weights are normalized.
- Supports both continuous and discrete mixtures.
- The mean is the weighted mean of the component means; the variance follows the law of total variance.

## Examples

### Basic Examples

```ts
mixtureDist([normalDist(0, 1), normalDist(5, 1)], [0.5, 0.5]).mean; // => 2.5
mixtureDist([normalDist(0, 1), normalDist(5, 1)], [0.5, 0.5]).variance; // => 7.25
mixtureDist([normalDist(0, 1), normalDist(5, 1)], [0.5, 0.5]).pdf(0); // => 0.1994718835604737
```

## See Also

[`compoundPoissonDist`](../c-d/compoundPoissonDist.md), [`hyperexponentialDist`](../h-j/hyperexponentialDist.md), [`kernelMixtureDist`](../k-l/kernelMixtureDist.md), and [`splicedDist`](../s/splicedDist.md).
