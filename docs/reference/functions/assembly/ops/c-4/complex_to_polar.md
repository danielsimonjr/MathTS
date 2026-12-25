# complex_to_polar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_to_polar(a: Complex): Float64Array
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Magnitude and phase of a complex value.

## Details

- `complex_to_polar(a)` returns the two-element array `[r, theta]`, with `r` the magnitude `abs(a)` and `theta` the principal argument `arg(a)`, in radians in `(-π, π]`.
- The result is a fresh `Float64Array` allocated on the stub heap and released after the call, so the output stays a plain JS value.

## Examples

### Basic Examples

```ts
Array.from(wasm.complex_to_polar(wasm.complex_from_real(3))); // => [3, 0]
```

## See Also

[complex_from_polar](../c-3/complex_from_polar.md) builds the value back, and [complex_abs](../c-1/complex_abs.md) and [complex_arg](../c-1/complex_arg.md) read the parts separately.
