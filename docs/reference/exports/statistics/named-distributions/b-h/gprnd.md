# gprnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
gprnd(...args: RandomFunctionArg[]) => NumericResult
```

**See Also:** [`betarnd`](betarnd.md) · [`binornd`](binornd.md) · [`chi2inv`](chi2inv.md) · [`chi2rnd`](chi2rnd.md) · [`evrnd`](evrnd.md) · [`exprnd`](exprnd.md) · [`frnd`](frnd.md) · [`gamrnd`](gamrnd.md)
<!-- END GENERATED -->

Generalized Pareto random numbers: `gprnd(k, sigma, theta, ...size)`.

## Details

- The draws start at `theta`. A negative shape `k` bounds them above by `theta - sigma / k`, while a positive shape gives an unbounded heavy tail.

## Examples

### Basic Examples

```ts
rng('default');
gprnd(0, 2, 0); // => 0.40981251665412266
```

## See Also

[`gpfit`](../../matlab-fitting/b-w/gpfit.md) fits the parameters.
