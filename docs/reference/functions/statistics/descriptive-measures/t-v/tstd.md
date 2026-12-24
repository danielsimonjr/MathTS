# tstd

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/trimmed-and-winsorized.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/trimmed-and-winsorized.ts)

**Surfaces:** functions export

**Usage**

```ts
tstd(a: DescriptiveVector, limits?: TrimLimits | null, inclusive?: TrimInclusive, ddof?: number, opts?: TrimmedLimitOptions): number
```

**See Also:** [`TrimmedVariance`](TrimmedVariance.md) · [`WinsorizedMean`](../w-z/WinsorizedMean.md) · [`WinsorizedVariance`](../w-z/WinsorizedVariance.md) · [`tiecorrect`](tiecorrect.md) · [`tmax`](tmax.md) · [`tmean`](tmean.md) · [`tmin`](tmin.md) · [`trim1`](trim1.md)
<!-- END GENERATED -->

Trimmed standard deviation over values inside limits (`scipy.stats.tstd` parity).

## Details

- The square root of [`tvar`](tvar.md)'s variance, with the same `limits`, `inclusive` (default `[true, true]`), `ddof` (default `1`), and `nanPolicy` options.
- No value inside the limits throws.

## Examples

### Basic Examples

```ts
tstd([1, 2, 3, 4, 5], [2, 4]); // => 1
```

## See Also

[`tvar`](tvar.md) and [`tsem`](tsem.md).
