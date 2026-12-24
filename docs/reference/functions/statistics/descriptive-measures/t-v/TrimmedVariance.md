# TrimmedVariance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/trimmed-and-winsorized.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/trimmed-and-winsorized.ts)

**Surfaces:** functions export

**Usage**

```ts
TrimmedVariance(data: DescriptiveVector, f?: TailProportion, opts?: RobustVarianceOptions): number
```

**See Also:** [`WinsorizedMean`](../w-z/WinsorizedMean.md) · [`WinsorizedVariance`](../w-z/WinsorizedVariance.md) · [`tiecorrect`](tiecorrect.md) · [`tmax`](tmax.md) · [`tmean`](tmean.md) · [`tmin`](tmin.md) · [`trim1`](trim1.md) · [`trimboth`](trimboth.md)
<!-- END GENERATED -->

Trimmed sample variance after dropping the tail fractions (`TrimmedVariance` parity).

## Details

- Drops `floor(f1·n)` smallest and `floor(f2·n)` largest values, then returns the sample variance with `{ ddof: 1 }` default.
- `f` defaults to `0.05` per tail; a symmetric number is in `[0, 0.5)` and `[f1, f2]` needs `f1 + f2 < 1`.
- A NaN in the input returns NaN; a fraction pair that removes all observations throws.

## Examples

### Basic Examples

```ts
TrimmedVariance([1, 2, 3, 4, 5, 100], 0.2); // => 1.6666666666666667
```

## See Also

[`WinsorizedVariance`](../w-z/WinsorizedVariance.md) clamps instead of dropping, and [`tvar`](tvar.md) filters by value.
