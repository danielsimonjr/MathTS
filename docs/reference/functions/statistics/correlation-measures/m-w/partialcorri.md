# partialcorri

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/correlation-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/correlation-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
partialcorri(X: NumericMatrix2D, indexOrOpts?: number | readonly number[] | PartialCorrOptions, opts?: PartialCorrOptions): PartialCorrResult<number[][]>
```

**See Also:** [`AbsoluteCorrelation`](../a-l/AbsoluteCorrelation.md) · [`BlomqvistBeta`](../a-l/BlomqvistBeta.md) · [`cholcov`](../a-l/cholcov.md) · [`corrcov`](../a-l/corrcov.md) · [`mldivide`](mldivide.md) · [`mrdivide`](mrdivide.md) · [`nearcorr`](nearcorr.md) · [`partialcorr`](partialcorr.md)
<!-- END GENERATED -->

Partial correlations of selected columns of a matrix (MATLAB `partialcorri`).

## Details

- `partialcorri(X, index?, opts?)` adjusts the given 0-based column or columns for the remaining columns of `X`; without an index it is `partialcorr(X)`.

## Examples

### Basic Examples

```ts
typeof partialcorri; // => 'function'
```

## See Also

[`partialcorr`](partialcorr.md) takes the vectors directly.
