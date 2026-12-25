# wavedec

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/wavelet-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/wavelet-transforms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
wavedec(x: number[], wavelet?: string, level?: number): number[][]
wavedec(x: VectorMatrix, wavelet?: string, level?: number): OutputMatrix[]
```

**See Also:** [`cwt`](../c-3/cwt.md) · [`idwt`](../i-1/idwt.md) · [`waverec`](waverec.md)
<!-- END GENERATED -->

Multilevel discrete wavelet decomposition as a plain list of bands.

## Details

- `wavedec(x, wavelet?, level?)` applies `dwt` to the approximation band `level` times and returns `[cA_level, cD_level, cD_{level-1}, …, cD_1]`, the order of PyWavelets.
- The wavelet defaults to `'haar'`; every wavelet of `SUPPORTED_WAVELETS` is supported. `level` must be an integer of at least 1.
- A matrix argument keeps its orientation in every band.

## Examples

### Basic Examples

```ts
wavedec([1, 2, 3, 4], 'haar', 2); // => [[5], [-2], [-1 / Math.sqrt(2), -1 / Math.sqrt(2)]]
```

### Properties & Relations

```ts
waverec(wavedec([1, 2, 3, 4], 'haar', 2), 'haar'); // => [1, 2, 3, 4]
```

## See Also

[`waverec`](waverec.md) reconstructs, and [`DiscreteWaveletTransform`](../d-1/DiscreteWaveletTransform.md) gives the same decomposition as indexed coefficients.
