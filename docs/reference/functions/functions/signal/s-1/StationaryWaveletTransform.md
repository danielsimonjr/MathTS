# StationaryWaveletTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/wavelet-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/wavelet-data.ts)

**Surfaces:** functions export

**Usage**

```ts
StationaryWaveletTransform(data: unknown, wave: WaveletSpec = 'haar', refinement?: number): WaveletData
```

**See Also:** [`DiscreteWaveletPacketTransform`](../d-1/DiscreteWaveletPacketTransform.md) · [`DiscreteWaveletTransform`](../d-1/DiscreteWaveletTransform.md) · [`InverseWaveletTransform`](../i-1/InverseWaveletTransform.md) · [`LiftingWaveletTransform`](../l/LiftingWaveletTransform.md) · [`StationaryWaveletPacketTransform`](StationaryWaveletPacketTransform.md)
<!-- END GENERATED -->

Wavelet transform without subsampling.

## Details

- `StationaryWaveletTransform(data, wave?, refinement?)` is the undecimated transform: each coefficient array has the size of the data.
- A shift of periodic data shifts the coefficients, because there is no subsampling.
- The refinement defaults to `floor(log2(n) + 1/2)` and the data can have any size; the arrays gain a factor `√2` per level, as `pywt.swt` does.

## Examples

### Basic Examples

```ts
const s = StationaryWaveletTransform([1, 2, 3, 4], 'haar', 1);
s.coefficients[0][1].length; // => 4
```

## See Also

[`DiscreteWaveletTransform`](../d-1/DiscreteWaveletTransform.md) subsamples each level, and [`StationaryWaveletPacketTransform`](StationaryWaveletPacketTransform.md) is its packet form.
