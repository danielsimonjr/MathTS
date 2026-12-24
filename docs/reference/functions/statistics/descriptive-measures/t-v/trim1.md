# trim1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/trimmed-and-winsorized.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/trimmed-and-winsorized.ts)

**Surfaces:** functions export

**Usage**

```ts
trim1(a: DescriptiveVector, proportiontocut: number, tail?: TrimTail): number[]
```

**See Also:** [`TrimmedVariance`](TrimmedVariance.md) · [`WinsorizedMean`](../w-z/WinsorizedMean.md) · [`WinsorizedVariance`](../w-z/WinsorizedVariance.md) · [`tiecorrect`](tiecorrect.md) · [`tmax`](tmax.md) · [`tmean`](tmean.md) · [`tmin`](tmin.md) · [`trimboth`](trimboth.md)
<!-- END GENERATED -->

Slice a proportion of items from one end of a sample (`scipy.stats.trim1` parity).

## Details

- Drops `floor(proportiontocut · n)` values from `tail` (`'right'` by default, `'left'`) and returns the rest in ascending sorted order.
- `proportiontocut` is a non-negative number; `1` or more, or an empty input, returns `[]`.

## Examples

### Basic Examples

```ts
trim1([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 0.2); // => [1, 2, 3, 4, 5, 6, 7, 8]
trim1([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 0.2, 'left'); // => [3, 4, 5, 6, 7, 8, 9, 10]
```

## See Also

[`trimboth`](trimboth.md) trims both tails, and [`trimmedMean`](trimmedMean.md) averages the trimmed slice.
