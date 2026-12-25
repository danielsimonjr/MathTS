# log_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
log_f64(a: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Natural logarithm of an `f64`.

## Details

- `log_f64(a)` lowers to the WebAssembly `log` approximation.
- A zero argument gives `-Infinity`, a negative argument gives `NaN`, and the kernel never traps.

## Examples

### Basic Examples

```ts
log_f64(Math.E); // => 1
```

## See Also

[exp_f64](exp_f64.md) inverts it, and [log10_f64](log10_f64.md) and [log2_f64](log2_f64.md) scale the same family.
