# multiTaperPSD

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/typed/signal-processing/power-spectrum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/typed/signal-processing/power-spectrum.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
multiTaperPSD(samples: number[] | Float64Array<ArrayBufferLike>, opts?: { nfft?: i32; K?: i32; } | undefined): { psd: number[]; frequencies: number[]; }
multiTaperPSD(samples: VectorMatrix, opts?: { nfft?: i32; K?: i32; } | undefined): { psd: number[]; frequencies: number[]; }
```

**See Also:** [`bartlettPSD`](../b-1/bartlettPSD.md) · [`chirpZTransform`](../c-2/chirpZTransform.md) · [`goertzel`](../g/goertzel.md) · [`welchPSD`](../w-z/welchPSD.md)
<!-- END GENERATED -->

Multi-taper (Thomson) PSD with K discrete prolate sequences approximated by Slepian cos-sum windows.

## Details

- `samples` — Signal.
- `opts` — `{ nfft, K }`; K defaults to 5 taper orders.
- The final PSD is the mean of the K tapered periodograms.

## Examples

### Basic Examples

```ts
multiTaperPSD([1, 2, 3]).psd.length; // => 3
```

## See Also

[`welchPSD`](../w-z/welchPSD.md).
