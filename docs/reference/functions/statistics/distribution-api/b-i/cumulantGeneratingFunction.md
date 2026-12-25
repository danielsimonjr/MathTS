# cumulantGeneratingFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cumulantGeneratingFunction(dist: Distribution, t: f64): f64
```

**See Also:** [`ccdf`](ccdf.md) · [`cdf`](cdf.md) · [`centralMomentGeneratingFunction`](centralMomentGeneratingFunction.md) · [`characteristicFunction`](characteristicFunction.md) · [`cumulant`](cumulant.md) · [`factorialMomentGeneratingFunction`](factorialMomentGeneratingFunction.md) · [`hazardFunction`](hazardFunction.md) · [`iccdf`](iccdf.md)
<!-- END GENERATED -->

Cumulant generating function `log E[exp(t X)]` (Wolfram).

## Details

- The derivatives at 0 are the cumulants; the value is `Infinity` where the expectation diverges, and a closed form keeps a finite value where the plain mgf is beyond the range of a double.

## Examples

### Basic Examples

```ts
cumulantGeneratingFunction(normalDist(1, 2), 3); // => 21
```

## See Also

{cumulant@distribution-api} reads the derivatives directly.
