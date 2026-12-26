# tmean

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/trimmed-and-winsorized.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/trimmed-and-winsorized.ts)

**Surfaces:** functions export

**Usage**

```ts
tmean(a: DescriptiveVector, limits?: TrimLimits | null, inclusive?: TrimInclusive, opts?: TrimmedLimitOptions): number
```

**See Also:** [`TrimmedVariance`](TrimmedVariance.md) · [`WinsorizedMean`](../w-z/WinsorizedMean.md) · [`WinsorizedVariance`](../w-z/WinsorizedVariance.md) · [`tiecorrect`](tiecorrect.md) · [`tmax`](tmax.md) · [`tmin`](tmin.md) · [`trim1`](trim1.md) · [`trimboth`](trimboth.md)
<!-- END GENERATED -->

Trimmed mean over the values inside explicit `[lower, upper]` limits (`scipy.stats.tmean` parity).

## Details

- `limits` sides may be `null` to leave a side unbounded; `inclusive` flags (default `[true, true]`) decide whether the boundary values count.
- `nanPolicy` is `'propagate'` (default, NaN returns NaN), `'omit'`, or `'raise'`.
- No value inside the limits throws.

## Examples

### Basic Examples

```ts
tmean([1, 2, 3, 4, 5], [2, 4]); // => 3
```

### Properties and Relations

`tmean` filters by value bounds; [`trimmedMean`](trimmedMean.md) drops a tail proportion instead.

## See Also

[`trimmedMean`](trimmedMean.md), [`tvar`](tvar.md), and [`tstd`](tstd.md).
