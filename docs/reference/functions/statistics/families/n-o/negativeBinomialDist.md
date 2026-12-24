# negativeBinomialDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/counting.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/counting.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
negativeBinomialDist(r: number, p: f64): Distribution
```

**See Also:** [`hypergeometricDist`](../h-j/hypergeometricDist.md)
<!-- END GENERATED -->

Negative-binomial distribution: failures before the `r`-th success.

## Details

- `r > 0` is finite and `p` in `(0, 1]`; any real `r` works (the Polya distribution).
- The mean is `r(1-p)/p` and the variance is `r(1-p)/p^2`.

## Examples

### Basic Examples

```ts
negativeBinomialDist(5, 0.4).pmf(3); // => 0.07741440000000052
negativeBinomialDist(5, 0.4).mean; // => 7.5
```

## See Also

[`geometricDist`](../g/geometricDist.md), [`binomialDist`](../a-b/binomialDist.md), [`poissonDist`](../p-q/poissonDist.md), and [`betaNegativeBinomialDist`](../a-b/betaNegativeBinomialDist.md).
