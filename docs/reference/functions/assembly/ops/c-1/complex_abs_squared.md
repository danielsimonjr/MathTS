# complex_abs_squared

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_abs_squared(a: Complex): f64
```

**See Also:** [`complex_abs`](complex_abs.md) · [`complex_acos`](complex_acos.md) · [`complex_acosh`](complex_acosh.md) · [`complex_add`](complex_add.md) · [`complex_approx_equals`](complex_approx_equals.md) · [`complex_arg`](complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md) · [`complex_asinh`](../c-2/complex_asinh.md)
<!-- END GENERATED -->

Squared magnitude of a complex value.

## Details

- `complex_abs_squared(a)` computes `re*re + im*im` without the square root, so it never overflows when the components stay representable.
- Compare magnitudes through the squared form when the scale matters more than the root.

## Examples

### Basic Examples

```ts
const z = wasm.complexFromPolar(5, Math.atan2(4, 3));
wasm.complex_abs_squared(z); // => 25
```

## See Also

[complex_abs](complex_abs.md) gives the magnitude, and [complex_array_abs_squared](complex_array_abs_squared.md) applies it element-wise.
