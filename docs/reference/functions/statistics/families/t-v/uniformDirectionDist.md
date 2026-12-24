# uniformDirectionDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/joint-families/composed-vectors.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/joint-families/composed-vectors.ts)

**Surfaces:** functions export

**Usage**

```ts
uniformDirectionDist(dimension: number): SphereDistribution
```

**See Also:** [`logMultinormalDist`](../k-l/logMultinormalDist.md) · [`marginalDist`](../m/marginalDist.md) · [`normalInverseGammaDist`](../n-o/normalInverseGammaDist.md) · [`productDist`](../p-q/productDist.md) · [`vonMisesFisherDist`](vonMisesFisherDist.md)
<!-- END GENERATED -->

Uniform distribution on the unit sphere of `dimension` dimensions.

## Details

- `dimension` is at least 1; dimension 1 gives the points `-1` and `1`.
- The density is with respect to the area of the sphere.

## Examples

### Basic Examples

```ts
uniformDirectionDist(3).pdf([0, 0, 1]); // => 0.07957747154594767
```

## See Also

[`vonMisesFisherDist`](../t-v/vonMisesFisherDist.md), [`vonMisesDist`](../t-v/vonMisesDist.md), [`normalDist`](../n-o/normalDist.md), and [`orthogonalGroupDist`](../n-o/orthogonalGroupDist.md).
