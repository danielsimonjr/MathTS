# vonMisesPDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/statistical-inference/noncentral-circular-categorical.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/statistical-inference/noncentral-circular-categorical.ts)

**Surfaces:** functions export

**Usage**

```ts
vonMisesPDF(theta: number, mu: number, kappa: number): number
```

**See Also:** [`circmean`](../a-e/circmean.md) · [`circstd`](../a-e/circstd.md) · [`circvar`](../a-e/circvar.md) · [`cochranQ`](../a-e/cochranQ.md) · [`mcnemar`](../f-q/mcnemar.md) · [`noncentralChi2CDF`](../f-q/noncentralChi2CDF.md) · [`noncentralFCDF`](../f-q/noncentralFCDF.md) · [`noncentralTCDF`](../f-q/noncentralTCDF.md)
<!-- END GENERATED -->

Von Mises probability density, the circular analogue of the normal.

## Details

- `vonMisesPDF(theta, mu, kappa)` evaluates `f(theta) = exp(kappa * cos(theta - mu)) / (2*pi*I0(kappa))` through the overflow-safe form `exp(-2*kappa*sin((theta - mu)/2)^2) / (2*pi*exp(-kappa)*I0(kappa))`, so a large `kappa` neither overflows `exp(kappa)` nor loses digits at the mode.
- `kappa` must be non-negative; a violation throws a domain error.
- `kappa = 0` gives the uniform density `1/(2*pi)`.

## Examples

### Basic Examples

```ts
vonMisesPDF(0, 0, 2); // => 0.515885412019
vonMisesPDF(Math.PI, 0, 2); // => 0.00944877091451
vonMisesPDF(1, 0, 0); // => 0.159154943092
```

## See Also

[`circmean`](../a-e/circmean.md), [`circvar`](../a-e/circvar.md) and [`circstd`](../a-e/circstd.md) read the moments a fitted von Mises law assumes.
