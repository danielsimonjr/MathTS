# CDFWavelet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/wavelet-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/wavelet-families.ts)

**Surfaces:** functions export

**Usage**

```ts
CDFWavelet(type: '9/7' | '5/3' = '9/7'): Wavelet
```

**See Also:** [`BattleLemarieWavelet`](../b-1/BattleLemarieWavelet.md) · [`BiorthogonalSplineWavelet`](../b-1/BiorthogonalSplineWavelet.md) · [`CoifletWavelet`](CoifletWavelet.md) · [`DGaussianWavelet`](../d-1/DGaussianWavelet.md) · [`GaborWavelet`](../g-h/GaborWavelet.md) · [`MexicanHatWavelet`](../m-1/MexicanHatWavelet.md) · [`MeyerWavelet`](../m-1/MeyerWavelet.md) · [`MorletWavelet`](../m-1/MorletWavelet.md)
<!-- END GENERATED -->

Cohen–Daubechies–Feauveau wavelet of JPEG 2000.

## Details

- `CDFWavelet(type)` builds the JPEG 2000 wavelet; the type gives the filter lengths of the analysis (dual) and of the synthesis (primal) lowpass filter.
- The type is `'9/7'` (default, the lossy JPEG 2000 wavelet) or `'5/3'` (the lossless one); any other value throws.
- Returns a wavelet object with `family` `'CDF'` and `parameters` `[type]`.

## Examples

### Basic Examples

```ts
const w = CDFWavelet('5/3');
w.family; // => 'CDF'
w.parameters; // => ['5/3']
```

## See Also

[`BiorthogonalSplineWavelet`](../b-1/BiorthogonalSplineWavelet.md) is the general biorthogonal spline family and [`ReverseBiorthogonalSplineWavelet`](../r-1/ReverseBiorthogonalSplineWavelet.md) exchanges its filters.
