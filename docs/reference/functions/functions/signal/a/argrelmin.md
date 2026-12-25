# argrelmin

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spectral/peak-analysis.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spectral/peak-analysis.ts)

**Surfaces:** functions export

**Usage**

```ts
argrelmin(data: SignalInput, opts?: ArgrelOptions): number[]
argrelmin(data: unknown, opts?: ArgrelOptions): number[] | [number[], number[]]
argrelmin(data: unknown, opts?: ArgrelOptions): number[] | [number[], number[]]
```

**See Also:** [`argrelextrema`](argrelextrema.md) · [`argrelmax`](argrelmax.md) · [`findPeaksCwt`](../f-1/findPeaksCwt.md) · [`peakProminences`](../p-1/peakProminences.md) · [`refinepeaks`](../r-1/refinepeaks.md)
<!-- END GENERATED -->

Relative minima of the data.

## Details

- `argrelmin(data, opts?)` returns the samples that are strictly smaller than their `order` neighbours on each side (default 1, SciPy `argrelmin`).

## Examples

### Basic Examples

```ts
argrelmin([2, 1, 0, 3, 2, 0, 1, 2]); // => [2, 5]
```

## See Also

[`argrelmax`](argrelmax.md) is the reflected form.
