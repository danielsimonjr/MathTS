# gumbelDist

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/families/gumbel.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/families/gumbel.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
gumbelDist(mu: number, beta: number): Distribution
```

<!-- END GENERATED -->

Gumbel (right / maximum) distribution with location `mu` and scale `beta`.

## Details

- The scale `beta` must be positive.
- The CDF is `exp(-exp(-(x - mu)/beta))` on the real line.
- The mean is `mu + beta gamma` (Euler's constant) and the variance is `pi^2 beta^2/6`; the excess kurtosis is `2.4`.
- It is the limiting law of maxima and the special case `gevDist(0, mu, beta)`.

## Examples

### Basic Examples

```ts
gumbelDist(1, 2).cdf(3); // => 0.6922006275553463
gumbelDist(1, 2).mean; // => 2.1544313298030655
gumbelDist(1, 2).mode; // => 1
```

### Scope

```ts
gumbelDist(1, 2).variance; // => 6.579736267392906
```

## See Also

[`gevDist`](../g/gevDist.md), [`frechetDist`](../e-f/frechetDist.md), [`extremeValueDist`](../e-f/extremeValueDist.md), and [`moyalDist`](../m/moyalDist.md).
