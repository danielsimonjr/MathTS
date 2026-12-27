# normalInverseGammaDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/joint-families/composed-vectors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/joint-families/composed-vectors.ts)

**Surfaces:** functions export

**Usage**

```ts
normalInverseGammaDist(mu?: number, lambda?: number, a?: number, b?: number): NormalInverseGammaDistribution
```

**See Also:** [`logMultinormalDist`](../k-l/logMultinormalDist.md) · [`marginalDist`](../m/marginalDist.md) · [`productDist`](../p-q/productDist.md) · [`uniformDirectionDist`](../t-v/uniformDirectionDist.md) · [`vonMisesFisherDist`](../t-v/vonMisesFisherDist.md)
<!-- END GENERATED -->

Normal-inverse-gamma distribution of a pair `[x, s2]`.

## Details

- `s2` has an inverse gamma law with shape `a` and scale `b`; `x` given `s2` is normal with mean `mu` and variance `s2/lambda`.
- It is the conjugate prior of a normal law with both parameters unknown.

## Examples

### Basic Examples

```ts
normalInverseGammaDist(1, 2, 3, 4).mean; // => [1, 2]
```

## See Also

[`inverseGammaDist`](../h-j/inverseGammaDist.md), [`normalDist`](../n-o/normalDist.md), [`normalInverseGaussianDist`](../n-o/normalInverseGaussianDist.md), and [`productDist`](../p-q/productDist.md).
