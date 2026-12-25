# InverseWaveletTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/wavelet-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/wavelet-data.ts)

**Surfaces:** functions export

**Usage**

```ts
InverseWaveletTransform(data: WaveletData): WaveletCoefficients
```

**See Also:** [`DiscreteWaveletPacketTransform`](../d-1/DiscreteWaveletPacketTransform.md) · [`DiscreteWaveletTransform`](../d-1/DiscreteWaveletTransform.md) · [`LiftingWaveletTransform`](../l/LiftingWaveletTransform.md) · [`StationaryWaveletPacketTransform`](../s-1/StationaryWaveletPacketTransform.md) · [`StationaryWaveletTransform`](../s-1/StationaryWaveletTransform.md)
<!-- END GENERATED -->

Inverse of the tree wavelet transforms.

## Details

- `InverseWaveletTransform(data)` rebuilds the signal from the `basis` arrays of a transform result.
- It inverts `DiscreteWaveletTransform`, `DiscreteWaveletPacketTransform`, `StationaryWaveletTransform`, `StationaryWaveletPacketTransform` and `LiftingWaveletTransform`, also after `WaveletThreshold`, `WaveletMapIndexed` or `WaveletBestBasis`.
- The result has the shape of the original data.

## Examples

### Basic Examples

```ts
const d = DiscreteWaveletTransform([1, 2, 3, 4], 'haar', 1);
InverseWaveletTransform(d); // => [1, 2, 3, 4]
```

## See Also

[`DiscreteWaveletTransform`](../d-1/DiscreteWaveletTransform.md) is the forward transform, and [`WaveletThreshold`](../w-y/WaveletThreshold.md) changes the coefficients before the inverse.
