# BiorthogonalSplineWavelet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/wavelets/wavelet-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/wavelets/wavelet-families.ts)

**Surfaces:** functions export

**Usage**

```ts
BiorthogonalSplineWavelet(n?: number, m?: number): Wavelet
```

**See Also:** [`BattleLemarieWavelet`](BattleLemarieWavelet.md) · [`CDFWavelet`](../c-1/CDFWavelet.md) · [`CoifletWavelet`](../c-1/CoifletWavelet.md) · [`DGaussianWavelet`](../d-1/DGaussianWavelet.md) · [`GaborWavelet`](../g-h/GaborWavelet.md) · [`MexicanHatWavelet`](../m-1/MexicanHatWavelet.md) · [`MeyerWavelet`](../m-1/MeyerWavelet.md) · [`MorletWavelet`](../m-1/MorletWavelet.md)
<!-- END GENERATED -->

Cohen–Daubechies–Feauveau biorthogonal spline wavelet.

## Details

- `BiorthogonalSplineWavelet(n, m)` builds the biorthogonal spline of Cohen, Daubechies and Feauveau: the primal scaling function is the B-spline of order `n`, and the dual lowpass filter has a zero of order `m` at the Nyquist frequency.
- It is PyWavelets `bior<n>.<m>` for `n <= 3`.
- `n` and `m` go from 1 to 20 (defaults 4 and 2) and `n + m` must be even, otherwise the call throws a `RangeError`.
- Returns a wavelet object with `family` `'BiorthogonalSpline'` and `parameters` `[n, m]`.

## Examples

### Basic Examples

```ts
const w = BiorthogonalSplineWavelet(2, 4);
w.family; // => 'BiorthogonalSpline'
w.parameters; // => [2, 4]
```

## See Also

[`ReverseBiorthogonalSplineWavelet`](../r-1/ReverseBiorthogonalSplineWavelet.md) exchanges the primal and the dual filters, and [`CDFWavelet`](../c-1/CDFWavelet.md) is the 9/7 and 5/3 JPEG 2000 member of the same family.
