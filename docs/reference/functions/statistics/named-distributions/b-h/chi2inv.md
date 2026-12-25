# chi2inv

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
chi2inv(p: NumericArg, ...params: NumericArg[]) => NumericResult
```

**See Also:** [`betarnd`](betarnd.md) · [`binornd`](binornd.md) · [`chi2rnd`](chi2rnd.md) · [`evrnd`](evrnd.md) · [`exprnd`](exprnd.md) · [`frnd`](frnd.md) · [`gamrnd`](gamrnd.md) · [`geocdf`](geocdf.md)
<!-- END GENERATED -->

Chi-square quantile: `chi2inv(p, nu)`.

## Details

- `p` in [0, 1] gives the quantile of the law with `nu` degrees of freedom.

## Examples

### Basic Examples

```ts
chi2inv(0.95, 2); // => 5.991464547107982
```

## See Also

[`vartest`](../../matlab-inference/k-z/vartest.md) reads the tail; [`chi2gof`](../../matlab-procedures/a-t/chi2gof.md) uses the law.
