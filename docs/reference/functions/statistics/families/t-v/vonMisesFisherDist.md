# vonMisesFisherDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/joint-families/composed-vectors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/joint-families/composed-vectors.ts)

**Surfaces:** functions export

**Usage**

```ts
vonMisesFisherDist(mu: ArrayLike<number>, kappa: number): VonMisesFisherDistribution
```

**See Also:** [`logMultinormalDist`](../k-l/logMultinormalDist.md) · [`marginalDist`](../m/marginalDist.md) · [`normalInverseGammaDist`](../n-o/normalInverseGammaDist.md) · [`productDist`](../p-q/productDist.md) · [`uniformDirectionDist`](uniformDirectionDist.md)
<!-- END GENERATED -->

Von Mises–Fisher distribution on the unit sphere.

## Details

- `mu` is a unit vector with at least 2 components; `kappa > 0` the concentration.
- The density is proportional to `exp(kappa mu . x)`.

## Examples

### Basic Examples

```ts
vonMisesFisherDist([0, 0, 1], 2).pdf([0, 0, 1]); // => 0.3242487084376738
vonMisesFisherDist([0, 0, 1], 2).mean; // => [0, 0, 0.5373147207275478]
```

## See Also

[`uniformDirectionDist`](../t-v/uniformDirectionDist.md), [`vonMisesDist`](../t-v/vonMisesDist.md), [`wrappedCauchyDist`](../w-z/wrappedCauchyDist.md), and [`multivariateNormal`](../m/multivariateNormal.md).
