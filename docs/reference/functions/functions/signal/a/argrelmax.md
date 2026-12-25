# argrelmax

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spectral/peak-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spectral/peak-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
argrelmax(data: SignalInput, opts?: ArgrelOptions): number[]
argrelmax(data: unknown, opts?: ArgrelOptions): number[] | [number[], number[]]
argrelmax(data: unknown, opts?: ArgrelOptions): number[] | [number[], number[]]
```

**See Also:** [`argrelextrema`](argrelextrema.md) · [`argrelmin`](argrelmin.md) · [`findPeaksCwt`](../f-1/findPeaksCwt.md) · [`peakProminences`](../p-1/peakProminences.md) · [`refinepeaks`](../r-1/refinepeaks.md)
<!-- END GENERATED -->

Relative maxima of the data.

## Details

- `argrelmax(data, opts?)` returns the samples that are strictly larger than their `order` neighbours on each side (default 1, SciPy `argrelmax`).
- A flat top is no maximum; `findPeaks` finds those.

## Examples

### Basic Examples

```ts
argrelmax([2, 1, 2, 3, 2, 0, 1, 0]); // => [3, 6]
```

## See Also

[`argrelmin`](argrelmin.md) is the reflected form, and [`findPeaks`](../f-1/findPeaks.md) adds plateaus and filters.
