# StationaryWaveletPacketTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/wavelet-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/wavelet-data.ts)

**Surfaces:** functions export

**Usage**

```ts
StationaryWaveletPacketTransform(data: unknown, wave: WaveletSpec = 'haar', refinement?: number): WaveletData
```

**See Also:** [`DiscreteWaveletPacketTransform`](../d-1/DiscreteWaveletPacketTransform.md) · [`DiscreteWaveletTransform`](../d-1/DiscreteWaveletTransform.md) · [`InverseWaveletTransform`](../i-1/InverseWaveletTransform.md) · [`LiftingWaveletTransform`](../l/LiftingWaveletTransform.md) · [`StationaryWaveletTransform`](StationaryWaveletTransform.md)
<!-- END GENERATED -->

Undecimated wavelet packet transform.

## Details

- `StationaryWaveletPacketTransform(data, wave?, refinement?)` transforms like `DiscreteWaveletPacketTransform` and keeps every array at the size of the data.
- The refinement defaults to `min(4, floor(log2(n) + 1/2))`; there is no subsampling, so the data can have any size.

## Examples

### Basic Examples

```ts
const p = StationaryWaveletPacketTransform([1, 2, 3, 4], 'haar', 1);
p.transform; // => 'StationaryWaveletPacketTransform'
p.coefficients.length; // => 2
```

## See Also

[`DiscreteWaveletPacketTransform`](../d-1/DiscreteWaveletPacketTransform.md) subsamples each level, and [`StationaryWaveletTransform`](StationaryWaveletTransform.md) leaves the details alone.
