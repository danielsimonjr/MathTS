# complex_distance

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/complex-ops.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/complex-ops.ts)

**Surfaces:** package root

**Usage**

```ts
complex_distance(a: Complex, b: Complex): f64
```

**See Also:** [`complex_abs`](../c-1/complex_abs.md) · [`complex_abs_squared`](../c-1/complex_abs_squared.md) · [`complex_acos`](../c-1/complex_acos.md) · [`complex_acosh`](../c-1/complex_acosh.md) · [`complex_add`](../c-1/complex_add.md) · [`complex_approx_equals`](../c-1/complex_approx_equals.md) · [`complex_arg`](../c-1/complex_arg.md) · [`complex_asin`](../c-2/complex_asin.md)
<!-- END GENERATED -->

Euclidean distance between two complex values.

## Details

- `complex_distance(a, b)` returns the magnitude of the difference `a - b`: the Euclidean distance in the complex plane.
- The value at the same point gives `0`.

## Examples

### Basic Examples

```ts
const d = wasm.complex_distance(
  wasm.complexFromPolar(0, 0),
  wasm.complexFromPolar(5, Math.atan2(4, 3))
);
d; // => 5
```

## See Also

[complex_abs](../c-1/complex_abs.md) gives the same norm from the origin, and [complex_sub](../c-4/complex_sub.md) builds the difference.
