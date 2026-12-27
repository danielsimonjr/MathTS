# complex_log10

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_log10(a: Complex): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Complex base-10 logarithm.

## Details

- `complex_log10(a)` divides the natural `complex_log` result by `log(10)`, so the branch cut carries over.
- `log10(1000)` gives the exact `3` on the real axis, up to the rounding of the division.

## Examples

### Basic Examples

```ts
const z = wasm.complex_log10(wasm.complexFromPolar(1000, 0));
wasm.complex_to_polar(z); // => [3.0000000000000004, 0]
```

## See Also

[complex_log](complex_log.md) is the natural form, and [log10_f64](../d-l/log10_f64.md) the real kernel.
