# standardizeMissing

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/missing-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/missing-data.ts)

**Surfaces:** functions export

**Usage**

```ts
standardizeMissing(data: NumericVec, indicators: readonly number[], replacement?: number): number[]
standardizeMissing(data: readonly (readonly number[])[], indicators: readonly number[], replacement?: number): number[][]
standardizeMissing<T>(data: readonly T[], indicators: readonly unknown[], replacement?: T): unknown[]
standardizeMissing<T>(data: readonly (readonly T[])[], indicators: readonly unknown[], replacement?: T): unknown[][]
```

**See Also:** [`allbetween`](../a-c/allbetween.md) · [`anymissing`](../a-c/anymissing.md) · [`fillmissing`](../d-h/fillmissing.md) · [`fillmissing2`](../d-h/fillmissing2.md) · [`isbetween`](../i-l/isbetween.md) · [`ismissing`](../i-l/ismissing.md) · [`rmmissing`](../p-r/rmmissing.md)
<!-- END GENERATED -->

Replace custom missing indicators with the standard missing values (`standardizeMissing` parity).

## Details

- Numeric indicators become NaN and string indicators become `""`; other entries pass through.
- `indicators` is the array of sentinel values to convert.

## Examples

### Basic Examples

```ts
standardizeMissing([1, -99, 3], [-99]); // => [1, NaN, 3]
```

## See Also

[`ismissing`](../i-l/ismissing.md) tests for the standard missings.
