# chiSquaredDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/chi-squared.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/chi-squared.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
chiSquaredDist(k: number): Distribution
```

<!-- END GENERATED -->

Continuous chi-squared distribution with `k` degrees of freedom.

## Details

- The degrees of freedom `k` must be positive.
- The mean is `k` and the variance is `2k`; the skewness is `sqrt(8/k)` and the excess kurtosis is `12/k`.
- The density is `x^(k/2-1) e^(-x/2) / (2^(k/2) Gamma(k/2))` on `[0, Infinity)`.
- `chiSquaredDist(k)` is the distribution of a sum of `k` squared standard normals, and equals `gammaDist(k/2, { scale: 2 })`.

## Examples

### Basic Examples

```ts
chiSquaredDist(3).mean; // => 3
chiSquaredDist(3).variance; // => 6
chiSquaredDist(3).pdf(2); // => 0.20755374871029733
chiSquaredDist(3).cdf(2); // => 0.4275932955291201
```

### Scope

```ts
chiSquaredDist(3).skewness; // => 1.632993161855452
chiSquaredDist(3).kurtosis; // => 4
chiSquaredDist(3).mode; // => 1
```

## See Also

[`gammaDist`](../g/gammaDist.md), [`chiDist`](../c-d/chiDist.md), [`noncentralChiSquaredDist`](../n-o/noncentralChiSquaredDist.md), and [`inverseChiSquaredDist`](../h-j/inverseChiSquaredDist.md).
