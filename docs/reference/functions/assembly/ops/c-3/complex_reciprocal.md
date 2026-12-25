# complex_reciprocal

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_reciprocal(a: Complex): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Reciprocal of a complex value.

## Details

- `complex_reciprocal(a)` computes `1/z` through the conjugate: `conj(z) / |z|²`.
- The magnitude inverts and the phase flips, so the reciprocal of a unit-magnitude value is its conjugate.

## Examples

### Basic Examples

```ts
const z = wasm.complex_reciprocal(wasm.complexFromPolar(5, Math.atan2(4, 3)));
wasm.complex_to_polar(z); // => [0.19999999999999998, -0.9272952180016121]
```

## See Also

[complex_div](complex_div.md) divides by any value, and [complex_conj](../c-2/complex_conj.md) flips the phase.
