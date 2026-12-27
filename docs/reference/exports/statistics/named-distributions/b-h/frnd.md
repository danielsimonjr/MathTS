# frnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
frnd(...args: RandomFunctionArg[]) => NumericResult
```

**See Also:** [`betarnd`](betarnd.md) · [`binornd`](binornd.md) · [`chi2inv`](chi2inv.md) · [`chi2rnd`](chi2rnd.md) · [`evrnd`](evrnd.md) · [`exprnd`](exprnd.md) · [`gamrnd`](gamrnd.md) · [`geocdf`](geocdf.md)
<!-- END GENERATED -->

F random numbers: `frnd(nu1, nu2, ...size)`.

## Details

- The positive degrees of freedom `nu1` and `nu2` correspond to the numerator and denominator of the variance ratio. Swapping them gives the distribution of the reciprocal.

## Examples

### Basic Examples

```ts
rng('default');
frnd(5, 10); // => 1.8785851514050524
```

## See Also

[`ncfrnd`](../i-q/ncfrnd.md) is the noncentral form; [`vartest`](../../matlab-inference/k-z/vartest.md) tests variance ratios.
