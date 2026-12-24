# tDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/student-t.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/student-t.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
tDist(nu: f64): Distribution
```

<!-- END GENERATED -->

Continuous Student's t distribution with `nu` degrees of freedom.

## Details

- The degrees of freedom `nu` must be positive.
- The mean is `0` for `nu > 1`; the variance is `nu/(nu-2)` for `nu > 2`, infinite for `1 < nu <= 2`, and undefined for `nu <= 1`.
- The skewness is `0` for `nu > 3`; the excess kurtosis is `6/(nu-4)` for `nu > 4`.
- As `nu` grows the distribution approaches a standard normal; the moment generating function does not exist.

## Examples

### Basic Examples

```ts
tDist(10).mean; // => 0
tDist(10).variance; // => 1.25
tDist(10).pdf(0); // => 0.389108383966032
tDist(10).cdf(0); // => 0.5
```

### Scope

```ts
tDist(10).cdf(1); // => 0.8295534338489707
tDist(10).kurtosis; // => 1
tDist(10).mode; // => 0
```

## See Also

[`normalDist`](../n-o/normalDist.md), [`cauchyDist`](../c-d/cauchyDist.md), [`tLocationScaleDist`](../t-v/tLocationScaleDist.md), and [`multivariateTDist`](../m/multivariateTDist.md).
