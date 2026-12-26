# complex_from_polar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_from_polar(r: f64, theta: f64): Complex
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Builds a complex value from magnitude and angle.

## Details

- `complex_from_polar(r, theta)` returns the managed `Complex` value `r * (cos(theta) + sin(theta)*i)`, the same construction the `types` kernel `complexFromPolar` performs.
- `theta` is in radians, and a negative `r` adds `π` to the angle.

## Examples

### Basic Examples

```ts
const z = wasm.complex_from_polar(2, Math.PI / 2);
wasm.complex_to_polar(z); // => [2, 1.5707963267948966]
```

## See Also

[complex_to_polar](../c-4/complex_to_polar.md) inverts it, and the `types` package kernel [`complexFromPolar`](../../types/c/complexFromPolar.md) is the same construction.
