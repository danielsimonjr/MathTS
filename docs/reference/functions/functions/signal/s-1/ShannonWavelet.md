# ShannonWavelet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/wavelet-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/wavelet-families.ts)

**Surfaces:** functions export

**Usage**

```ts
ShannonWavelet(limit = 10): Wavelet
```

**See Also:** [`BattleLemarieWavelet`](../b-1/BattleLemarieWavelet.md) · [`BiorthogonalSplineWavelet`](../b-1/BiorthogonalSplineWavelet.md) · [`CDFWavelet`](../c-1/CDFWavelet.md) · [`CoifletWavelet`](../c-1/CoifletWavelet.md) · [`DGaussianWavelet`](../d-1/DGaussianWavelet.md) · [`GaborWavelet`](../g-h/GaborWavelet.md) · [`MexicanHatWavelet`](../m-1/MexicanHatWavelet.md) · [`MeyerWavelet`](../m-1/MeyerWavelet.md)
<!-- END GENERATED -->

Shannon orthogonal wavelet of the ideal band filters.

## Details

- `ShannonWavelet(limit)` builds the wavelet with the scaling function `sinc(x)`.
- Its filters are infinite and decay slowly; the coefficients with an index beyond `limit` (default 10) are left out, so the transforms invert only to the size of the first coefficient that is left out.
- Returns a wavelet object with `family` `'Shannon'` and `parameters` `[limit]`.

## Examples

### Basic Examples

```ts
const w = ShannonWavelet();
w.family; // => 'Shannon'
w.parameters; // => [10]
```

## See Also

[`BattleLemarieWavelet`](../b-1/BattleLemarieWavelet.md) and [`MeyerWavelet`](../m-1/MeyerWavelet.md) are the other orthogonal families with truncated infinite filters, and [`WaveletFilterCoefficients`](../w-y/WaveletFilterCoefficients.md) gives the usable coefficients.
