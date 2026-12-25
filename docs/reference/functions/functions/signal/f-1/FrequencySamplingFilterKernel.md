# FrequencySamplingFilterKernel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/wolfram-filter-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/wolfram-filter-design.ts)

**Surfaces:** functions export

**Usage**

```ts
FrequencySamplingFilterKernel(amplitudes: readonly number[] | Float64Array, type: 1 | 2 | 3 | 4 = 1): number[]
```

**See Also:** [`BiquadraticFilterModel`](../b-1/BiquadraticFilterModel.md) · [`DifferentiatorFilter`](../d-1/DifferentiatorFilter.md) · [`EquirippleFilterKernel`](../e/EquirippleFilterKernel.md) · [`HilbertFilter`](../g-h/HilbertFilter.md)
<!-- END GENERATED -->

FIR kernel from frequency-sampling amplitudes.

## Details

- `FrequencySamplingFilterKernel(amplitudes, type?)` designs the FIR kernel whose frequency response takes the given amplitudes at equally spaced frequencies, matching the Wolfram `FrequencySamplingFilterKernel`.
- The linear-phase type `1` (default) is even-symmetric with length `2k - 1`, type `2` even-symmetric with length `2k`, type `3` odd-symmetric with length `2k + 1`, and type `4` odd-symmetric with length `2k`.

## Examples

### Basic Examples

```ts
FrequencySamplingFilterKernel([0, 1, 0]); // => [-0.3236067977499789, 0.12360679774997899, 0.4, 0.12360679774997899, -0.3236067977499789]
```

## See Also

[`EquirippleFilterKernel`](../e/equirippleFilterKernel.md) is the optimal-equiripple form.
