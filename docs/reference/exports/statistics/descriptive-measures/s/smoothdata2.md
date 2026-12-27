# smoothdata2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/smoothing-decomp.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/smoothing-decomp.ts)

**Surfaces:** functions export

**Usage**

```ts
smoothdata2(A: readonly (readonly number[])[], method?: SmoothDataMethod | readonly [SmoothDataMethod, SmoothDataMethod], window?: number | readonly [number, number], opts?: SmoothData2Options): number[][]
```

**See Also:** [`smoothdata`](smoothdata.md) · [`trenddecomp`](../t-v/trenddecomp.md)
<!-- END GENERATED -->

Smooth a noisy 2-D grid (`smoothdata2` parity).

## Details

- Methods: `'movmean'` (default), `'movmedian'`, `'gaussian'`, `'lowess'`, `'loess'`, `'rlowess'`, `'rloess'`, and `'sgolay'` (with `{ degree }`, default `2`).
- An optional window argument (scalar or `[rowWin, colWin]`) sizes the neighborhood; `{ nanFlag }` defaults to `'omitnan'`.

## Examples

### Basic Examples

```ts
smoothdata2(
  [
    [1, 2],
    [2, 8],
  ],
  'movmean'
); // => [[1, 1.5], [1.5, 3.25]]
```

## See Also

[`smoothdata`](smoothdata.md) treats 1-D series.
