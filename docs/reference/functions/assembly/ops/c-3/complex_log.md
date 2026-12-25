# complex_log

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_log(a: Complex): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Complex natural logarithm.

## Details

- `complex_log(a)` computes the principal branch `log(|a|) + arg(a)*i`, so the imaginary part lies in `(-π, π]`.
- The branch cut runs along the negative real axis, and the log steps of `log10`, `log2` and `cpow` all build on it.

## Examples

### Basic Examples

```ts
const z = wasm.complex_log(wasm.complexFromPolar(5, Math.atan2(4, 3)));
wasm.complex_to_polar(z); // => [1.8574624667295143, 0.5227062995081561]
```

## See Also

[complex_exp](complex_exp.md) inverts it, and [log_f64](../d-l/log_f64.md) is the real kernel.
