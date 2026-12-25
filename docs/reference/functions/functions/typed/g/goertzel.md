# goertzel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/typed/signal-processing/power-spectrum.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/typed/signal-processing/power-spectrum.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
goertzel(samples: number[] | Float64Array<ArrayBufferLike>, targetFreq: number, sampleRate: number): number
goertzel(samples: VectorMatrix, targetFreq: number, sampleRate: number): number
```

**See Also:** [`bartlettPSD`](../b-1/bartlettPSD.md) · [`chirpZTransform`](../c-2/chirpZTransform.md) · [`multiTaperPSD`](../m-2/multiTaperPSD.md) · [`welchPSD`](../w-z/welchPSD.md)
<!-- END GENERATED -->

Goertzel power `|X[k]|^2` at a single frequency.

## Details

- `samples` — Signal.
- `targetFreq`, `sampleRate` — Frequency and rate defining the bin.

## Examples

### Basic Examples

```ts
goertzel([1, 2, 3], 1, 2); // => 4
```

## See Also

[`chirpZTransform`](../c-2/chirpZTransform.md) evaluates many bins.
