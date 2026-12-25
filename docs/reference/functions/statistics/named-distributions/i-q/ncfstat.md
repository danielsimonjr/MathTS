# ncfstat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions-1678.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions-1678.ts)

**Surfaces:** functions export

**Usage**

```ts
ncfstat(...params: NumericArg[]) => FamilyStatistics
```

**See Also:** [`lognrnd`](lognrnd.md) · [`nbinrnd`](nbinrnd.md) · [`ncfinv`](ncfinv.md) · [`ncfpdf`](ncfpdf.md) · [`ncfrnd`](ncfrnd.md) · [`nctinv`](nctinv.md) · [`nctpdf`](nctpdf.md) · [`nctrnd`](nctrnd.md)
<!-- END GENERATED -->

Mean and variance of the noncentral F law: `ncfstat(nu1, nu2, delta)`.

## Details

- The mean is infinite for `nu2 <= 2` and the variance for `nu2 <= 4` (MATLAB shows NaN there).

## Examples

### Basic Examples

```ts
ncfstat(5, 20, 10).mean; // => 3.3333333333333335
```

## See Also

`ncfint` beyond the inverse is a different name without a page; {ncfpdf@named-distributions} is the density.
