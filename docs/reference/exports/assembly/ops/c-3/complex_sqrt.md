# complex_sqrt

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_sqrt(a: Complex): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Complex square root.

## Details

- `complex_sqrt(a)` returns the root whose real part is non-negative; if the real part is zero, the imaginary part is non-negative.
- The magnitude halves and the phase divides: `|sqrt(z)| = sqrt(|z|)` and `arg(sqrt(z)) = arg(z)/2` on the principal branch.

## Examples

### Basic Examples

```ts
const z = wasm.complex_sqrt(wasm.complexFromPolar(5, Math.atan2(4, 3)));
wasm.complex_to_polar(z); // => [2.2360679774997902, 0.463647609000806]
```

## See Also

[complex_square](../c-4/complex_square.md) is the inverse step, and [sqrt_f64](../n-v/sqrt_f64.md) is the real kernel.
