# DiscreteWaveletPacketTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/wavelet-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/wavelet-data.ts)

**Surfaces:** functions export

**Usage**

```ts
DiscreteWaveletPacketTransform(data: unknown, wave: WaveletSpec = 'haar', refinement?: number): WaveletData
```

**See Also:** [`DiscreteWaveletTransform`](DiscreteWaveletTransform.md) · [`InverseWaveletTransform`](../i-1/InverseWaveletTransform.md) · [`LiftingWaveletTransform`](../l/LiftingWaveletTransform.md) · [`StationaryWaveletPacketTransform`](../s-1/StationaryWaveletPacketTransform.md) · [`StationaryWaveletTransform`](../s-1/StationaryWaveletTransform.md)
<!-- END GENERATED -->

Wavelet packet transform, which splits the highpass bands too.

## Details

- `DiscreteWaveletPacketTransform(data, wave?, refinement?)` transforms like `DiscreteWaveletTransform` and splits every band of each level, so a refinement of 2 holds 4 arrays, a refinement of 3 holds 8, and so on.
- The refinement defaults to `min(4, floor(log2(n) + 1/2))`.
- The `basis` of the result is the last level; `WaveletBestBasis` finds a better one.

## Examples

### Basic Examples

```ts
const p = DiscreteWaveletPacketTransform([1, 2, 3, 4], 'haar', 2);
p.basis; // => [[0, 0], [0, 1], [1, 0], [1, 1]]
p.coefficients[4]; // => [[1, 0], [-1]]
```

### Scope

```ts
const p = DiscreteWaveletPacketTransform([1, 2, 3, 4], 'haar', 1);
InverseWaveletTransform(p); // => [1, 2, 3, 4]
```

## See Also

[`DiscreteWaveletTransform`](DiscreteWaveletTransform.md) leaves the details alone, [`WaveletBestBasis`](../w-y/WaveletBestBasis.md) picks the low-cost nodes, and [`StationaryWaveletPacketTransform`](../s-1/StationaryWaveletPacketTransform.md) does the same without subsampling.
