# peakWidths

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spectral/spectral-peaks.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spectral/spectral-peaks.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
peakWidths(x: readonly number[], peaks: readonly number[], relHeight?: number): number[]
peakWidths(x: VectorMatrix, peaks: SampleInput, relHeight?: number): OutputMatrix
peakWidths(x: readonly number[], peaks: VectorMatrix, relHeight?: number): OutputMatrix
```

**See Also:** [`coherence`](../c-2/coherence.md) · [`csd`](../c-2/csd.md) · [`findPeaks`](../f-1/findPeaks.md) · [`istft`](../i-3/istft.md) · [`stft`](../s-2/stft.md)
<!-- END GENERATED -->

Width of each peak at a relative height.

## Details

- `peakWidths(x, peaks, relHeight?)` measures, in samples, the width of each peak at `relHeight` (default 0.5) down from the peak toward its topographic bases, with linearly interpolated crossings (SciPy `peak_widths`).
- A `relHeight` above 1 never reaches below the bases; a sample lower than a neighbour has prominence 0, and so a width of 0.

## Examples

### Basic Examples

```ts
peakWidths([0, 3, 1, 4, 0], [1, 3]); // => [0.8333333333333334, 1.1666666666666665]
```

## See Also

[`peakProminences`](peakProminences.md) defines the bases, and [`findPeaks`](../f-1/findPeaks.md) can measure the widths in its own filters.
