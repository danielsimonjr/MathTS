# nctstat

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions-1678.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions-1678.ts)

**Surfaces:** functions export

**Usage**

```ts
nctstat(...params: NumericArg[]) => FamilyStatistics
```

**See Also:** [`lognrnd`](lognrnd.md) · [`nbinrnd`](nbinrnd.md) · [`ncfinv`](ncfinv.md) · [`ncfpdf`](ncfpdf.md) · [`ncfrnd`](ncfrnd.md) · [`ncfstat`](ncfstat.md) · [`nctinv`](nctinv.md) · [`nctpdf`](nctpdf.md)
<!-- END GENERATED -->

Mean and variance of the noncentral t law: `nctstat(nu, delta)`.

## Details

- The mean is NaN for `nu <= 1`, and the variance is infinite for `nu <= 2` (NaN for `nu <= 1`).

## Examples

### Basic Examples

```ts
nctstat(5, 2).mean; // => 2.3788321548703575
```

## See Also

{nctrnd@named-distributions} draws.
