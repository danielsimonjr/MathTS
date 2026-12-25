# rmmissing

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/missing-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/missing-data.ts)

**Surfaces:** functions export

**Usage**

```ts
rmmissing(data: NumericVec, opts?: RemoveMissingOptions): number[]
rmmissing(data: readonly (readonly number[])[], opts?: RemoveMissingOptions): number[][]
rmmissing<T>(data: readonly T[], opts?: RemoveMissingOptions): T[]
rmmissing<T>(data: readonly (readonly T[])[], opts?: RemoveMissingOptions): T[][]
```

**See Also:** [`allbetween`](../_-c/allbetween.md) · [`anymissing`](../_-c/anymissing.md) · [`fillmissing`](../d-h/fillmissing.md) · [`fillmissing2`](../d-h/fillmissing2.md) · [`isbetween`](../i-l/isbetween.md) · [`ismissing`](../i-l/ismissing.md) · [`standardizeMissing`](../s/standardizeMissing.md)
<!-- END GENERATED -->

Remove missing entries from an array (`rmmissing` parity).

## Details

- From a vector it drops missing values; from a 2-D matrix it removes whole rows or columns by `dim` holding at least `minNumMissing` (`1` default) missings.
- `indicators` extends the missing definition beyond NaN, `""`, `null`, and `undefined`.

## Examples

### Basic Examples

```ts
rmmissing([1, NaN, 3, NaN, 5]); // => [1, 3, 5]
```

## See Also

[`fillmissing`](../d-h/fillmissing.md) replaces instead of removing.
