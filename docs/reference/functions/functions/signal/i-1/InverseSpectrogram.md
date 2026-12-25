# InverseSpectrogram

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/spectral/inverse-spectrogram.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/spectral/inverse-spectrogram.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseSpectrogram(spectrogram: unknown, n?: number, d?: number, window?: PartitionWindow, opts?: InverseSpectrogramOptions): number[]
```

<!-- END GENERATED -->

Reconstruct a signal from its spectrogram.

## Details

- `InverseSpectrogram(spectrogram, n?, d?, window?, opts?)` rebuilds the signal from the partitioned transforms of the Wolfram `SpectrogramArray`, minimizing the error by Griffin-Lim (`method: 'GriffinLim'`, default) or by the single-phase SPSI update.

## Examples

### Basic Examples

```ts
InverseSpectrogram([
  [1, 2],
  [3, 4],
]).length; // => 3
```

## See Also

[`stftmag2sig`](../s-2/stftmag2sig.md) is the STFT-frame form of the same problem.
