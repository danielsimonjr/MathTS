# alphaDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/positive-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/positive-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
alphaDist(a: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`betaPrimeDist`](betaPrimeDist.md) · [`chiDist`](../c-d/chiDist.md) · [`dagumDist`](../c-d/dagumDist.md) · [`exponentiatedWeibullDist`](../e-f/exponentiatedWeibullDist.md) · [`foldedCauchyDist`](../e-f/foldedCauchyDist.md) · [`foldedNormalDist`](../e-f/foldedNormalDist.md) · [`frechetDist`](../e-f/frechetDist.md) · [`generalizedGammaDist`](../g/generalizedGammaDist.md)
<!-- END GENERATED -->

Alpha distribution: the law of `1/Z` for a normal `Z` conditioned on `Z > 0`.

## Details

- The shape `a > 0` must be positive; `loc` finite and `scale` positive.
- `Z` is normal with mean `a` and standard deviation 1.
- The mean and variance are infinite.

## Examples

### Basic Examples

```ts
alphaDist(2).quantile(0.5); // => 0.49297099121602045
alphaDist(2).mean; // => Infinity
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`chiDist`](../c-d/chiDist.md), [`inverseGaussianDist`](../h-j/invGaussDist.md), and [`reciprocalInverseGaussianDist`](../r/reciprocalInverseGaussianDist.md).
