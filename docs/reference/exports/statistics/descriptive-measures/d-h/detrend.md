# detrend

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/timeseries-basics.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/timeseries-basics.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
detrend(samples: Vec, typeOrOrder?: number | "linear" | "constant" | DetrendOptions | undefined, breakpointsOrOpts?: readonly number[] | DetrendOptions | undefined, opts?: DetrendOptions | undefined): number[]
detrend(samples: VectorMatrix, typeOrOrder?: number | "linear" | "constant" | DetrendOptions | undefined, breakpointsOrOpts?: readonly number[] | DetrendOptions | undefined, opts?: DetrendOptions | undefined): OutputMatrix
detrend(x: readonly (readonly number[])[], typeOrOrder?: number | "linear" | "constant" | DetrendOptions | undefined, breakpointsOrOpts?: readonly number[] | DetrendOptions | undefined, opts?: DetrendOptions | undefined): number[][]
```

**See Also:** [`acf`](../_-c/acf.md) · [`ewma`](ewma.md) · [`movingAverage`](../m-o/movingAverage.md)
<!-- END GENERATED -->

Remove a polynomial or piecewise trend from a series (`detrend` parity).

## Details

- The type is `'linear'` (default), `'constant'`, or a non-negative integer polynomial order, with optional `breakpoints` for piecewise fits.
- Options: `{ continuous }` (default `true`, matching MATLAB; SciPy fits the parts between breakpoints independently), `{ samplePoints }`, `{ skipNaN }`/`skipna`, and `{ axis }` for matrices (`-1` rows by default, `0` columns).
- A series with fewer than two points detrends to zeros under the linear fit.

## Examples

### Basic Examples

```ts
detrend([1, 2, 3, 4]); // => [0, 0, 0, 0]
detrend([1, 2, 3], 'constant'); // => [-1, 0, 1]
```

## See Also

[`ischange`](../i-l/ischange.md) finds where the trend shifts.
