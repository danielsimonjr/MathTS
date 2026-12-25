# WaveletThreshold

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/wavelet-shrinkage.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/wavelet-shrinkage.ts)

**Surfaces:** functions export

**Usage**

```ts
WaveletThreshold(data: WaveletData, threshold: WaveletThresholdSpec = 'Universal', indices?: readonly WaveletIndex[]): WaveletData
```

**See Also:** [`WaveletBestBasis`](WaveletBestBasis.md) · [`WaveletMapIndexed`](WaveletMapIndexed.md)
<!-- END GENERATED -->

Shrink the detail coefficients of a wavelet transform.

## Details

- `WaveletThreshold(data, threshold?, indices?)` applies a threshold function to the detail arrays of a wavelet transform; the coarse coefficients (index `[0, …, 0]`) do not change.
- The threshold is a named method, a number threshold, or `[function, value, …]`. Functions: `'Hard'` (keep above the threshold), `'Soft'` (shrink towards 0), `'PiecewiseGarrote'`, `'SmoothGarrote'` and `'Firm'`.
- Named methods: `'Universal'` (default, hard with `σ √(2 ln N)`), `'VisuShrink'` (soft, same threshold), `'SURE'` and `'SURELevel'` (hard with Stein's unbiased risk estimate), `'SUREShrink'` (soft), `'GCV'` and `'GCVLevel'` (soft, generalized cross validation, no noise level needed).
- `Firm` takes the rule or value plus `r` (positive) and `p` between 0 and 1; `SmoothGarrote` takes an `n` above 0.
- The noise level `σ` is the median absolute value of the finest details divided by 0.6745; the `…Level` rules take it from each array. `N` is the number of samples.
- `indices` limits the changed detail indices; the result is new wavelet data for `InverseWaveletTransform`.

## Examples

### Basic Examples

```ts
const d = DiscreteWaveletTransform([1, 2, 4, 8], 'haar', 1);
WaveletThreshold(d, ['Hard', 1]).coefficients; // => [[[0], [3 / Math.sqrt(2), 6 * Math.sqrt(2)]], [[1], [0, -2 * Math.sqrt(2)]]]
```

### Scope

```ts
const d = DiscreteWaveletTransform([1, 2, 4, 8], 'haar', 1);
WaveletThreshold(d, 'Universal').coefficients; // => [[[0], [3 / Math.sqrt(2), 6 * Math.sqrt(2)]], [[1], [0, 0]]]
```

## See Also

[`WaveletBestBasis`](WaveletBestBasis.md) picks a sparse basis for the packet transform, and [`InverseWaveletTransform`](../i-1/InverseWaveletTransform.md) reconstructs the shrunken data.
