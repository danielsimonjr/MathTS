# varianceGammaDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/numeric-families/normal-mixture-laws.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/numeric-families/normal-mixture-laws.ts)

**Surfaces:** functions export

**Usage**

```ts
varianceGammaDist(lambda: number, alpha: number, beta?: number, mu?: number): Distribution
```

**See Also:** [`kDist`](../k-l/kDist.md) · [`normalInverseGaussianDist`](../n-o/normalInverseGaussianDist.md) · [`suzukiDist`](../s/suzukiDist.md)
<!-- END GENERATED -->

Variance-gamma distribution.

## Details

- The shape `lambda > 0`, tail heaviness `alpha > 0`, asymmetry `beta` with `|beta| < alpha`, and location `mu`.
- It is a normal law with the random mean `beta V` and variance `V` for a gamma `V`.
- `varianceGammaDist(1, 1)` is the Laplace law.

## Examples

### Basic Examples

```ts
varianceGammaDist(1, 1).pdf(0); // => 0.5
varianceGammaDist(1, 1).mean; // => 0
```

## See Also

[`gammaDist`](../g/gammaDist.md), [`laplaceDist`](../k-l/laplaceDist.md), [`normalInverseGaussianDist`](../n-o/normalInverseGaussianDist.md), and [`generalizedHyperbolicDist`](../g/generalizedHyperbolicDist.md).
