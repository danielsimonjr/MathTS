# trimboth

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/trimmed-and-winsorized.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/trimmed-and-winsorized.ts)

**Surfaces:** functions export

**Usage**

```ts
trimboth(a: DescriptiveVector, proportiontocut: number): number[]
```

**See Also:** [`TrimmedVariance`](TrimmedVariance.md) · [`WinsorizedMean`](../w-z/WinsorizedMean.md) · [`WinsorizedVariance`](../w-z/WinsorizedVariance.md) · [`tiecorrect`](tiecorrect.md) · [`tmax`](tmax.md) · [`tmean`](tmean.md) · [`tmin`](tmin.md) · [`trim1`](trim1.md)
<!-- END GENERATED -->

Slice a proportion of items from both ends of a sample (`scipy.stats.trimboth` parity).

## Details

- Drops `k = floor(proportiontocut · n)` smallest and `k` largest values and returns the rest in ascending sorted order.
- `proportiontocut` is non-negative; a cut that covers everything throws.

## Examples

### Basic Examples

```ts
trimboth([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 0.2); // => [3, 4, 5, 6, 7, 8]
```

## See Also

[`trim1`](trim1.md) trims one tail.
