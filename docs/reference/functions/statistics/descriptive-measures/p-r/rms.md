# rms

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/descriptive-extra.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/descriptive-extra.ts)

**Surfaces:** functions export

**Usage**

```ts
rms(x: NumericSequence, opts?: RmsOptions): number
rms(x: NumericMatrix2D, opts?: RmsOptions): number[]
```

**See Also:** [`AugmentedSymmetricPolynomial`](../_-c/AugmentedSymmetricPolynomial.md) · [`BiweightLocation`](../_-c/BiweightLocation.md) · [`BiweightMidvariance`](../_-c/BiweightMidvariance.md) · [`Counts`](../_-c/Counts.md) · [`Cumulant`](../_-c/Cumulant.md) · [`MinMax`](../m-o/MinMax.md) · [`RootMeanSquare`](RootMeanSquare.md) · [`bayes_mvs`](../_-c/bayes_mvs.md)
<!-- END GENERATED -->

Root-mean-square level of a sample: `sqrt(mean(x²))` (`rms` parity).

## Details

- Uses overflow/underflow-safe power-of-2 scaling.
- `nanFlag` defaults to `'includenan'` (unlike [`bounds`](../a-c/bounds.md)); `'omitnan'`, `skipNaN`, or `skipna` drops NaN entries.
- A 2D array reduces along `dim` or `axis` (`0` column-wise, `1` row-wise), returning an array.
- An empty input returns NaN.

## Examples

### Basic Examples

```ts
rms([3, 4]); // => 3.5355339059327378
```

## See Also

[`RootMeanSquare`](RootMeanSquare.md) is the fixed-policy cousin, and [`rmse`](rmse.md) the paired error form.
