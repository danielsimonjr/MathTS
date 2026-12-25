# complex_neg

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_neg(a: Complex): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Negates a complex value.

## Details

- `complex_neg(a)` negates both parts exactly: `neg(z) = -re - im*i`.
- The negation adds `π` to the phase and keeps the magnitude, and `neg(0)` keeps the sign of each zero part.

## Examples

### Basic Examples

```ts
const z = wasm.complex_neg(wasm.complexFromPolar(1, Math.atan2(2, 1)));
wasm.complex_to_polar(z); // => [1, -2.0344439357957027]
```

## See Also

[complex_conj](../c-2/complex_conj.md) flips one part, and [complex_array_neg](../c-2/complex_array_neg.md) negates arrays element-wise.
