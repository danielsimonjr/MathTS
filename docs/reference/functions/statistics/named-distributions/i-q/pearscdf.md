# pearscdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions-1678.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions-1678.ts)

**Surfaces:** functions export

**Usage**

```ts
pearscdf(x: NumericArg, ...params: (NumericArg | 'upper')[]) => NumericResult
```

**See Also:** [`lognrnd`](lognrnd.md) · [`nbinrnd`](nbinrnd.md) · [`ncfinv`](ncfinv.md) · [`ncfpdf`](ncfpdf.md) · [`ncfrnd`](ncfrnd.md) · [`ncfstat`](ncfstat.md) · [`nctinv`](nctinv.md) · [`nctpdf`](nctpdf.md)
<!-- END GENERATED -->

Distribution function of the Pearson system: `pearscdf(x, mu, sigma, skew, kurt)`.

## Details

- `kurt` is the kurtosis (3 for the normal law), above `skew^2 + 1`.

## Examples

### Basic Examples

```ts
pearscdf(0, 0, 1, 0, 3); // => 0.5
```

## See Also

{pearsinv@named-distributions} inverts it.
