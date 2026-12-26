# ncfrnd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/matlab-functions-1678.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/matlab-functions-1678.ts)

**Surfaces:** functions export

**Usage**

```ts
ncfrnd(...args: RandomFunctionArg[]) => NumericResult
```

**See Also:** [`lognrnd`](lognrnd.md) · [`nbinrnd`](nbinrnd.md) · [`ncfinv`](ncfinv.md) · [`ncfpdf`](ncfpdf.md) · [`ncfstat`](ncfstat.md) · [`nctinv`](nctinv.md) · [`nctpdf`](nctpdf.md) · [`nctrnd`](nctrnd.md)
<!-- END GENERATED -->

Noncentral F random numbers: `ncfrnd(nu1, nu2, delta, ...size)`.

## Details

- The numerator chi-square variable has `nu1` degrees of freedom and nonnegative noncentrality `delta`. The denominator has `nu2` degrees of freedom and is central.

## Examples

### Basic Examples

```ts
rng('default');
ncfrnd(5, 20, 10); // => 5.581409707728127
```

## See Also

[`ncfstat`](ncfstat.md) gives the moments.
