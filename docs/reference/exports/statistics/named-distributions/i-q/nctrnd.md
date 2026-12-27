# nctrnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions-1678.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions-1678.ts)

**Surfaces:** functions export

**Usage**

```ts
nctrnd(...args: RandomFunctionArg[]) => NumericResult
```

**See Also:** [`lognrnd`](lognrnd.md) · [`nbinrnd`](nbinrnd.md) · [`ncfinv`](ncfinv.md) · [`ncfpdf`](ncfpdf.md) · [`ncfrnd`](ncfrnd.md) · [`ncfstat`](ncfstat.md) · [`nctinv`](nctinv.md) · [`nctpdf`](nctpdf.md)
<!-- END GENERATED -->

Noncentral t random numbers: `nctrnd(nu, delta, ...size)`.

## Details

- The numerator is a unit-variance normal draw with mean `delta`. The independent denominator is `sqrt(V / nu)`, where `V` has a chi-square law with `nu` degrees of freedom.

## Examples

### Basic Examples

```ts
rng('default');
nctrnd(5, 2); // => 1.6527566635267976
```

## See Also

[`trnd`](../r-w/trnd.md) is the central form.
