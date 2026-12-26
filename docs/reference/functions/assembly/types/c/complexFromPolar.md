# complexFromPolar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/types/complex.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/types/complex.ts)

**Surfaces:** package root

**Usage**

```ts
complexFromPolar(r: f64, theta: f64): Complex
```

<!-- END GENERATED -->

Builds a complex number from magnitude and angle.

## Details

- `complexFromPolar(r, theta)` returns the managed `Complex` value with real part `r*cos(theta)` and imaginary part `r*sin(theta)`.
- The `Complex` arguments and results of the assembly `complex_*` kernels are managed class references ("internrefs"): a caller builds them with `complexFromPolar`, `complex_from_real` or `complex_from_imag` and reads them with `complex_to_polar` or a kernel that returns one component as a number, such as `complex_abs` or `complex_arg`.
- `theta` is in radians; `r` may be negative, which adds `pi` to the angle.

## Examples

### Basic Examples

```ts
const z = wasm.complexFromPolar(2, Math.PI / 2);
wasm.complex_to_polar(z); // => [2, 1.5707963267948966]
```

```ts
const z = wasm.complexFromPolar(1, Math.PI);
wasm.complex_to_polar(z); // => [1, 3.141592653589793]
```

### Properties and Relations

A negative radius places the point on the opposite ray. Converting back gives a positive magnitude and the principal angle.

```ts
const z = wasm.complexFromPolar(-2, Math.PI / 2);
wasm.complex_to_polar(z); // => [2, -1.5707963267948966]
```

## See Also

[complex_to_polar](../../ops/c-4/complex_to_polar.md) inverts it, and [complex_from_real](../../ops/c-3/complex_from_real.md) and [complex_from_imag](../../ops/c-3/complex_from_imag.md) build the axis values.
