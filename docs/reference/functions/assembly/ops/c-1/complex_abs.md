# complex_abs

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_abs(a: Complex): f64
```

**See Also:** [`complex_abs_squared`](complex_abs_squared.md) · [`complex_acos`](complex_acos.md) · [`complex_acosh`](complex_acosh.md) · [`complex_add`](complex_add.md) · [`complex_approx_equals`](complex_approx_equals.md) · [`complex_arg`](complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md) · [`complex_asinh`](../c-2/complex_asinh.md)
<!-- END GENERATED -->

Magnitude of a complex value.

## Details

- `complex_abs(a)` returns the Euclidean magnitude `sqrt(re*re + im*im)` of the managed `Complex` value.
- The `Complex` arguments of the assembly kernels are managed class references: a caller builds them with `complex_from_real`, `complex_from_imag` or the `types` kernel `complexFromPolar`, and reads the parts back with `complex_to_polar`.

## Examples

### Basic Examples

```ts
const z = wasm.complexFromPolar(5, Math.atan2(4, 3));
wasm.complex_abs(z); // => 5
```

## See Also

[complex_arg](complex_arg.md) gives the phase, and [complex_abs_squared](complex_abs_squared.md) skips the square root.
