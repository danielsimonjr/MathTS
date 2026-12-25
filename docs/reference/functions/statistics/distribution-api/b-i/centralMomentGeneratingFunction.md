# centralMomentGeneratingFunction

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/distribution-api/dispatch.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/distribution-api/dispatch.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
centralMomentGeneratingFunction(dist: Distribution, t: f64): f64
```

**See Also:** [`ccdf`](ccdf.md) · [`cdf`](cdf.md) · [`characteristicFunction`](characteristicFunction.md) · [`cumulant`](cumulant.md) · [`cumulantGeneratingFunction`](cumulantGeneratingFunction.md) · [`factorialMomentGeneratingFunction`](factorialMomentGeneratingFunction.md) · [`hazardFunction`](hazardFunction.md) · [`iccdf`](iccdf.md)
<!-- END GENERATED -->

Moment generating function of the centered variable `X - mean`.

## Details

- `centralMomentGeneratingFunction(dist, t)` is `E[exp(t (X - E[X]))]`; the mean shift makes the first derivative at 0 vanish.

## Examples

### Basic Examples

```ts
centralMomentGeneratingFunction(normalDist(1, 2), 3); // => 65659969.13733051
```

## See Also

[`momentGeneratingFunction`](../l-t/momentGeneratingFunction.md) is the un-centered form.
