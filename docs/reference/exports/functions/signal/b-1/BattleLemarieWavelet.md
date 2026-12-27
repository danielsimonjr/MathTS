# BattleLemarieWavelet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/wavelets/wavelet-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/wavelets/wavelet-families.ts)

**Surfaces:** functions export

**Usage**

```ts
BattleLemarieWavelet(n?: number, limit?: number): Wavelet
```

**See Also:** [`BiorthogonalSplineWavelet`](BiorthogonalSplineWavelet.md) · [`CDFWavelet`](../c-1/CDFWavelet.md) · [`CoifletWavelet`](../c-1/CoifletWavelet.md) · [`DGaussianWavelet`](../d-1/DGaussianWavelet.md) · [`GaborWavelet`](../g-h/GaborWavelet.md) · [`MexicanHatWavelet`](../m-1/MexicanHatWavelet.md) · [`MeyerWavelet`](../m-1/MeyerWavelet.md) · [`MorletWavelet`](../m-1/MorletWavelet.md)
<!-- END GENERATED -->

Battle–Lemarié orthogonal spline wavelet.

## Details

- `BattleLemarieWavelet(n, limit)` builds the wavelet of the splines of degree `n` (1 to 14, default 3).
- The filters are infinite; the coefficients with an index beyond `limit` (default 10) are left out, so the transforms invert only to the size of the first coefficient that is left out.
- Returns a frozen wavelet object with `family` `'BattleLemarie'` and `parameters` `[n, limit]`; pass it to `WaveletPhi`, `WaveletPsi`, `WaveletFilterCoefficients` or a wavelet transform.

## Examples

### Basic Examples

```ts
const w = BattleLemarieWavelet(2);
w.family; // => 'BattleLemarie'
w.parameters; // => [2, 10]
```

## See Also

[`MeyerWavelet`](../m-1/MeyerWavelet.md) and [`ShannonWavelet`](../s-1/ShannonWavelet.md) are the other orthogonal families with truncated infinite filters, and [`WaveletFilterCoefficients`](../w-y/WaveletFilterCoefficients.md) gives the usable filter coefficients.
