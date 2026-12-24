# fillmissing

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/missing-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/missing-data.ts)

**Surfaces:** functions export

**Usage**

```ts
fillmissing(data: NumericVec, method: FillMissingMethod, valueOrOpts?: number | readonly [number, number] | FillMissingOptions, opts?: FillMissingOptions): number[]
fillmissing(data: readonly (readonly number[])[], method: FillMissingMethod, valueOrOpts?: number | readonly [number, number] | FillMissingOptions, opts?: FillMissingOptions): number[][]
```

**See Also:** [`allbetween`](../a-c/allbetween.md) · [`anymissing`](../a-c/anymissing.md) · [`fillmissing2`](fillmissing2.md) · [`isbetween`](../i-l/isbetween.md) · [`ismissing`](../i-l/ismissing.md) · [`rmmissing`](../p-r/rmmissing.md) · [`standardizeMissing`](../s/standardizeMissing.md)
<!-- END GENERATED -->

Fill missing entries of a numeric array by interpolation or window statistics (`fillmissing` parity).

## Details

- Methods: `'previous'`, `'next'`, `'nearest'`, `'linear'`, `'spline'`, `'pchip'`, `'makima'`, `'movmean'`, `'movmedian'`, and `'constant'`.
- `{ constant }` supplies the `'constant'` value; `{ window }` sizes `'movmean'`/`'movmedian'`; `{ samplePoints }` sets the x-axis of the interpolation; `{ endValues }` controls the boundary (`'extrap'` to extrapolate, `'nearest'`, `'previous'`, `'next'`, `'none'`, or a numeric constant).
- `{ maxGap }` leaves gaps wider than the limit unfilled; `{ missingLocations }` overrides the missing mask; `{ dim }` fills down columns (default) or across rows.

## Examples

### Basic Examples

```ts
fillmissing([1, NaN, 3], 'linear'); // => [1, 2, 3]
fillmissing([1, NaN, 3], 'constant', 0); // => [1, 0, 3]
fillmissing([1, NaN, 3], 'movmean', 3); // => [1, 2, 3]
```

### Scope

```ts
fillmissing([1, NaN, 3, NaN, 5], 'spline'); // => [1, 2, 3, 4, 5]
```

## See Also

[`fillmissing2`](fillmissing2.md) treats 2-D grids, and [`rmmissing`](../p-r/rmmissing.md) drops the entries instead.
