# trenddecomp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/smoothing-decomp.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/smoothing-decomp.ts)

**Surfaces:** functions export

**Usage**

```ts
trenddecomp(x: Vec | VectorMatrix, method?: TrendDecompMethod, opts?: TrendDecompOptions): TrendDecompResult
```

**See Also:** [`smoothdata`](../s/smoothdata.md) · [`smoothdata2`](../s/smoothdata2.md)
<!-- END GENERATED -->

Additive trend-seasonal decomposition of a series (`trenddecomp` parity).

## Details

- Returns `{ longTerm, seasonal, remainder }` with `longTerm + Σseasonal + remainder = x`.
- The method is `'ssa'` (singular spectrum analysis, default) or `'stl'`; SSA builds a trajectory matrix of `{ windowLength }` and keeps up to `{ maxNumSeasonal }` oscillatory components (default `1`).
- STL options: `{ period }` (required, scalar or array, each at least 2), `{ robust }` bisquare outer loop, `{ innerIterations: 2 }`, `{ outerIterations: 5 }`, `{ trendWindow }` (Cleveland formula default), `{ seasonalWindow: 7 }`.

## Examples

### Basic Examples

```ts
const t = trenddecomp([1, 2, 3, 4, 5, 6]);
t.longTerm[0]; // => 1
t.remainder[1]; // => 0
```

## See Also

[`detrend`](../d-h/detrend.md) removes the trend instead of reporting the parts.
