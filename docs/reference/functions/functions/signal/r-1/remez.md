# remez

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/fir-smoothing.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/fir-smoothing.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
remez(numtaps: number, bands: readonly number[], desired: readonly number[], weight?: readonly number[], type?: RemezType, fs?: number): number[]
remez(numtaps: number, bands: VectorMatrix, desired: FilterVector, weight?: FilterVector, type?: RemezType, fs?: number): OutputMatrix
remez(numtaps: number, bands: FilterVector, desired: VectorMatrix, weight?: FilterVector, type?: RemezType, fs?: number): OutputMatrix
remez(numtaps: number, bands: FilterVector, desired: FilterVector, weight: VectorMatrix, type?: RemezType, fs?: number): OutputMatrix
```

**See Also:** [`deconvolve`](../d-1/deconvolve.md) · [`firls`](../f-2/firls.md) · [`firwinBandpass`](../f-2/firwinBandpass.md) · [`savgol`](../s-1/savgol.md) · [`wiener`](../w-y/wiener.md)
<!-- END GENERATED -->

Parks-McClellan equiripple FIR design (SciPy form).

## Details

- `remez(numtaps, bands, desired, weight?, type?, fs?)` runs the exact Remez exchange on the bands, whose edges lie in `[0, fs/2]` (default `fs = 1`, 0.5 = Nyquist), with one desired value and one non-negative weight per band (SciPy `remez`).
- `type` is `'bandpass'` (default, symmetric), `'differentiator'` or `'hilbert'` (antisymmetric).
- `firpm` is the MATLAB form of the same algorithm.

## Examples

### Basic Examples

```ts
remez(9, [0, 0.2, 0.25, 0.5], [1, 0]).length; // => 9
```

## See Also

[`firls`](../f-2/firls.md) is the least-squares design under the same band spec.
