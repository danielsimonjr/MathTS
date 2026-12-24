# uniformDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/uniform.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/uniform.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
uniformDist(a?: f64, b?: f64): Distribution
```

<!-- END GENERATED -->

Continuous uniform distribution on the interval `[a, b]`.

## Details

- The density is the constant `1/(b-a)` on `[a, b]` and `0` outside; `b` must be strictly greater than `a`, otherwise the constructor throws.
- The CDF is `(x-a)/(b-a)` on `[a, b]`; the survival function is `(b-x)/(b-a)`.
- Mean, median and mode equal the midpoint `(a+b)/2`; the variance is `(b-a)^2/12`, skewness `0`, excess kurtosis `-1.2`.
- The quantile is the linear map `a + p(b-a)`; the entropy is `ln(b-a)`.
- The characteristic function and moment generating function are closed forms (a shifted sinc / sinh).

## Examples

### Basic Examples

```ts
uniformDist(0, 10).mean; // => 5
uniformDist(0, 10).variance; // => 8.333333333333334
uniformDist(0, 10).pdf(5); // => 0.1
uniformDist(0, 10).cdf(5); // => 0.5
```

### Scope

```ts
uniformDist(0, 10).quantile(0.25); // => 2.5
uniformDist(0, 10).median(); // => 5
uniformDist(0, 10).entropy(); // => 2.302585092994046
```

### Possible Issues

```ts
uniformDist(0, 10).pdf(11); // => 0
uniformDist(0, 10).cdf(11); // => 1
```

## See Also

[`triangularDist`](../t-v/triangularDist.md), [`discreteUniformDist`](../c-d/discreteUniformDist.md), and [`withLocScale`](../w-z/withLocScale.md).
