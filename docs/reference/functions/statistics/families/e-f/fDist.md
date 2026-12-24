# fDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/fisher-f.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/fisher-f.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
fDist(d1: f64, d2: f64): Distribution
```

<!-- END GENERATED -->

F-distribution with `d1` and `d2` degrees of freedom.

## Details

- Both degrees of freedom must be positive.
- The mean is `d2/(d2-2)` for `d2 > 2`; the variance is finite only for `d2 > 4`.
- It is the distribution of `(X1/d1)/(X2/d2)` for independent chi-squared variables.

## Examples

### Basic Examples

```ts
fDist(5, 10).mean; // => 1.25
fDist(5, 10).pdf(1); // => 0.4954797834866395
fDist(5, 10).cdf(1); // => 0.5348805734622002
```

### Scope

```ts
fDist(5, 10).variance; // => 1.3541666666666667
```

## See Also

[`chiSquaredDist`](../c-d/chiSquaredDist.md), [`tDist`](../t-v/tDist.md), [`fisherZDist`](../e-f/fisherZDist.md), and [`noncentralFDist`](../n-o/noncentralFDist.md).
