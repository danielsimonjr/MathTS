# BlomqvistBeta

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/correlation-measures/correlation-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/correlation-measures/correlation-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
BlomqvistBeta(a: NumericSequence, b: NumericSequence): number
BlomqvistBeta(a: NumericMatrix2D, b?: NumericMatrix2D): number[][]
```

**See Also:** [`AbsoluteCorrelation`](AbsoluteCorrelation.md) · [`cholcov`](cholcov.md) · [`corrcov`](corrcov.md) · [`mldivide`](../m-w/mldivide.md) · [`mrdivide`](../m-w/mrdivide.md) · [`nearcorr`](../m-w/nearcorr.md) · [`partialcorr`](../m-w/partialcorr.md) · [`partialcorri`](../m-w/partialcorri.md)
<!-- END GENERATED -->

Blomqvist's medial correlation coefficient (the Wolfram name).

## Details

- `BlomqvistBeta(a, b)` counts the concordant and discordant points about the two medians.

## Examples

### Basic Examples

```ts
BlomqvistBeta([1, 2, 3, 4, 5], [2, 4, 1, 5, 3]); // => 0.25
```

## See Also

[`blomqvistBetaTest`](blomqvistBetaTest.md) adds the exact test.
