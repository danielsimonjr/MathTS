# characteristicFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
characteristicFunction(dist: Distribution, t: f64): Complex
```

**See Also:** [`ccdf`](ccdf.md) · [`cdf`](cdf.md) · [`centralMomentGeneratingFunction`](centralMomentGeneratingFunction.md) · [`cumulant`](cumulant.md) · [`cumulantGeneratingFunction`](cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](factorialMomentGeneratingFunction.md) · [`hazardFunction`](hazardFunction.md) · [`iccdf`](iccdf.md)
<!-- END GENERATED -->

Characteristic function `E[exp(i t X)]` of `dist` (Wolfram).

## Details

- The real and imaginary parts of the returned `Complex` value are the expectations of `cos(t X)` and `sin(t X)`. At `t = 0` every probability law gives 1.

## Examples

### Basic Examples

```ts
characteristicFunction(normalDist(0, 1), 1).type; // => 'Complex'
```

## See Also

[`momentGeneratingFunction`](../l-t/momentGeneratingFunction.md) is the real-argument form.
