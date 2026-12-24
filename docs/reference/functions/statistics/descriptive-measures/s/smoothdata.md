# smoothdata

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/smoothing-decomp.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/smoothing-decomp.ts)

**Surfaces:** functions export

**Usage**

```ts
smoothdata(x: Vec | VectorMatrix, method?: SmoothDataMethod, window?: MovWindowSpec, opts?: SmoothDataOptions): number[]
```

**See Also:** [`smoothdata2`](smoothdata2.md) · [`trenddecomp`](../t-v/trenddecomp.md)
<!-- END GENERATED -->

Smooth a noisy 1-D series (`smoothdata` parity).

## Details

- Methods: `'movmean'` (default), `'movmedian'`, `'gaussian'`, `'lowess'`, `'loess'`, `'rlowess'`, `'rloess'`, and `'sgolay'` (with `{ degree }`, default `2`).
- The window is an optional width argument (scalar or `[kb, kf]`); omitted, MATLAB picks roughly one tenth of the series length (odd).
- `{ nanFlag }` defaults to `'omitnan'` (MATLAB); `{ samplePoints }` set the x-axis and `{ skipNaN }`/`skipna` mean the same as `'omitnan'`.

## Examples

### Basic Examples

```ts
smoothdata([1, 5, 2, 8, 3], 'movmedian'); // => [3, 2, 5, 3, 5.5]
smoothdata([1, 5, 2, 8, 3], 'movmedian', 5); // => [2, 3.5, 3, 4, 3]
smoothdata([1, 2, 3, 4, 5], 'gaussian'); // => [1.1995851986537327, 2.0000000000000004, 3.0000000000000004, 4.000000000000001, 4.8004148013462675]
```

## See Also

[`movmean`](../m-o/movmean.md) and [`movmedian`](../m-o/movmedian.md) are the raw window reductions.
