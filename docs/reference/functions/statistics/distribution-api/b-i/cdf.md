# cdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cdf(dist: Distribution, x: f64): f64
cdf(dist: Distribution, x: readonly f64[] | Float64Array): f64[]
cdf(name: string, x: NumericArg, ...params: (NumericArg | 'upper')[]): NumericResult
```

**See Also:** [`ccdf`](ccdf.md) · [`centralMomentGeneratingFunction`](centralMomentGeneratingFunction.md) · [`characteristicFunction`](characteristicFunction.md) · [`cumulant`](cumulant.md) · [`cumulantGeneratingFunction`](cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](factorialMomentGeneratingFunction.md) · [`hazardFunction`](hazardFunction.md) · [`iccdf`](iccdf.md)
<!-- END GENERATED -->

Cumulative probability `P(X <= x)` (Wolfram `CDF`), with the MATLAB name form.

## Details

- `cdf(dist, x)` is the object form; `cdf(name, x, ...params)` broadcasts, and a last argument `'upper'` gives `P(X > x)` with full tail accuracy.

## Examples

### Basic Examples

```ts
cdf(normalDist(0, 1), 0); // => 0.5
cdf('Normal', 10, 0, 1, 'upper'); // => 7.619853024160581e-24
```

## See Also

{sf@distribution-api} is the survival form; {inverseCDF@distribution-api} inverts it.
