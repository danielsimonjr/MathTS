# GaborWavelet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/wavelet-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/wavelet-families.ts)

**Surfaces:** functions export

**Usage**

```ts
GaborWavelet(w = 6): Wavelet
```

**See Also:** [`BattleLemarieWavelet`](../b-1/BattleLemarieWavelet.md) · [`BiorthogonalSplineWavelet`](../b-1/BiorthogonalSplineWavelet.md) · [`CDFWavelet`](../c-1/CDFWavelet.md) · [`CoifletWavelet`](../c-1/CoifletWavelet.md) · [`DGaussianWavelet`](../d-1/DGaussianWavelet.md) · [`MexicanHatWavelet`](../m-1/MexicanHatWavelet.md) · [`MeyerWavelet`](../m-1/MeyerWavelet.md) · [`MorletWavelet`](../m-1/MorletWavelet.md)
<!-- END GENERATED -->

Gabor wavelet, a complex wavelet.

## Details

- `GaborWavelet(w)` builds the wavelet `π^(-1/4) exp(i w x) exp(-x²/2)`.
- `w` is the angular frequency; it must be positive (default 6).
- There is no scaling function: this family has only the wavelet in closed form.
- Returns a wavelet object with `family` `'Gabor'` and `parameters` `[w]`.

## Examples

### Basic Examples

```ts
const w = GaborWavelet(5);
w.family; // => 'Gabor'
w.parameters; // => [5]
```

## See Also

[`MorletWavelet`](../m-1/MorletWavelet.md) is the real Morlet wavelet, and [`PaulWavelet`](../p-1/PaulWavelet.md) is the other complex closed-form family.
