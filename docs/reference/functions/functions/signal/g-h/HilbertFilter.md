# HilbertFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/wolfram-filter-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/wolfram-filter-design.ts)

**Surfaces:** functions export

**Usage**

```ts
HilbertFilter(data: readonly number[] | Float64Array, cutoff: number | readonly number[], n?: number, window?: FilterWindow): number[]
HilbertFilter(data: readonly (readonly number[])[], cutoff: number | readonly number[], n?: number, window?: FilterWindow): number[][]
HilbertFilter(data: unknown, cutoff: number | readonly number[], n?: number, window?: FilterWindow): unknown
HilbertFilter(data: unknown, cutoff: number | readonly number[], n?: number, window?: FilterWindow): unknown
```

**See Also:** [`BiquadraticFilterModel`](../b-1/BiquadraticFilterModel.md) · [`DifferentiatorFilter`](../d-1/DifferentiatorFilter.md) · [`EquirippleFilterKernel`](../e/EquirippleFilterKernel.md) · [`FrequencySamplingFilterKernel`](../f-1/FrequencySamplingFilterKernel.md)
<!-- END GENERATED -->

Band-limited FIR Hilbert transform.

## Details

- `HilbertFilter(data, cutoff, n?, window?)` applies the ideal response `-i sign(w)` (0 above the cutoff `wc`) truncated to `n` samples and windowed, matching the Wolfram `HilbertFilter`.
- A cosine in the band becomes a sine; kernel length, window, alignment and edges follow `DifferentiatorFilter`.
- `hilbert` is the FFT-based analytic signal.

## Examples

### Basic Examples

```ts
HilbertFilter([1, 0, -1], 0.5, 5); // => [0.0327481132833019, 0.05379012091075871, 0.03274811328330189]
```

## See Also

[`DifferentiatorFilter`](../d-1/DifferentiatorFilter.md) shares the kernel construction.
