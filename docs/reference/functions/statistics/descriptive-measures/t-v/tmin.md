# tmin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/trimmed-and-winsorized.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/trimmed-and-winsorized.ts)

**Surfaces:** functions export

**Usage**

```ts
tmin(a: DescriptiveVector, lowerlimit?: number | null, inclusiveOrOpts?: boolean | LimitExtremumOptions, opts?: TrimmedLimitOptions): number
```

**See Also:** [`TrimmedVariance`](TrimmedVariance.md) · [`WinsorizedMean`](../w-z/WinsorizedMean.md) · [`WinsorizedVariance`](../w-z/WinsorizedVariance.md) · [`tiecorrect`](tiecorrect.md) · [`tmax`](tmax.md) · [`tmean`](tmean.md) · [`trim1`](trim1.md) · [`trimboth`](trimboth.md)
<!-- END GENERATED -->

Trimmed minimum over values at or above `lowerlimit` (`scipy.stats.tmin` parity).

## Details

- `lowerlimit` null or omitted leaves the side unbounded.
- `inclusive` (default `true`) decides whether the limit itself counts; pass it as the third argument or inside an options object.
- `nanPolicy` is `'propagate'` (default), `'omit'`, or `'raise'`.
- No value inside the limits throws.

## Examples

### Basic Examples

```ts
tmin([1, 2, 3], 1.5); // => 2
```

## See Also

[`tmax`](tmax.md) and [`tmean`](tmean.md).
