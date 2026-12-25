# BiquadraticFilterModel

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-functions`](https://www.npmjs.com/package/@danielsimonjr/mathts-functions)

**Source:** [`functions/src/signal/filters/wolfram-filter-design.ts`](https://github.com/danielsimonjr/MathTS/blob/main/functions/src/signal/filters/wolfram-filter-design.ts)

**Surfaces:** functions export

**Usage**

```ts
BiquadraticFilterModel(spec: | readonly [omega: number, q: number] | readonly [type: BiquadraticType, params: readonly [number, number]] | readonly [type: BiquadraticGainType, params: readonly [number, number], gain: number]): BiquadraticFilterModelResult
```

**See Also:** [`DifferentiatorFilter`](../d-1/DifferentiatorFilter.md) · [`EquirippleFilterKernel`](../e/EquirippleFilterKernel.md) · [`FrequencySamplingFilterKernel`](../f-1/FrequencySamplingFilterKernel.md) · [`HilbertFilter`](../g-h/HilbertFilter.md)
<!-- END GENERATED -->

Second-order analog biquad filter model.

## Details

- `BiquadraticFilterModel([{omega, q}])` designs the analog second-order filter with denominator `s² + (omega / q) s + omega²`, matching the Wolfram `BiquadraticFilterModel`.
- The first element can also name the response: `'Lowpass'` (numerator `omega²`), `'Highpass'` (`s²`), `'Bandpass'` (`(omega / q) s`), `'Bandstop'` (`s² + omega²`), `'Allpass'` (`s² - (omega / q) s + omega²`), or `Peaking`, `LowShelf` and `HighShelf`, which take the amplitude gain `g` as their second parameter.
- The result carries both `{ b, a }` and the zero-pole-gain form.

## Examples

### Basic Examples

```ts
const f = BiquadraticFilterModel([2, 3]);
f.b; // => [4]
f.a; // => [1, 0.6666666666666666, 4]
```

### Scope

```ts
BiquadraticFilterModel(['Lowpass', [2, 3]]).b; // => [4]
```

## See Also

[`EquirippleFilterKernel`](../e/equirippleFilterKernel.md) designs the FIR form of the same responses.
