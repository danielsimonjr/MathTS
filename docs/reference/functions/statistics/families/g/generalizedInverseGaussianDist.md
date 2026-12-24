# generalizedInverseGaussianDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/extended-families/bessel-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/extended-families/bessel-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
generalizedInverseGaussianDist(p: number, b: number, loc?: number, scale?: number): Distribution
```

**See Also:** [`davisDist`](../c-d/davisDist.md) · [`generalizedHyperbolicDist`](generalizedHyperbolicDist.md) · [`hyperbolicDist`](../h-j/hyperbolicDist.md)
<!-- END GENERATED -->

Generalized inverse Gaussian distribution.

## Details

- The power `p` is any real number and the concentration `b > 0`.
- The density is proportional to `x^(p-1) exp(-b (x + 1/x)/2)`.
- `p = -1/2` is the inverse Gaussian law.

## Examples

### Basic Examples

```ts
generalizedInverseGaussianDist(-0.5, 2).mean; // => 1
```

## See Also

[`invGaussDist`](../h-j/invGaussDist.md), [`generalizedHyperbolicDist`](../g/generalizedHyperbolicDist.md), [`inverseGammaDist`](../h-j/inverseGammaDist.md), and [`normalInverseGaussianDist`](../n-o/normalInverseGaussianDist.md).
