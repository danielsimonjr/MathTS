# inverseCDF

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
inverseCDF(dist: Distribution, p: f64): f64
inverseCDF(dist: Distribution, p: readonly f64[] | Float64Array): f64[]
```

**See Also:** [`ccdf`](ccdf.md) · [`cdf`](cdf.md) · [`centralMomentGeneratingFunction`](centralMomentGeneratingFunction.md) · [`characteristicFunction`](characteristicFunction.md) · [`cumulant`](cumulant.md) · [`cumulantGeneratingFunction`](cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](factorialMomentGeneratingFunction.md) · [`hazardFunction`](hazardFunction.md)
<!-- END GENERATED -->

Quantile `x` with `P(X <= x) = p` (Wolfram `InverseCDF`).

## Details

- `inverseCDF(dist, p)` inverts the cdf; `p` outside [0, 1] gives NaN.

## Examples

### Basic Examples

```ts
inverseCDF(normalDist(0, 1), 0.975); // => 1.959963984540054
```

## See Also

{cdf@distribution-api} is the forward form; {isf@distribution-api} inverts the survival.
