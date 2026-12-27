# vonMisesDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/shape-families/von-mises.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/shape-families/von-mises.ts)

**Surfaces:** functions export

**Usage**

```ts
vonMisesDist(mu?: f64, kappa?: f64): Distribution
```

<!-- END GENERATED -->

Von Mises (circular normal) distribution with mean direction `mu` and concentration `kappa`.

## Details

- `mu` must be finite (radians) and `kappa` a finite non-negative number.
- The density is `exp(kappa cos(x - mu))/(2 pi I0(kappa))` on `[mu - pi, mu + pi]`.
- `kappa = 0` is the uniform law on the circle; the `variance` is the variance on the line, not the circular variance.

## Examples

### Basic Examples

```ts
vonMisesDist(0, 2).cdf(0); // => 0.5
vonMisesDist(0, 2).mean; // => 0
vonMisesDist(0, 2).variance; // => 0.7644618798111271
```

## See Also

[`wrappedCauchyDist`](../w-z/wrappedCauchyDist.md), [`normalDist`](../n-o/normalDist.md), [`uniformDirectionDist`](../t-v/uniformDirectionDist.md), and [`vonMisesFisherDist`](../t-v/vonMisesFisherDist.md).
