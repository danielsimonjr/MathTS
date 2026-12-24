# stableDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/shape-families/stable.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/shape-families/stable.ts)

**Surfaces:** functions export

**Usage**

```ts
stableDist(alpha: f64, beta: f64, gamma?: f64, delta?: f64, parameterization?: StableParameterization): Distribution
```

<!-- END GENERATED -->

Alpha-stable (Levy stable) distribution.

## Details

- The stability index `alpha` lies in `(0, 2]`, the skewness `beta` in `[-1, 1]`; `gamma > 0` and `delta` finite.
- `alpha = 2` is normal, `alpha = 1, beta = 0` is Cauchy, and `alpha = 1/2, beta = 1` is Levy.
- The mean exists only for `alpha > 1` and the variance is infinite for `alpha < 2`.
- The `parameterization` is Nolan's `'S0'` (default) or the classical `'S1'`; they differ by a shift.

## Examples

### Basic Examples

```ts
stableDist(1.5, 0.5).cdf(0); // => 0.46218656010166814
stableDist(1.5, 0.5).mean; // => 0.5
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`cauchyDist`](../c-d/cauchyDist.md), [`levyDist`](../k-l/levyDist.md), and [`normalInverseGaussianDist`](../n-o/normalInverseGaussianDist.md).
