# WaveletFilterCoefficients

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/wavelet-filter-coefficients.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/wavelet-filter-coefficients.ts)

**Surfaces:** functions export

**Usage**

```ts
WaveletFilterCoefficients(wave: WaveletSpec, filter: WaveletFilterType = 'PrimalLowpass'): [index: number, value: number][]
```

<!-- END GENERATED -->

Filter coefficients of a wavelet as indexed pairs.

## Details

- `WaveletFilterCoefficients(wave, filter?)` returns the coefficients of one filter as `[index, value]` pairs in ascending order of the index.
- The filter is `'PrimalLowpass'` (default), `'PrimalHighpass'`, `'DualLowpass'` or `'DualHighpass'`; the filters of an orthogonal wavelet have the same primal and dual filters.
- The lowpass coefficients `a_n` sum to 1, so they are the orthonormal filters of `dwt` divided by `sqrt(2)`. The highpass coefficients are `b_n = (-1)^n a_{1 - n}`, with `a` the lowpass filter of the other side for a biorthogonal wavelet.
- The index starts at 0 for the Haar, Daubechies and symlet families, and at `-2 N` for the coiflet of order `N`.
- The wavelet is a name, `[family, order]`, or a wavelet object such as `CDFWavelet('5/3')`.

## Examples

### Basic Examples

```ts
WaveletFilterCoefficients('Haar'); // => [[0, 0.5], [1, 0.5]]
```

### Scope

```ts
WaveletFilterCoefficients(['Daubechies', 2], 'PrimalHighpass'); // => [[-2, -0.09150635094610965], [-1, -0.15849364905389032], [0, 0.5915063509461096], [1, -0.34150635094610965]]
```

## See Also

[`WaveletPsi`](WaveletPsi.md) evaluates the wavelet function, and [`WaveletPhi`](WaveletPhi.md) the scaling function, from these filters.
