# MexicanHatWavelet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/wavelet-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/wavelet-families.ts)

**Surfaces:** functions export

**Usage**

```ts
MexicanHatWavelet(sigma = 1): Wavelet
```

**See Also:** [`BattleLemarieWavelet`](../b-1/BattleLemarieWavelet.md) · [`BiorthogonalSplineWavelet`](../b-1/BiorthogonalSplineWavelet.md) · [`CDFWavelet`](../c-1/CDFWavelet.md) · [`CoifletWavelet`](../c-1/CoifletWavelet.md) · [`DGaussianWavelet`](../d-1/DGaussianWavelet.md) · [`GaborWavelet`](../g-h/GaborWavelet.md) · [`MeyerWavelet`](MeyerWavelet.md) · [`MorletWavelet`](MorletWavelet.md)
<!-- END GENERATED -->

Mexican hat (Ricker) wavelet.

## Details

- `MexicanHatWavelet(sigma)` builds the wavelet `2 / (sqrt(3 σ) π^(1/4)) · (1 - x²/σ²) exp(-x² / (2 σ²))`.
- `sigma` is the width and must be positive (default 1).
- There is no scaling function: this family has only the wavelet in closed form.
- Returns a wavelet object with `family` `'MexicanHat'` and `parameters` `[sigma]`.

## Examples

### Basic Examples

```ts
const w = MexicanHatWavelet();
w.family; // => 'MexicanHat'
w.parameters; // => [1]
```

## See Also

[`DGaussianWavelet`](../d-1/DGaussianWavelet.md) generalizes this wavelet to every derivative order.
