# complex_square

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_square(a: Complex): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Squares a complex value.

## Details

- `complex_square(a)` computes the second power from the direct formula `(re² - im²) + 2*re*im*i`.
- The phase doubles and the magnitude squares, so a value on the positive real axis keeps the positive axis.

## Examples

### Basic Examples

```ts
const z = wasm.complex_square(wasm.complexFromPolar(Math.hypot(1, 2), Math.atan2(2, 1)));
wasm.complex_to_polar(z); // => [5, 2.214297435588181]
```

## See Also

[complex_sqrt](../c-3/complex_sqrt.md) is the inverse step, and [complex_cube](../c-3/complex_cube.md) takes the third power.
