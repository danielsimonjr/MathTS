# waverec

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/wavelet-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/wavelet-transforms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
waverec(bands: number[][], wavelet?: string): number[]
waverec(bands: VectorMatrix[] | VectorMatrix, wavelet?: string): OutputMatrix
waverec(bands: NativeMatrixInput<number[][]> | VectorMatrix[], wavelet?: string): number[] | OutputMatrix
```

**See Also:** [`cwt`](../c-3/cwt.md) · [`idwt`](../i-1/idwt.md) · [`wavedec`](wavedec.md)
<!-- END GENERATED -->

Inverse of the multilevel decomposition `wavedec`.

## Details

- `waverec(bands, wavelet?)` applies `idwt` from the coarsest approximation band up to the finest detail band and reconstructs the signal.
- `bands` must hold at least `[cA, cD]`; the wavelet defaults to `'haar'`.
- A matrix wavelet argument keeps its orientation.

## Examples

### Basic Examples

```ts
waverec(wavedec([1, 2, 3, 4], 'haar', 2), 'haar'); // => [1, 2, 3, 4]
```

## See Also

[`wavedec`](wavedec.md) is the forward transform and [`idwt`](../i-1/idwt.md) inverts one level.
