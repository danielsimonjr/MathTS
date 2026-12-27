# WinsorizedVariance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/trimmed-and-winsorized.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/trimmed-and-winsorized.ts)

**Surfaces:** functions export

**Usage**

```ts
WinsorizedVariance(data: DescriptiveVector, f?: TailProportion, opts?: RobustVarianceOptions): number
```

**See Also:** [`TrimmedVariance`](../t-v/TrimmedVariance.md) · [`WinsorizedMean`](WinsorizedMean.md) · [`tiecorrect`](../t-v/tiecorrect.md) · [`tmax`](../t-v/tmax.md) · [`tmean`](../t-v/tmean.md) · [`tmin`](../t-v/tmin.md) · [`trim1`](../t-v/trim1.md) · [`trimboth`](../t-v/trimboth.md)
<!-- END GENERATED -->

Winsorized sample variance of a sample (`WinsorizedVariance` parity).

## Details

- Clamps the `floor(f1·n)` smallest and `floor(f2·n)` largest order statistics to the adjacent interior values, then returns the sample variance (`ddof = 1` default).
- `f` defaults to `0.05` per tail; a symmetric number is in `[0, 0.5)` and `[f1, f2]` needs `f1 + f2 < 1`.
- A NaN in the input returns NaN.

## Examples

### Basic Examples

```ts
WinsorizedVariance([1, 2, 3, 4, 5, 100], 0.2); // => 1.9
```

## See Also

[`WinsorizedMean`](WinsorizedMean.md) and [`TrimmedVariance`](../t-v/TrimmedVariance.md).
