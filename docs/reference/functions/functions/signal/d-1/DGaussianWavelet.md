# DGaussianWavelet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/wavelet-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/wavelet-families.ts)

**Surfaces:** functions export

**Usage**

```ts
DGaussianWavelet(n = 2): Wavelet
```

**See Also:** [`BattleLemarieWavelet`](../b-1/BattleLemarieWavelet.md) · [`BiorthogonalSplineWavelet`](../b-1/BiorthogonalSplineWavelet.md) · [`CDFWavelet`](../c-1/CDFWavelet.md) · [`CoifletWavelet`](../c-1/CoifletWavelet.md) · [`GaborWavelet`](../g-h/GaborWavelet.md) · [`MexicanHatWavelet`](../m-1/MexicanHatWavelet.md) · [`MeyerWavelet`](../m-1/MeyerWavelet.md) · [`MorletWavelet`](../m-1/MorletWavelet.md)
<!-- END GENERATED -->

Derivative-of-Gaussian wavelet.

## Details

- `DGaussianWavelet(n)` builds the wavelet `(-1)^(n+1) / sqrt(gamma(n + 1/2)) · dⁿ/dxⁿ exp(-x²/2)`.
- The order of the derivative runs from 1 to 60 (default 2, the Mexican hat).
- There is no scaling function: this family has only the wavelet in closed form.
- Returns a wavelet object with `family` `'DGaussian'` and `parameters` `[n]`.

## Examples

### Basic Examples

```ts
const w = DGaussianWavelet(3);
w.family; // => 'DGaussian'
w.parameters; // => [3]
```

## See Also

[`MexicanHatWavelet`](../m-1/MexicanHatWavelet.md) is the order-2 case with its own width parameter.
