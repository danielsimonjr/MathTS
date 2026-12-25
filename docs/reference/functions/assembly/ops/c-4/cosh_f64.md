# cosh_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
cosh_f64(a: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Hyperbolic cosine of an `f64`.

## Details

- `cosh_f64(a)` evaluates `(exp(a) + 1/exp(a)) / 2` from the source; a large `a` overflows to `Infinity`, which is the correct limit.
- `cosh` is even: `cosh(-a) == cosh(a)`.

## Examples

### Basic Examples

```ts
cosh_f64(1); // => 1.543080634815244
```

## See Also

[sinh_f64](../n-v/sinh_f64.md) pairs with it, and [acosh_f64](../a-1/acosh_f64.md) inverts it.
