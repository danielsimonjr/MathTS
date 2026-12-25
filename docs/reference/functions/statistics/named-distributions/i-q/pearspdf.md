# pearspdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions-1678.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions-1678.ts)

**Surfaces:** functions export

**Usage**

```ts
pearspdf(x: NumericArg, ...params: NumericArg[]) => NumericResult
```

**See Also:** [`lognrnd`](lognrnd.md) · [`nbinrnd`](nbinrnd.md) · [`ncfinv`](ncfinv.md) · [`ncfpdf`](ncfpdf.md) · [`ncfrnd`](ncfrnd.md) · [`ncfstat`](ncfstat.md) · [`nctinv`](nctinv.md) · [`nctpdf`](nctpdf.md)
<!-- END GENERATED -->

Density of the Pearson system at `(mu, sigma, skew, kurt)`.

## Details

- `kurt` is the kurtosis (3 for the normal law) and must be above `skew^2 + 1`; the family type follows the Pearson criteria.

## Examples

### Basic Examples

```ts
pearspdf(0, 0, 1, 0, 3); // => 0.3989422804014327
pearscdf(0, 0, 1, 0, 3); // => 0.5
```

## See Also

{pearsinv@named-distributions} inverts it; {pearsrnd@named-distributions} draws.
