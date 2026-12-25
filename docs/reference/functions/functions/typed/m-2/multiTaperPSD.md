# multiTaperPSD

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/power-spectrum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/power-spectrum.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
multiTaperPSD(samples: number[] | Float64Array<ArrayBufferLike>, opts?: { nfft?: i32; K?: i32; }): { psd: number[]; frequencies: number[]; }
multiTaperPSD(samples: VectorMatrix, opts?: { nfft?: i32; K?: i32; }): { psd: number[]; frequencies: number[]; }
```

**See Also:** [`bartlettPSD`](../b-1/bartlettPSD.md) · [`chirpZTransform`](../c-2/chirpZTransform.md) · [`goertzel`](../g/goertzel.md) · [`welchPSD`](../w-z/welchPSD.md)
<!-- END GENERATED -->
