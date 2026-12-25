# WaveletPsi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/scaling-and-wavelet-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/scaling-and-wavelet-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
WaveletPsi(wave: WaveletSpec, x: number, opts?: WaveletFunctionOptions): number | Complex
WaveletPsi(wave: WaveletSpec, x: SignalInput, opts?: WaveletFunctionOptions): (number | Complex)[]
WaveletPsi(wave: WaveletSpec, x: number | SignalInput, opts?: WaveletFunctionOptions): number | Complex | (number | Complex)[]
```

**See Also:** [`WaveletPhi`](WaveletPhi.md)
<!-- END GENERATED -->

Wavelet function of a wavelet.

## Details

- `WaveletPsi(wave, x, opts?)` evaluates the wavelet function: for a wavelet with a scaling function it is `ψ(x) = 2 Σ b_n φ(2x - n)` with the highpass filter of `WaveletFilterCoefficients`; the closed-form families (Gabor, Mexican hat, Morlet, Paul, derivative of Gaussian) evaluate directly.
- The wavelet is a name, `[family, order]`, or a wavelet object; `x` is a point or a vector of points.
- `{ form: 'Dual' }` evaluates the dual wavelet function of a biorthogonal wavelet (default `'Primal'`).
- The value is a `Complex` for the Gabor and Paul wavelets, and a number for every other family.
- Throws for an unknown wavelet or a non-finite `x`.

## Examples

### Basic Examples

```ts
WaveletPsi('haar', [0.25, 0.75]); // => [1, -1]
```

### Scope

```ts
WaveletPsi(MexicanHatWavelet(), 0); // => 0.8673250705840777
```

## See Also

[`WaveletPhi`](WaveletPhi.md) is the scaling function, [`DGaussianWavelet`](../d-1/DGaussianWavelet.md) is the order-2 Mexican-hat family, and [`GaborWavelet`](../g-h/GaborWavelet.md) and [`PaulWavelet`](../p-1/PaulWavelet.md) give complex values.
