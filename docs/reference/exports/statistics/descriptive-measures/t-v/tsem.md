# tsem

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/trimmed-and-winsorized.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/trimmed-and-winsorized.ts)

**Surfaces:** functions export

**Usage**

```ts
tsem(a: DescriptiveVector, limits?: TrimLimits | null, inclusive?: TrimInclusive, ddof?: number, opts?: TrimmedLimitOptions): number
```

**See Also:** [`TrimmedVariance`](TrimmedVariance.md) · [`WinsorizedMean`](../w-z/WinsorizedMean.md) · [`WinsorizedVariance`](../w-z/WinsorizedVariance.md) · [`tiecorrect`](tiecorrect.md) · [`tmax`](tmax.md) · [`tmean`](tmean.md) · [`tmin`](tmin.md) · [`trim1`](trim1.md)
<!-- END GENERATED -->

Trimmed standard error of the mean over values inside limits (`scipy.stats.tsem` parity).

## Details

- Returns `sqrt(tvar / n)` over the kept values.
- Shares the `limits`, `inclusive`, `ddof` (default `1`), and `nanPolicy` options of [`tvar`](tvar.md).

## Examples

### Basic Examples

```ts
tsem([1, 2, 3, 4, 5], [2, 4]); // => 0.5773502691896257
```

## See Also

[`tstd`](tstd.md) and [`sem`](../s/sem.md).
