# MorletWavelet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/wavelet-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/wavelet-families.ts)

**Surfaces:** functions export

**Usage**

```ts
MorletWavelet(): Wavelet
```

**See Also:** [`BattleLemarieWavelet`](../b-1/BattleLemarieWavelet.md) · [`BiorthogonalSplineWavelet`](../b-1/BiorthogonalSplineWavelet.md) · [`CDFWavelet`](../c-1/CDFWavelet.md) · [`CoifletWavelet`](../c-1/CoifletWavelet.md) · [`DGaussianWavelet`](../d-1/DGaussianWavelet.md) · [`GaborWavelet`](../g-h/GaborWavelet.md) · [`MexicanHatWavelet`](MexicanHatWavelet.md) · [`MeyerWavelet`](MeyerWavelet.md)
<!-- END GENERATED -->

Morlet wavelet, a real wavelet.

## Details

- `MorletWavelet()` builds the wavelet `π^(-1/4) cos(π sqrt(2 / ln 2) x) exp(-x²/2)`.
- It takes no parameters.
- There is no scaling function: this family has only the wavelet in closed form.
- Returns a wavelet object with `family` `'Morlet'` and empty `parameters`.

## Examples

### Basic Examples

```ts
const w = MorletWavelet();
w.family; // => 'Morlet'
w.parameters; // => []
```

## See Also

[`GaborWavelet`](../g-h/GaborWavelet.md) is the complex Gabor wavelet, and [`MexicanHatWavelet`](MexicanHatWavelet.md) is the other real closed-form family here.
