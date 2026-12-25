# SymletWavelet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/wavelet-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/wavelet-families.ts)

**Surfaces:** functions export

**Usage**

```ts
SymletWavelet(n = 4): Wavelet
```

**See Also:** [`BattleLemarieWavelet`](../b-1/BattleLemarieWavelet.md) · [`BiorthogonalSplineWavelet`](../b-1/BiorthogonalSplineWavelet.md) · [`CDFWavelet`](../c-1/CDFWavelet.md) · [`CoifletWavelet`](../c-1/CoifletWavelet.md) · [`DGaussianWavelet`](../d-1/DGaussianWavelet.md) · [`GaborWavelet`](../g-h/GaborWavelet.md) · [`MexicanHatWavelet`](../m-1/MexicanHatWavelet.md) · [`MeyerWavelet`](../m-1/MeyerWavelet.md)
<!-- END GENERATED -->

Symlet orthogonal wavelet.

## Details

- `SymletWavelet(n)` builds the least asymmetric orthogonal wavelet with `n` vanishing moments and `2 n` filter taps.
- The order runs from 1 to 20 (default 4).
- Returns a wavelet object with `family` `'Symlet'` and `parameters` `[n]`.

## Examples

### Basic Examples

```ts
const w = SymletWavelet(4);
w.family; // => 'Symlet'
w.parameters; // => [4]
```

## See Also

[`CoifletWavelet`](../c-1/CoifletWavelet.md) also has vanishing moments on its scaling function, and [`DiscreteWaveletTransform`](../d-1/DiscreteWaveletTransform.md) is the transform that takes a wavelet object.
