# partialcorr

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/correlation-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/correlation-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
partialcorr(x: NumericSequence, y: NumericSequence, z: NumericSequence | NumericMatrix2D, opts?: PartialCorrOptions): PartialCorrResult<number>
partialcorr(X: NumericMatrix2D, opts?: PartialCorrOptions): PartialCorrResult<number[][]>
partialcorr(X: NumericMatrix2D, Z: NumericSequence | NumericMatrix2D, opts?: PartialCorrOptions): PartialCorrResult<number[][]>
partialcorr(X: NumericSequence | NumericMatrix2D, Y: NumericSequence | NumericMatrix2D, Z: NumericSequence | NumericMatrix2D, opts?: PartialCorrOptions): PartialCorrResult<number | number[][]>
```

**See Also:** [`AbsoluteCorrelation`](../a-n/AbsoluteCorrelation.md) · [`BlomqvistBeta`](../a-n/BlomqvistBeta.md) · [`cholcov`](../a-n/cholcov.md) · [`corrcov`](../a-n/corrcov.md) · [`mldivide`](../a-n/mldivide.md) · [`mrdivide`](../a-n/mrdivide.md) · [`nearcorr`](../a-n/nearcorr.md) · [`partialcorri`](partialcorri.md)
<!-- END GENERATED -->

Linear or rank partial correlations of a controlling set.

## Details

- `partialcorr(x, y, z, opts?)` correlates `x` and `y` controlling for `z`; `partialcorr(X, opts?)` correlates every column pair of `X` controlling for the rest, and `{ type }` picks 'linear' or 'Spearman'. The result is `{ rho, pval }`.

## Examples

### Basic Examples

```ts
partialcorr([1, 2, 3, 4, 5], [2, 4, 6, 8, 10], [1, 3, 2, 5, 4]); // => { rho: 1, pval: 0 }
```

## See Also

[`partialcorri`](partialcorri.md) selects the controlled indices.
