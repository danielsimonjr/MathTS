# PaulWavelet

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/wavelet-families.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/wavelet-families.ts)

**Surfaces:** functions export

**Usage**

```ts
PaulWavelet(n = 4): Wavelet
```

**See Also:** [`BattleLemarieWavelet`](../b-1/BattleLemarieWavelet.md) · [`BiorthogonalSplineWavelet`](../b-1/BiorthogonalSplineWavelet.md) · [`CDFWavelet`](../c-1/CDFWavelet.md) · [`CoifletWavelet`](../c-1/CoifletWavelet.md) · [`DGaussianWavelet`](../d-1/DGaussianWavelet.md) · [`GaborWavelet`](../g-h/GaborWavelet.md) · [`MexicanHatWavelet`](../m-1/MexicanHatWavelet.md) · [`MeyerWavelet`](../m-1/MeyerWavelet.md)
<!-- END GENERATED -->

Paul wavelet, a complex wavelet.

## Details

- `PaulWavelet(n)` builds the wavelet `2ⁿ iⁿ n! / sqrt(π (2n)!) · (1 - i x)^(-(n+1))`.
- The order runs from 1 to 60 (default 4).
- There is no scaling function: this family has only the wavelet in closed form.
- Returns a wavelet object with `family` `'Paul'` and `parameters` `[n]`.

## Examples

### Basic Examples

```ts
const w = PaulWavelet(2);
w.family; // => 'Paul'
w.parameters; // => [2]
```

## See Also

[`GaborWavelet`](../g-h/GaborWavelet.md) is the other complex closed-form family, and [`MorletWavelet`](../m-1/MorletWavelet.md) is the real Morlet wavelet.
