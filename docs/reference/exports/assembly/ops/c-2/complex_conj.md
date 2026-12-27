# complex_conj

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_conj(a: Complex): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](complex_asin.md)
<!-- END GENERATED -->

Complex conjugate.

## Details

- `complex_conj(a)` negates the imaginary part: `conj(re + im*i) = re - im*i`; the real part stays.
- Conjugation flips the phase and keeps the magnitude, so `conj` of a value on the positive real axis gives itself.

## Examples

### Basic Examples

```ts
const z = wasm.complex_conj(wasm.complexFromPolar(5, -Math.atan2(4, 3)));
wasm.complex_to_polar(z); // => [5, 0.9272952180016122]
```

## See Also

[complex_neg](../c-3/complex_neg.md) flips both parts, and [complex_array_conj](../c-1/complex_array_conj.md) conjugates arrays element-wise.
