# factorialMomentGeneratingFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
factorialMomentGeneratingFunction(dist: Distribution, t: f64): f64
```

**See Also:** [`ccdf`](ccdf.md) · [`cdf`](cdf.md) · [`centralMomentGeneratingFunction`](centralMomentGeneratingFunction.md) · [`characteristicFunction`](characteristicFunction.md) · [`cumulant`](cumulant.md) · [`cumulantGeneratingFunction`](cumulantGeneratingFunction.md) · [`hazardFunction`](hazardFunction.md) · [`iccdf`](iccdf.md)
<!-- END GENERATED -->

Factorial moment generating function `E[exp((t-1) X)]`-style factorial moments.

## Details

- `factorialMomentGeneratingFunction(dist, t)` generates the factorial moments, which are the natural form for a discrete law.

## Examples

### Basic Examples

```ts
typeof factorialMomentGeneratingFunction; // => 'function'
```

## See Also

[`momentGeneratingFunction`](../l-t/momentGeneratingFunction.md) is the plain form.
