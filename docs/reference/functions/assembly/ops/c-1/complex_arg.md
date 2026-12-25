# complex_arg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_arg(a: Complex): f64
```

**See Also:** [`complex_abs`](complex_abs.md) · [`complex_abs_squared`](complex_abs_squared.md) · [`complex_acos`](complex_acos.md) · [`complex_acosh`](complex_acosh.md) · [`complex_add`](complex_add.md) · [`complex_approx_equals`](complex_approx_equals.md) · [`complex_asin`](../c-2/complex_asin.md) · [`complex_asinh`](../c-2/complex_asinh.md)
<!-- END GENERATED -->

Phase angle of a complex value.

## Details

- `complex_arg(a)` returns the principal argument in radians, in the range `(-π, π]`.
- The point at the origin gives `0`.

## Examples

### Basic Examples

```ts
const z = wasm.complexFromPolar(1, Math.PI / 4);
wasm.complex_arg(z); // => 0.7853981633974483
```

## See Also

[complex_abs](complex_abs.md) gives the magnitude, and [complex_to_polar](../c-4/complex_to_polar.md) returns both at once.
