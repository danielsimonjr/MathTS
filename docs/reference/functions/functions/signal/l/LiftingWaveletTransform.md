# LiftingWaveletTransform

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/wavelet-data.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/wavelet-data.ts)

**Surfaces:** functions export

**Usage**

```ts
LiftingWaveletTransform(data: unknown, wave: WaveletSpec = 'haar', refinement?: number, opts?: { method?: 'IntegerLifting' }): WaveletData
```

**See Also:** [`DiscreteWaveletPacketTransform`](../d-1/DiscreteWaveletPacketTransform.md) · [`DiscreteWaveletTransform`](../d-1/DiscreteWaveletTransform.md) · [`InverseWaveletTransform`](../i-1/InverseWaveletTransform.md) · [`StationaryWaveletPacketTransform`](../s-1/StationaryWaveletPacketTransform.md) · [`StationaryWaveletTransform`](../s-1/StationaryWaveletTransform.md)
<!-- END GENERATED -->

Wavelet transform by lifting steps.

## Details

- `LiftingWaveletTransform(data, wave?, refinement?, opts?)` factors the filters into predict and update steps; without the method option the result equals `DiscreteWaveletTransform`.
- With `{ method: 'IntegerLifting' }` each step is rounded and the last scaling is left out: integer data gives integer coefficients, and the inverse is exact.
- The wavelet must have finite filters (default `'haar'`); integer data is required for `'IntegerLifting'`.

## Examples

### Basic Examples

```ts
const l = LiftingWaveletTransform([1, 2, 3, 5], 'haar', 1);
l.transform; // => 'LiftingWaveletTransform'
l.coefficients; // => [[[0], [3 / Math.sqrt(2), 8 / Math.sqrt(2)]], [[1], [-1 / Math.sqrt(2), -Math.sqrt(2)]]]
```

### Scope

```ts
const l = LiftingWaveletTransform([1, 2, 3, 5], 'haar', 1, { method: 'IntegerLifting' });
l.transform; // => 'IntegerLifting'
l.coefficients; // => [[[0], [2, 4]], [[1], [-1, -2]]]
```

## See Also

[`DiscreteWaveletTransform`](../d-1/DiscreteWaveletTransform.md) is the filter-bank form, and [`InverseWaveletTransform`](../i-1/InverseWaveletTransform.md) reads the result back.
