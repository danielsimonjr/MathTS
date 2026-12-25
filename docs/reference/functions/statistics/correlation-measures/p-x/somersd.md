# somersd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/association-tests.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/association-tests.ts)

**Surfaces:** functions export

**Usage**

```ts
somersd(xOrTable: Vec | VectorMatrix | NativeMatrixInput<readonly (readonly number[])[]>, yOrOpts?: Vec | VectorMatrix | OrdinalAssociationOptions, optsArg?: OrdinalAssociationOptions): SomersDResult
```

**See Also:** [`blomqvistBetaTest`](../a-n/blomqvistBetaTest.md) · [`chatterjeexi`](../a-n/chatterjeexi.md) · [`goodmanKruskalGammaTest`](../a-n/goodmanKruskalGammaTest.md) · [`hoeffdingDTest`](../a-n/hoeffdingDTest.md) · [`multiscaleGraphcorr`](../a-n/multiscaleGraphcorr.md) · [`pearsonCorrelationTest`](pearsonCorrelationTest.md) · [`pointbiserialr`](pointbiserialr.md) · [`spearmanRankTest`](spearmanRankTest.md)
<!-- END GENERATED -->

Somers' D asymmetric ordinal association `D(Y | X)` with its test.

## Details

- `somersd(x, y, opts?)` takes two equal-length vectors, or a single 2D contingency table; the result carries the statistic, its asymptotic p-value and the table form behind it.

## Examples

### Basic Examples

```ts
somersd([1, 2, 3, 4, 5], [1, 3, 2, 5, 4]).statistic; // => 0.6
somersd([1, 2, 3, 4, 5], [1, 3, 2, 5, 4]).pValue; // => 0.0007962301575908088
```

## See Also

[`goodmanKruskalGammaTest`](../a-n/goodmanKruskalGammaTest.md) is the symmetric gamma; [`spearmanrho`](spearmanrho.md) is the rank form.
