# complex_exp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_exp(a: Complex): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Complex exponential.

## Details

- `complex_exp(a)` computes `exp(re) * (cos(im) + sin(im)*i)` for the managed `Complex` value.
- On the imaginary axis this is Euler's identity: `exp(iπ)` gives exactly `-1`, up to the residual of `π`.

## Examples

### Basic Examples

```ts
const z = wasm.complex_exp(wasm.complex_from_imag(Math.PI));
wasm.complex_to_polar(z); // => [1, 3.141592653589793]
```

## See Also

[complex_log](complex_log.md) inverts it on the principal branch, and [exp_f64](../d-l/exp_f64.md) is the real kernel.
