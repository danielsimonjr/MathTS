# binornd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
binornd(...args: RandomFunctionArg[]) => NumericResult
```

**See Also:** [`betarnd`](betarnd.md) · [`chi2inv`](chi2inv.md) · [`chi2rnd`](chi2rnd.md) · [`evrnd`](evrnd.md) · [`exprnd`](exprnd.md) · [`frnd`](frnd.md) · [`gamrnd`](gamrnd.md) · [`geocdf`](geocdf.md)
<!-- END GENERATED -->

Binomial random numbers: `binornd(n, p, ...size)`.

## Details

- Each draw counts successes in `n` independent trials with success probability `p`. The count is between 0 and `n`, inclusive, with expectation `n * p`.

## Examples

### Basic Examples

```ts
rng('default');
binornd(10, 0.5); // => 3
```

## See Also

[`binomialPMF`](../../api-bindings/b-s/binomialPMF.md) is the mass; [`nbinrnd`](../i-q/nbinrnd.md) counts failures.
