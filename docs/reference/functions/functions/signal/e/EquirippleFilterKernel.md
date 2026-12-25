# EquirippleFilterKernel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/wolfram-filter-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/wolfram-filter-design.ts)

**Surfaces:** functions export

**Usage**

```ts
EquirippleFilterKernel(spec: EquirippleSpec | readonly [type: EquirippleType, spec: EquirippleSpec], n: number): number[]
```

**See Also:** [`BiquadraticFilterModel`](../b-1/BiquadraticFilterModel.md) · [`DifferentiatorFilter`](../d-1/DifferentiatorFilter.md) · [`FrequencySamplingFilterKernel`](../f-1/FrequencySamplingFilterKernel.md) · [`HilbertFilter`](../g-h/HilbertFilter.md)
<!-- END GENERATED -->

Optimal equiripple FIR kernel (Parks-McClellan).

## Details

- `EquirippleFilterKernel(spec, n)` designs the FIR kernel of length `n` with the Remez exchange, matching the Wolfram `EquirippleFilterKernel`.
- The plain spec is `{ bands, amplitudes, weights }` with bands as `[left, right]` edge pairs in angular frequency from 0 to π; the form `[{type, spec}, n]` is `'Multiband'` (default), `'Differentiator'` (error weight `1 / w`) or `'Hilbert'` (a 90-degree phase shift).
- `remez` and `firpm` are the SciPy and MATLAB names of the same algorithm.

## Examples

### Basic Examples

```ts
EquirippleFilterKernel([[[0, 0.4]], [1], [1]], 9).length; // => 9
```

## See Also

[`FrequencySamplingFilterKernel`](../f-1/frequencySamplingFilterKernel.md) designs from sample values instead.
