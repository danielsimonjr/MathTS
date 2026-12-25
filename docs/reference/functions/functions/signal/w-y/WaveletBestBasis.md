# WaveletBestBasis

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/wavelet-shrinkage.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/wavelet-shrinkage.ts)

**Surfaces:** functions export

**Usage**

```ts
WaveletBestBasis(data: WaveletData, cost: BestBasisCost = 'ShannonEntropy'): WaveletData
```

**See Also:** [`WaveletMapIndexed`](WaveletMapIndexed.md) · [`WaveletThreshold`](WaveletThreshold.md)
<!-- END GENERATED -->

Best basis of a wavelet packet transform.

## Details

- `WaveletBestBasis(data, cost?)` finds the set of tree nodes that represents the data with the least total cost: a node is split only when its children cost less (Coifman and Wickerhauser, 1992).
- The cost is `'ShannonEntropy'` (default, `-Σ x² ln x²`), `'LogEnergy'` (`Σ ln x²` over the nonzero values), `['Norm', p]` (`Σ |x|^p`), `['Threshold', δ]` (the number of values above `δ`), or an additive function of a list of coefficients.
- `data` must be the result of `DiscreteWaveletPacketTransform` or `StationaryWaveletPacketTransform`; the result keeps the coefficients and states the new `basis`.

## Examples

### Basic Examples

```ts
const p = DiscreteWaveletPacketTransform([1, 8, 1, 1, 1, 8, 1, 1], 'haar', 2);
WaveletBestBasis(p).basis; // => [[0], [1]]
```

## See Also

[`DiscreteWaveletPacketTransform`](../d-1/DiscreteWaveletPacketTransform.md) makes the tree whose nodes this chooses from, and [`InverseWaveletTransform`](../i-1/InverseWaveletTransform.md) reads the best basis back.
