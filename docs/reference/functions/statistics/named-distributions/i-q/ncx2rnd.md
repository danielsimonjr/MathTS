# ncx2rnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions-1678.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions-1678.ts)

**Surfaces:** functions export

**Usage**

```ts
ncx2rnd(...args: RandomFunctionArg[]) => NumericResult
```

**See Also:** [`lognrnd`](lognrnd.md) · [`nbinrnd`](nbinrnd.md) · [`ncfinv`](ncfinv.md) · [`ncfpdf`](ncfpdf.md) · [`ncfrnd`](ncfrnd.md) · [`ncfstat`](ncfstat.md) · [`nctinv`](nctinv.md) · [`nctpdf`](nctpdf.md)
<!-- END GENERATED -->

Noncentral chi-square random numbers: `ncx2rnd(nu, delta, ...size)`.

## Details

- `delta` is the non-centrality.

## Examples

### Basic Examples

```ts
rng('default');
ncx2rnd(2, 1); // => 2.425241497679012
```

## See Also

[`chi2rnd`](../b-h/chi2rnd.md) is the central form.
