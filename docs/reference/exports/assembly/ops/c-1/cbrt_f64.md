# cbrt_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
cbrt_f64(a: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Cube root of an `f64`.

## Details

- `cbrt_f64(a)` computes `pow(a, 1/3)` for `a >= 0` and `-pow(-a, 1/3)` for `a < 0`, so the result is the real cube root with the sign of the input.
- The `pow` form is not the libm `cbrt` kernel: exact cubes return exact integers here, but other values can land one unit in the last place off `Math.cbrt`.

## Examples

### Basic Examples

```ts
cbrt_f64(8); // => 2
cbrt_f64(-8); // => -2
```

## See Also

[sqrt_f64](../n-v/sqrt_f64.md) takes the square root, and [nthRoot_f64](../n-v/nthRoot_f64.md) generalizes to the n-th root.
