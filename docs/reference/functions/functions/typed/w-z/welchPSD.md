# welchPSD

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/typed/signal-processing/power-spectrum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/typed/signal-processing/power-spectrum.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
welchPSD(samples: number[] | Float64Array<ArrayBufferLike>, options?: WelchPsdOptions | undefined): { psd: number[]; frequencies: number[]; frameLength: number; }
welchPSD(samples: VectorMatrix, options?: WelchPsdOptions | undefined): { psd: number[]; frequencies: number[]; frameLength: number; }
```

**See Also:** [`bartlettPSD`](../b-1/bartlettPSD.md) · [`chirpZTransform`](../c-2/chirpZTransform.md) · [`goertzel`](../g/goertzel.md) · [`multiTaperPSD`](../m-2/multiTaperPSD.md)
<!-- END GENERATED -->

Welch power spectral density over overlapping windowed segments.

## Details

- `samples` — Signal.
- `options` — `{ frameLength, overlap, window }`; the default frame is 256 clamped to the signal, overlap half of it.
- Returns `{ psd, frequencies, frameLength }`.

## Examples

### Basic Examples

```ts
welchPSD([1, 2, 3]).psd.length; // => 2
```

## See Also

[`bartlettPSD`](../b-1/bartlettPSD.md) is the non-overlapping form.
