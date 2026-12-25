# DifferentiatorFilter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/wolfram-filter-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/wolfram-filter-design.ts)

**Surfaces:** functions export

**Usage**

```ts
DifferentiatorFilter(data: readonly number[] | Float64Array, cutoff: number | readonly number[], n?: number, window?: FilterWindow): number[]
DifferentiatorFilter(data: readonly (readonly number[])[], cutoff: number | readonly number[], n?: number, window?: FilterWindow): number[][]
DifferentiatorFilter(data: unknown, cutoff: number | readonly number[], n?: number, window?: FilterWindow): unknown
DifferentiatorFilter(data: unknown, cutoff: number | readonly number[], n?: number, window?: FilterWindow): unknown
```

**See Also:** [`BiquadraticFilterModel`](../b-1/BiquadraticFilterModel.md) · [`EquirippleFilterKernel`](../e/EquirippleFilterKernel.md) · [`FrequencySamplingFilterKernel`](../f-1/FrequencySamplingFilterKernel.md) · [`HilbertFilter`](../g-h/HilbertFilter.md)
<!-- END GENERATED -->

Band-limited FIR differentiator.

## Details

- `DifferentiatorFilter(data, cutoff, n?, window?)` truncates the ideal response `i w` (0 above the cutoff `wc`) to `n` samples and multiplies it by a smoothing window, matching the Wolfram `DifferentiatorFilter`.
- The output has the shape of the data and is centered (even `n` is half a sample early); samples past an edge repeat the edge value, and arrays of higher rank filter along each dimension in turn.

## Examples

### Basic Examples

```ts
DifferentiatorFilter([0, 1, 0], 0.5, 5); // => [0.00698451440252638, 0, -0.006984514402526381]
```

## See Also

[`HilbertFilter`](../g-h/hilbertFilter.md) applies its 90-degree-shift cousin.
