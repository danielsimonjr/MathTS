# tvar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/trimmed-and-winsorized.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/trimmed-and-winsorized.ts)

**Surfaces:** functions export

**Usage**

```ts
tvar(a: DescriptiveVector, limits?: TrimLimits | null, inclusive?: TrimInclusive, ddof?: number, opts?: TrimmedLimitOptions): number
```

**See Also:** [`TrimmedVariance`](TrimmedVariance.md) · [`WinsorizedMean`](../w-z/WinsorizedMean.md) · [`WinsorizedVariance`](../w-z/WinsorizedVariance.md) · [`tiecorrect`](tiecorrect.md) · [`tmax`](tmax.md) · [`tmean`](tmean.md) · [`tmin`](tmin.md) · [`trim1`](trim1.md)
<!-- END GENERATED -->

Trimmed variance over values inside explicit `[lower, upper]` limits (`scipy.stats.tvar` parity).

## Details

- The variance is the unbiased sample variance (`ddof = 1` default, non-negative integer).
- `limits` sides may be `null`; `inclusive` flags (default `[true, true]`) decide whether the boundary values count.
- `nanPolicy` is `'propagate'` (default), `'omit'`, or `'raise'`.
- No value inside the limits throws.

## Examples

### Basic Examples

```ts
tvar([1, 2, 3, 4, 5], [2, 4]); // => 1
```

## See Also

[`tstd`](tstd.md) and [`TrimmedVariance`](TrimmedVariance.md) trim a proportion instead of by value.
