# complex_acos

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_acos(a: Complex): Complex
```

**See Also:** [`complex_abs`](complex_abs.md) · [`complex_abs_squared`](complex_abs_squared.md) · [`complex_acosh`](complex_acosh.md) · [`complex_add`](complex_add.md) · [`complex_approx_equals`](complex_approx_equals.md) · [`complex_arg`](complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md) · [`complex_asinh`](../c-2/complex_asinh.md)
<!-- END GENERATED -->

Complex arc cosine.

## Details

- `complex_acos(a)` returns the inverse cosine of the managed `Complex` value; the result of `acos(z)` plus `acos(-z)` is `π` per branch.
- The real part of the result lies in `[0, π]`, and the branch continues on the axes.

## Examples

### Basic Examples

```ts
const z = wasm.complex_acos(wasm.complex_from_real(2));
wasm.complex_to_polar(z); // => [1.3169578969248166, -1.5707963267948966]
```

## See Also

[complex_asin](../c-2/complex_asin.md) complements it on the real axis, and [acos_f64](../a-1/acos_f64.md) is the real kernel.
