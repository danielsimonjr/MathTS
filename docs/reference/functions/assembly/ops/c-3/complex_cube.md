# complex_cube

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_cube(a: Complex): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Cubes a complex value.

## Details

- `complex_cube(a)` computes the third power from the direct formula `re*(re² - 3*im²) + im*(3*re² - im²)*i`.
- Direct multiplication: `cube(z) = z * z * z` with the rounding of the formula above.

## Examples

### Basic Examples

```ts
const z = wasm.complex_cube(wasm.complexFromPolar(1, Math.atan2(2, 1)));
wasm.complex_to_polar(z); // => [1, -2.9617391537973154]
```

## See Also

[complex_square](../c-4/complex_square.md) gives the second power, and [complex_pow](complex_pow.md) takes the general one.
