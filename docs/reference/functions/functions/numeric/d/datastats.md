# datastats

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/numeric/splines-and-interpolation/surfaces-and-smoothing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/numeric/splines-and-interpolation/surfaces-and-smoothing.ts)

**Surfaces:** functions export

**Usage**

```ts
datastats(x: SplineVectorInput): DataStatsSummary
datastats(x: SplineVectorInput, y: SplineVectorInput): DataStatsPair
datastats(x: SplineVectorInput, y?: SplineVectorInput): DataStatsSummary | DataStatsPair
```

**See Also:** [`EstimatedBackground`](../e/EstimatedBackground.md) · [`franke`](../f-2/franke.md) · [`smooth`](../s-2/smooth.md)
<!-- END GENERATED -->

Summary statistics of fit data (MATLAB `datastats`).

## Details

- `datastats(xdata, ydata)` returns, for each series, `{ num, min, max, mean, median, mode, range, std }` — sample count, extrema, mean, median, the smallest mode value, the range and the sample standard deviation.
- The result keys `xdata` and `ydata` hold one summary object each, so the call reports both series of a curve fit at once.

## Examples

### Basic Examples

```ts
datastats([1, 2, 3], [0.5, 1.5, 2.5]).xdata.mean; // => 2
```

Full summaries of both series:

```ts
datastats([1, 2, 3], [0.5, 1.5, 2.5]);
// => { xdata: { num: 3, min: 1, max: 3, mean: 2, median: 2, mode: 1, range: 2, std: 1 }, ydata: { num: 3, min: 0.5, max: 2.5, mean: 1.5, median: 1.5, mode: 0.5, range: 2, std: 1 } }
```

## See Also

[`prepareCurveData`](../p/prepareCurveData.md) is the preprocessing companion of a fit, and the `statistics` package computes the same summaries one series at a time.
