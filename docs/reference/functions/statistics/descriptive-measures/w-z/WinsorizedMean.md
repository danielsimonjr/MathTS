# WinsorizedMean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/trimmed-and-winsorized.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/trimmed-and-winsorized.ts)

**Surfaces:** functions export

**Usage**

```ts
WinsorizedMean(data: DescriptiveVector, f?: TailProportion): number
```

**See Also:** [`TrimmedVariance`](../t-v/TrimmedVariance.md) · [`WinsorizedVariance`](WinsorizedVariance.md) · [`tiecorrect`](../t-v/tiecorrect.md) · [`tmax`](../t-v/tmax.md) · [`tmean`](../t-v/tmean.md) · [`tmin`](../t-v/tmin.md) · [`trim1`](../t-v/trim1.md) · [`trimboth`](../t-v/trimboth.md)
<!-- END GENERATED -->

Winsorized mean of a sample (`WinsorizedMean` parity).

## Details

- Clamps the `floor(f1·n)` smallest values up to the next order statistic and the `floor(f2·n)` largest values down to the previous one, then averages.
- `f` defaults to `0.05` per tail; a symmetric number is in `[0, 0.5)` and `[f1, f2]` needs `f1 + f2 < 1`.
- A NaN or an empty input returns NaN.

## Examples

### Basic Examples

```ts
WinsorizedMean([1, 2, 3, 4, 5, 100], 0.2); // => 3.5
```

### Properties and Relations

Winsorizing clamps the tails; [`TrimmedVariance`](../t-v/TrimmedVariance.md) drops them.

## See Also

[`WinsorizedVariance`](WinsorizedVariance.md).
