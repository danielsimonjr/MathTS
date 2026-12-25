# WaveletMapIndexed

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/wavelet-shrinkage.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/wavelet-shrinkage.ts)

**Surfaces:** functions export

**Usage**

```ts
WaveletMapIndexed(f: (coefficients: WaveletCoefficients, index: WaveletIndex) => WaveletCoefficients, data: WaveletData, indices?: readonly WaveletIndex[]): WaveletData
```

**See Also:** [`WaveletBestBasis`](WaveletBestBasis.md) · [`WaveletThreshold`](WaveletThreshold.md)
<!-- END GENERATED -->

Apply a function to the coefficient arrays of a wavelet transform.

## Details

- `WaveletMapIndexed(f, data, indices?)` calls `f` with the coefficients of each chosen index and their index; `f` must return an array of the same shape, or the call throws.
- `indices` is a list of wavelet indices such as `[[1]]` (default: the whole basis); every given index must be in the basis.
- The result holds the arrays of the basis only, because the arrays of the intermediate levels would not agree with the changed ones.
- The result is new wavelet data for `InverseWaveletTransform`.

## Examples

### Basic Examples

```ts
const d = DiscreteWaveletTransform([1, 2, 4, 8], 'haar', 1);
InverseWaveletTransform(WaveletMapIndexed((c) => c.map(() => 0), d, [[1]])); // => [1.5, 1.5, 6, 6]
```

### Possible Issues

Dropping the finest details this way replaces each reconstructed pair by its average, because the inverse builds the signal from the basis alone.

## See Also

[`InverseWaveletTransform`](../i-1/InverseWaveletTransform.md) reconstructs, and [`WaveletThreshold`](WaveletThreshold.md) shrinks the details with a named rule.
