# argrelextrema

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spectral/peak-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spectral/peak-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
argrelextrema(data: SignalInput, comparator: (a: number, b: number) => boolean, opts?: ArgrelOptions): number[]
argrelextrema(data: unknown, comparator: (a: number, b: number) => boolean, opts?: ArgrelOptions): number[] | [number[], number[]]
argrelextrema(data: unknown, comparator: (a: number, b: number) => boolean, opts?: ArgrelOptions): number[] | [number[], number[]]
```

**See Also:** [`argrelmax`](argrelmax.md) · [`argrelmin`](argrelmin.md) · [`findPeaksCwt`](../f-1/findPeaksCwt.md) · [`peakProminences`](../p-1/peakProminences.md) · [`refinepeaks`](../r-1/refinepeaks.md)
<!-- END GENERATED -->

Relative extrema under a custom comparator.

## Details

- `argrelextrema(data, comparator, opts?)` returns the samples for which `comparator(sample, neighbour)` holds for the `order` neighbours on each side (default 1, SciPy `argrelextrema`).

## Examples

### Basic Examples

```ts
argrelextrema([2, 1, 2], (a, b) => a !== b); // => [1]
```

## See Also

[`argrelmax`](argrelmax.md) and [`argrelmin`](argrelmin.md) fix the comparator.
