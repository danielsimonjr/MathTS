# RootMeanSquare

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
RootMeanSquare(x: NumericSequence): number
RootMeanSquare(x: NumericMatrix2D): number[]
```

**See Also:** [`AugmentedSymmetricPolynomial`](../a-c/AugmentedSymmetricPolynomial.md) · [`BiweightLocation`](../a-c/BiweightLocation.md) · [`BiweightMidvariance`](../a-c/BiweightMidvariance.md) · [`Counts`](../a-c/Counts.md) · [`Cumulant`](../a-c/Cumulant.md) · [`MinMax`](../m-o/MinMax.md) · [`bayes_mvs`](../a-c/bayes_mvs.md) · [`bounds`](../a-c/bounds.md)
<!-- END GENERATED -->

Root-mean-square of a sample (`RootMeanSquare[list]` parity).

## Details

- Computes `sqrt(mean(x²))` with overflow/underflow-safe power-of-2 scaling.
- A 2D matrix reduces column-wise. A NaN in the input returns NaN.

## Examples

### Basic Examples

```ts
RootMeanSquare([3, 4]); // => 3.5355339059327378
```

## See Also

[`rms`](rms.md) adds the NaN flag and axis options.
