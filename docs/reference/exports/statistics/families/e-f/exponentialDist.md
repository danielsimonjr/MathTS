# exponentialDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/exponential.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/exponential.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
exponentialDist(lambda?: f64): Distribution
```

<!-- END GENERATED -->

Continuous exponential distribution with rate parameter `lambda`.

## Details

- The argument is the rate `lambda`; the mean is `1/lambda` (SciPy `scale = 1/lambda`).
- The density is `lambda * exp(-lambda x)` on `[0, Infinity)`; the hazard is the constant `lambda`.
- The CDF is `1 - exp(-lambda x)`; the survival function is `exp(-lambda x)`.
- Mean `1/lambda`, variance `1/lambda^2`, skewness `2`, excess kurtosis `6`, mode `0`, median `ln(2)/lambda`.
- `lambda <= 0` throws.

## Examples

### Basic Examples

```ts
exponentialDist(2).mean; // => 0.5
exponentialDist(2).pdf(1); // => 0.2706705664732254
exponentialDist(2).cdf(1); // => 0.8646647167633873
exponentialDist(2).sf(1); // => 0.1353352832366127
```

### Scope

```ts
exponentialDist(2).median(); // => 0.34657359027997264
exponentialDist(2).variance; // => 0.25
```

### Properties and Relations

```ts
exponentialDist(2).skewness; // => 2
exponentialDist(2).kurtosis; // => 6
```

### Possible Issues

```ts
exponentialDist(2).pdf(-1); // => 0
```

## See Also

[`gammaDist`](../g/gammaDist.md), [`erlangDist`](../e-f/erlangDist.md), [`weibullDist`](../w-z/weibullDist.md), and [`shiftedExponentialDist`](../s/shiftedExponentialDist.md).
