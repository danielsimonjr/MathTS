# fillmissing2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/missing-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/missing-data.ts)

**Surfaces:** functions export

**Usage**

```ts
fillmissing2(A: readonly (readonly number[])[], method: FillMissing2Method, valueOrOpts?: number | readonly [number, number] | FillMissing2Options, opts?: FillMissing2Options): number[][]
```

**See Also:** [`allbetween`](../a-c/allbetween.md) · [`anymissing`](../a-c/anymissing.md) · [`fillmissing`](fillmissing.md) · [`isbetween`](../i-l/isbetween.md) · [`ismissing`](../i-l/ismissing.md) · [`rmmissing`](../p-r/rmmissing.md) · [`standardizeMissing`](../s/standardizeMissing.md)
<!-- END GENERATED -->

Fill missing entries of a 2-D grid (`fillmissing2` parity).

## Details

- Methods: `'linear'` (barycentric interpolation over the grid), `'nearest'`, `'previous'`, `'next'`, `'movmean'`, `'movmedian'`, and `'constant'` (the value is required as an argument).
- `{ samplePoints: [rowCoords, colCoords] }` sets the grid coordinates (defaults to indices); `{ endValues: 'none' | 'nearest' | number }` controls behavior outside the convex hull (default `'none'`, NaN).
- `{ window }` is scalar or `[rowWin, colWin]` (default `3`).

## Examples

### Basic Examples

```ts
fillmissing2(
  [
    [1, NaN],
    [3, 4],
  ],
  'nearest'
); // => [[1, 1], [3, 4]]
```

### Possible Issues

- The `'linear'` method leaves cells outside the convex hull NaN unless `{ endValues: 'nearest' }` fills them.

## See Also

[`fillmissing`](fillmissing.md) fills 1-D series.
