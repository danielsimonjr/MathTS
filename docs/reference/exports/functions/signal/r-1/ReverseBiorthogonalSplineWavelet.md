# ReverseBiorthogonalSplineWavelet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`signal/src/signal/wavelets/wavelet-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/signal/src/signal/wavelets/wavelet-families.ts)

**Surfaces:** functions export

**Usage**

```ts
ReverseBiorthogonalSplineWavelet(n?: number, m?: number): Wavelet
```

**See Also:** [`BattleLemarieWavelet`](../b-1/BattleLemarieWavelet.md) · [`BiorthogonalSplineWavelet`](../b-1/BiorthogonalSplineWavelet.md) · [`CDFWavelet`](../c-1/CDFWavelet.md) · [`CoifletWavelet`](../c-1/CoifletWavelet.md) · [`DGaussianWavelet`](../d-1/DGaussianWavelet.md) · [`GaborWavelet`](../g-h/GaborWavelet.md) · [`MexicanHatWavelet`](../m-1/MexicanHatWavelet.md) · [`MeyerWavelet`](../m-1/MeyerWavelet.md)
<!-- END GENERATED -->

Reverse biorthogonal spline wavelet.

## Details

- `ReverseBiorthogonalSplineWavelet(n, m)` builds `BiorthogonalSplineWavelet(n, m)` with the primal and the dual filters exchanged.
- `n` and `m` go from 1 to 20 (defaults 4 and 2) and `n + m` must be even, otherwise the call throws a `RangeError`.
- Returns a wavelet object with `family` `'ReverseBiorthogonalSpline'` and `parameters` `[n, m]`.

## Examples

### Basic Examples

```ts
const w = ReverseBiorthogonalSplineWavelet(3, 5);
w.family; // => 'ReverseBiorthogonalSpline'
w.parameters; // => [3, 5]
```

## See Also

[`BiorthogonalSplineWavelet`](../b-1/BiorthogonalSplineWavelet.md) is the base family and [`CDFWavelet`](../c-1/CDFWavelet.md) is the JPEG 2000 member.
