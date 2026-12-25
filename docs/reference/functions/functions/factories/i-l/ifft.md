# ifft

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/factories/tiers/tier-12.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/factories/tiers/tier-12.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ifft(values: readonly (number | CoreComplex)[] | Float64Array, length?: number): CoreComplex[]
ifft(values: readonly (readonly (number | CoreComplex)[])[], length?: number): CoreComplex[][]
ifft(values: BridgeMatrix, length?: number): BridgeMatrix
ifft(values: unknown, length?: number): unknown[] | BridgeMatrix
```

**See Also:** [`unit`](../u-z/unit.md)
<!-- END GENERATED -->

Inverse discrete Fourier transform of a complex sequence.

## Details

- `ifft(x)` inverts [`fft`](../d-h/fft.md) exactly up to floating-point error, returning an array of `Complex` of the same length.
- The same kernel rules hold: a power-of-two length runs the radix-2 transform, other lengths go through the chirp-z path.

## Examples

### Basic Examples

```ts
ifft(fft([1, 2, 3, 4])).map((z) => z.re); // => [1,2,3,4]
```

## See Also

[`fft`](../d-h/fft.md) is the forward transform, and [`fftGpuDispatch`](../../../functions/gpu-kernels/e-r/fftGpuDispatch.md) under `functions/gpu-kernels` is the GPU opt-in for the forward transform.
