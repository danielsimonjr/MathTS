# cwt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/wavelets/wavelet-transforms.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/wavelets/wavelet-transforms.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
cwt(x: ScientificVector, opts?: AnalyticCwtOptions): AnalyticCwt
cwt(a: number[], b: number[], wavelet?: string): number[][]
cwt(a: VectorMatrix, b: ScientificVector, wavelet?: string): OutputMatrix
cwt(a: number[], b: VectorMatrix, wavelet?: string): OutputMatrix
```

**See Also:** [`idwt`](../i-1/idwt.md) · [`wavedec`](../w-y/wavedec.md) · [`waverec`](../w-y/waverec.md)
<!-- END GENERATED -->

Continuous wavelet transform.

## Details

- `cwt(x, scales, wavelet?)` convolves `x` with a discretized, normalized real wavelet at each requested scale.
- With given scales the wavelet is `'ricker'` (the Mexican hat, default) or `'morlet'`.
- With an options object, or `x` alone, an analytic wavelet is used, as MATLAB `[wt, f, coi] = cwt(x, wname, fs)` does: `'morse'` (a generalized Morse wavelet, default), `'amor'` (the analytic Morlet) or `'bump'`. The result is then an object with the real parts `re`, the imaginary parts `im`, the center `frequencies` and the `scales` of each row, and the cone of influence `coi`.
- Options: `wavelet`, `samplingFrequency` (default 1), `voicesPerOctave` (default 10), `frequencyLimits`, `scales`, the Morse `symmetry` (default 3) and `timeBandwidth` (default 60), and `extendSignal` (default `true`).
- With the analytic form a sinusoid of amplitude `A` has coefficients of the magnitude `A` at its frequency.

## Examples

### Basic Examples

```ts
const w = cwt([1, 3, 2, 5], [0.5, 1, 2]);
w.length; // => 3
```

### Properties & Relations

```ts
icwt(cwt([1, 3, 2, 5], [0.5, 1, 2]), [0.5, 1, 2]); // => [1, 3, 2, 5]
```

## See Also

[`icwt`](../i-1/icwt.md) inverts the transform, and [`MexicanHatWavelet`](../m-1/MexicanHatWavelet.md) is the closed-form wavelet behind the `'ricker'` name.
