# MeyerWavelet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/wavelets/wavelet-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/wavelets/wavelet-families.ts)

**Surfaces:** functions export

**Usage**

```ts
MeyerWavelet(n?: number, limit?: number): Wavelet
```

**See Also:** [`BattleLemarieWavelet`](../b-1/BattleLemarieWavelet.md) · [`BiorthogonalSplineWavelet`](../b-1/BiorthogonalSplineWavelet.md) · [`CDFWavelet`](../c-1/CDFWavelet.md) · [`CoifletWavelet`](../c-1/CoifletWavelet.md) · [`DGaussianWavelet`](../d-1/DGaussianWavelet.md) · [`GaborWavelet`](../g-h/GaborWavelet.md) · [`MexicanHatWavelet`](MexicanHatWavelet.md) · [`MorletWavelet`](MorletWavelet.md)
<!-- END GENERATED -->

Meyer orthogonal wavelet with a compact spectrum.

## Details

- `MeyerWavelet(n, limit)` builds the Meyer wavelet.
- The order of the transition polynomial runs from 1 to 20 (default 3, the polynomial `x^4 (35 - 84 x + 70 x^2 - 20 x^3)`).
- The filters are infinite; the coefficients with an index beyond `limit` (default 8) are left out, so the transforms invert only to the size of the first coefficient that is left out.
- Returns a wavelet object with `family` `'Meyer'` and `parameters` `[n, limit]`.

## Examples

### Basic Examples

```ts
const w = MeyerWavelet(2, 6);
w.family; // => 'Meyer'
w.parameters; // => [2, 6]
```

### Scope

```ts
const w = MeyerWavelet();
w.parameters; // => [3, 8]
```

## See Also

[`BattleLemarieWavelet`](../b-1/BattleLemarieWavelet.md) and [`ShannonWavelet`](../s-1/ShannonWavelet.md) are the other orthogonal families with truncated infinite filters, [`WaveletPsi`](../w-y/WaveletPsi.md) and [`WaveletPhi`](../w-y/WaveletPhi.md) give the functions, and [`WaveletFilterCoefficients`](../w-y/WaveletFilterCoefficients.md) gives the filters.
