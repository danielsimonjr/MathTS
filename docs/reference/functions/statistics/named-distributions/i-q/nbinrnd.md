# nbinrnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions-1678.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions-1678.ts)

**Surfaces:** functions export

**Usage**

```ts
nbinrnd(...args: RandomFunctionArg[]) => NumericResult
```

**See Also:** [`lognrnd`](lognrnd.md) · [`ncfinv`](ncfinv.md) · [`ncfpdf`](ncfpdf.md) · [`ncfrnd`](ncfrnd.md) · [`ncfstat`](ncfstat.md) · [`nctinv`](nctinv.md) · [`nctpdf`](nctpdf.md) · [`nctrnd`](nctrnd.md)
<!-- END GENERATED -->

Negative binomial random numbers (failures) for any real `R > 0`: `nbinrnd(R, p, ...size)`.

## Details

- `R` is the stopping parameter and `p` the success probability; the convention counts failures.

## Examples

### Basic Examples

```ts
rng('default');
nbinrnd(3, 0.5); // => 5
```

## See Also

[`nbinfit`](../../matlab-fitting/b-w/nbinfit.md) fits the parameters; [`binornd`](../b-h/binornd.md) counts successes.
