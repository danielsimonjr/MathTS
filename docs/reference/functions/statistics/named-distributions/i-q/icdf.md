# icdf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/named-distributions/by-name.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/named-distributions/by-name.ts)

**Surfaces:** functions export

**Usage**

```ts
icdf(dist: Distribution | string, p: NumericArg, ...params: NumericArg[]): NumericResult
```

**See Also:** [`distributionByName`](../b-h/distributionByName.md) · [`distributionNames`](../b-h/distributionNames.md) · [`randomFromDist`](../r-w/randomFromDist.md)
<!-- END GENERATED -->

Inverse cdf in the MATLAB name form: `icdf(name, p, ...params)`.

## Details

- `icdf(name, p, ...params)` reads the quantile through `distributionByName`; a distribution object works the same way, as `inverseCDF` reads it.

## Examples

### Basic Examples

```ts
icdf('Normal', 0.975, 0, 1); // => 1.9599639845400538
icdf(normalDist(0, 1), 0.5); // => 0
```

## See Also

[`inverseCDF`](../../distribution-api/b-i/inverseCDF.md) is the Wolfram name; [`distributionByName`](../b-h/distributionByName.md) resolves the family.
