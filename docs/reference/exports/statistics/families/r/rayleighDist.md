# rayleighDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/rayleigh.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/rayleigh.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rayleighDist(sigma: number): Distribution
```

<!-- END GENERATED -->

Continuous Rayleigh distribution with scale `sigma`.

## Details

- The scale `sigma` must be positive.
- The density is `(x/sigma^2) exp(-x^2/(2 sigma^2))` on `[0, Infinity)`.
- The mean is `sigma sqrt(pi/2)` and the variance is `(4-pi)/2 sigma^2`; the mode is `sigma`.
- `rayleighDist(sigma)` is the distribution of the Euclidean norm of a two-dimensional isotropic normal with standard deviation `sigma`.

## Examples

### Basic Examples

```ts
rayleighDist(2).mean; // => 2.5066282746310002
rayleighDist(2).variance; // => 1.7168146928204138
rayleighDist(2).pdf(2); // => 0.3032653298563167
rayleighDist(2).cdf(2); // => 0.3934693402873666
```

### Scope

```ts
rayleighDist(2).mode; // => 2
rayleighDist(2).median(); // => 2.3548200450309493
rayleighDist(2).skewness; // => 0.6311106578189364
```

## See Also

[`weibullDist`](../w-z/weibullDist.md), [`maxwellDist`](../m/maxwellDist.md), [`riceDist`](../r/riceDist.md), and [`hoytDist`](../h-j/hoytDist.md).
