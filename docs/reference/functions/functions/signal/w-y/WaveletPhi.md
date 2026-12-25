# WaveletPhi

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/scaling-and-wavelet-functions.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/scaling-and-wavelet-functions.ts)

**Surfaces:** functions export

**Usage**

```ts
WaveletPhi(wave: WaveletSpec, x: number, opts?: WaveletFunctionOptions): number
WaveletPhi(wave: WaveletSpec, x: SignalInput, opts?: WaveletFunctionOptions): number[]
WaveletPhi(wave: WaveletSpec, x: number | SignalInput, opts?: WaveletFunctionOptions): number | number[]
```

**See Also:** [`WaveletPsi`](WaveletPsi.md)
<!-- END GENERATED -->

Scaling function of a wavelet.

## Details

- `WaveletPhi(wave, x, opts?)` evaluates the scaling function: for a wavelet with finite filters it solves the refinement equation `φ(x) = 2 Σ a_n φ(2x - n)` at the exact binary value of `x` (Daubechies and Lagarias); the others have closed forms or a Fourier integral.
- The wavelet is a name, `[family, order]`, or a wavelet object; `x` is a point or a vector of points.
- `{ form: 'Dual' }` evaluates the dual scaling function of a biorthogonal wavelet (default `'Primal'`).
- Throws a `RangeError` for a wavelet without a scaling function, such as `MorletWavelet()`.

## Examples

### Basic Examples

```ts
WaveletPhi('haar', 0.25); // => 1
```

### Scope

```ts
WaveletPhi('haar', [0.25, 0.75]); // => [1, 1]
```

## See Also

[`WaveletPsi`](WaveletPsi.md) is the wavelet function and [`WaveletFilterCoefficients`](WaveletFilterCoefficients.md) gives the filters that both use.
