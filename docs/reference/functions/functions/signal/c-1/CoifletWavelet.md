# CoifletWavelet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/wavelet-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/wavelet-families.ts)

**Surfaces:** functions export

**Usage**

```ts
CoifletWavelet(n = 2): Wavelet
```

**See Also:** [`BattleLemarieWavelet`](../b-1/BattleLemarieWavelet.md) · [`BiorthogonalSplineWavelet`](../b-1/BiorthogonalSplineWavelet.md) · [`CDFWavelet`](CDFWavelet.md) · [`DGaussianWavelet`](../d-1/DGaussianWavelet.md) · [`GaborWavelet`](../g-h/GaborWavelet.md) · [`MexicanHatWavelet`](../m-1/MexicanHatWavelet.md) · [`MeyerWavelet`](../m-1/MeyerWavelet.md) · [`MorletWavelet`](../m-1/MorletWavelet.md)
<!-- END GENERATED -->

Coiflet orthogonal wavelet.

## Details

- `CoifletWavelet(n)` builds the Coiflet of order `n`: an orthogonal wavelet whose scaling function, like the wavelet, has vanishing moments.
- The order runs from 1 to 5 (default 2) and the filters have `6 n` taps.
- Returns a wavelet object with `family` `'Coiflet'` and `parameters` `[n]`.

## Examples

### Basic Examples

```ts
const w = CoifletWavelet(3);
w.family; // => 'Coiflet'
w.parameters; // => [3]
```

## See Also

[`SymletWavelet`](../s-1/SymletWavelet.md) is the other nearly symmetric orthogonal family, and [`MeyerWavelet`](../m-1/MeyerWavelet.md) is orthogonal with a compact spectrum.
