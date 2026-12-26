# coherence

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/spectral/spectral-peaks.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/spectral/spectral-peaks.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
coherence(inputX: SampleInput, inputY: SampleInput, opts?: CsdOptions): { frequencies: number[]; coherence: number[]; }
```

**See Also:** [`csd`](csd.md) · [`findPeaks`](../f-1/findPeaks.md) · [`istft`](../i-3/istft.md) · [`peakWidths`](../p-1/peakWidths.md) · [`stft`](../s-2/stft.md)
<!-- END GENERATED -->

Magnitude-squared coherence of two signals.

## Details

- `coherence(x, y, opts?)` computes `|Pxy|² / (Pxx · Pyy)` per Welch frequency bin, in `[0, 1]`, with the cross-spectrum conventions of `csd` (SciPy `coherence`).
- The segment options are those of `pwelch`. Bins with zero power in either signal return 0.
- A single segment can give coherence near 1 even for unrelated signals. Use multiple segments when estimating the strength of a relationship.

## Examples

### Basic Examples

```ts
const result = coherence([1, 2, 1, 2], [1, 2, 1, 2]);
result.frequencies; // => [0, 0.25, 0.5]
result.coherence; // => [0, 1, 1]
```

### Possible Issues

An all-zero channel contributes no power at any frequency.

```ts
coherence([0, 0, 0, 0], [1, 2, 1, 2]).coherence; // => [0, 0, 0]
```

## See Also

[`csd`](csd.md) gives the complex cross spectrum that this normalizes, and [`cpsd`](cpsd.md) is the MATLAB convention of the same estimate.
