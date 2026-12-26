# bartlettPSD

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/typed/signal-processing/power-spectrum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/typed/signal-processing/power-spectrum.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
bartlettPSD(samples: number[] | Float64Array<ArrayBufferLike>, opts?: { frameLength?: i32; } | undefined): { psd: number[]; frequencies: number[]; frameLength: number; }
bartlettPSD(samples: VectorMatrix, opts?: { frameLength?: i32; } | undefined): { psd: number[]; frequencies: number[]; frameLength: number; }
```

**See Also:** [`chirpZTransform`](../c-2/chirpZTransform.md) · [`goertzel`](../g/goertzel.md) · [`multiTaperPSD`](../m-2/multiTaperPSD.md) · [`welchPSD`](../w-z/welchPSD.md)
<!-- END GENERATED -->

Bartlett (non-overlapping) power spectral density by averaged periodograms.

## Details

- `samples` — Signal.
- `opts` — `{ frameLength }`.
- Returns `{ psd, frequencies, frameLength }`.

## Examples

### Basic Examples

```ts
bartlettPSD([1, 2, 3]).psd.length; // => 2
```

## See Also

[`welchPSD`](../w-z/welchPSD.md).
