# trnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions-1678.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions-1678.ts)

**Surfaces:** functions export

**Usage**

```ts
trnd(...args: RandomFunctionArg[]) => NumericResult
```

**See Also:** [`lognrnd`](../i-q/lognrnd.md) · [`nbinrnd`](../i-q/nbinrnd.md) · [`ncfinv`](../i-q/ncfinv.md) · [`ncfpdf`](../i-q/ncfpdf.md) · [`ncfrnd`](../i-q/ncfrnd.md) · [`ncfstat`](../i-q/ncfstat.md) · [`nctinv`](../i-q/nctinv.md) · [`nctpdf`](../i-q/nctpdf.md)
<!-- END GENERATED -->

Student t random numbers: `trnd(nu, ...size)`.

## Details

- The degrees of freedom `nu` must be positive. At `nu = 1` the draws follow the standard Cauchy law. As `nu` grows the law approaches the standard normal.

## Examples

### Basic Examples

```ts
rng('default');
trnd(5); // => 0.9834422103976044
```

## See Also

[`studentTPDF`](../../api-bindings/b-s/studentTPDF.md) is the density; [`nctrnd`](../i-q/nctrnd.md) is the noncentral form.
