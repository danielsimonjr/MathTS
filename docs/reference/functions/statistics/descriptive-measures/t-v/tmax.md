# tmax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-statistics`](https://www.npmjs.com/package/@danielsimonjr/mathts-statistics)

**Source:** [`statistics/src/descriptive-measures/trimmed-and-winsorized.ts`](https://github.com/danielsimonjr/MathTS/blob/main/statistics/src/descriptive-measures/trimmed-and-winsorized.ts)

**Surfaces:** functions export

**Usage**

```ts
tmax(a: DescriptiveVector, upperlimit?: number | null, inclusiveOrOpts?: boolean | LimitExtremumOptions, opts?: TrimmedLimitOptions): number
```

**See Also:** [`TrimmedVariance`](TrimmedVariance.md) · [`WinsorizedMean`](../w-z/WinsorizedMean.md) · [`WinsorizedVariance`](../w-z/WinsorizedVariance.md) · [`tiecorrect`](tiecorrect.md) · [`tmean`](tmean.md) · [`tmin`](tmin.md) · [`trim1`](trim1.md) · [`trimboth`](trimboth.md)
<!-- END GENERATED -->

Trimmed maximum over values at or below `upperlimit` (`scipy.stats.tmax` parity).

## Details

- `upperlimit` null or omitted leaves the side unbounded.
- `inclusive` (default `true`) decides whether the limit itself counts; pass it as the third argument or inside an options object.
- `nanPolicy` is `'propagate'` (default), `'omit'`, or `'raise'`.
- No value inside the limits throws.

## Examples

### Basic Examples

```ts
tmax([1, 2, 3], 2.5); // => 2
```

## See Also

[`tmin`](tmin.md) and [`tmean`](tmean.md).
