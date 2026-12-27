# exprnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
exprnd(...args: RandomFunctionArg[]) => NumericResult
```

**See Also:** [`betarnd`](betarnd.md) · [`binornd`](binornd.md) · [`chi2inv`](chi2inv.md) · [`chi2rnd`](chi2rnd.md) · [`evrnd`](evrnd.md) · [`frnd`](frnd.md) · [`gamrnd`](gamrnd.md) · [`geocdf`](geocdf.md)
<!-- END GENERATED -->

Exponential random numbers with the mean `mu`: `exprnd(mu, ...size)`.

## Details

- Use the positive mean waiting time `mu`. For an event rate of `lambda` per hour, set `mu = 1 / lambda` to get waiting times in hours.

## Examples

### Basic Examples

```ts
rng('default');
exprnd(2); // => 3.371813962263367
```

## See Also

[`exponentialFit`](../../matlab-fitting/b-w/exponentialFit.md) fits the mean; [`rng`](../../random-generators/d-r/rng.md) seeds the stream.
