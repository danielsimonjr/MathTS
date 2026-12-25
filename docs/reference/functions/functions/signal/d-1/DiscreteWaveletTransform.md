# DiscreteWaveletTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/wavelet-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/wavelet-data.ts)

**Surfaces:** functions export

**Usage**

```ts
DiscreteWaveletTransform(data: unknown, wave: WaveletSpec = 'haar', refinement?: number): WaveletData
```

**See Also:** [`DiscreteWaveletPacketTransform`](DiscreteWaveletPacketTransform.md) · [`InverseWaveletTransform`](../i-1/InverseWaveletTransform.md) · [`LiftingWaveletTransform`](../l/LiftingWaveletTransform.md) · [`StationaryWaveletPacketTransform`](../s-1/StationaryWaveletPacketTransform.md) · [`StationaryWaveletTransform`](../s-1/StationaryWaveletTransform.md)
<!-- END GENERATED -->

Wavelet transform with a tree of coefficients.

## Details

- `DiscreteWaveletTransform(data, wave?, refinement?)` splits the approximation band of every level again and leaves the details alone.
- The result holds the coefficients as `[index, values]` pairs: `[0]` (lowpass) and `[1]` (highpass) of level 1, `[0, 0]`, `[0, 1]`, … of level 2, and so on. A matrix is split along both dimensions, which gives the indices 0 to 3; index `2 r + c` is highpass along the first dimension for `r = 1` and along the second one for `c = 1`.
- The refinement runs from 1 to 30 levels and defaults to `floor(log2(n) + 1/2)`; data whose size is not a multiple of `2^refinement` is continued periodically.
- The `basis` of the result is the last level.

## Examples

### Basic Examples

```ts
const d = DiscreteWaveletTransform([1, 2, 3, 4], 'haar', 1);
d.coefficients; // => [[[0], [3 / Math.sqrt(2), 7 / Math.sqrt(2)]], [[1], [-1 / Math.sqrt(2), -1 / Math.sqrt(2)]]]
```

### Scope

```ts
const d = DiscreteWaveletTransform([1, 2, 3, 4], 'haar', 1);
InverseWaveletTransform(d); // => [1, 2, 3, 4]
```

## See Also

[`DiscreteWaveletPacketTransform`](DiscreteWaveletPacketTransform.md) splits the highpass bands too, [`InverseWaveletTransform`](../i-1/InverseWaveletTransform.md) inverts the transform, and [`wavedec`](../w-y/wavedec.md) gives the same decomposition as a plain list of bands.
