# round_f64

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-wasm`](https://www.npmjs.com/package/@danielsimonjr/mathts-wasm)

**Source:** [`assembly/src/ops/scalar.ts`](https://github.com/danielsimonjr/MathTS/blob/main/assembly/src/ops/scalar.ts)

**Surfaces:** package root

**Usage**

```ts
round_f64(a: f64): f64
```

**See Also:** [`abs_f64`](../a-1/abs_f64.md) · [`acos_f64`](../a-1/acos_f64.md) · [`acosh_f64`](../a-1/acosh_f64.md) · [`add_f64`](../a-1/add_f64.md) · [`asin_f64`](../a-2/asin_f64.md) · [`asinh_f64`](../a-2/asinh_f64.md) · [`atan2_f64`](../a-2/atan2_f64.md) · [`atan_f64`](../a-2/atan_f64.md)
<!-- END GENERATED -->

Round to the nearest integer, ties away from zero.

## Details

- `round_f64(a)` compares the fractional part `abs(a - trunc(a))` against `0.5` and adds the sign when the fraction reaches the tie; the test is exact for every finite double.
- A tie goes away from zero: `round(2.5)` gives `3` and `round(-2.5)` gives `-3`, which differs from `Math.round`, whose ties go toward positive infinity.
- The WebAssembly `nearest` instruction is not used, because it rounds a tie to the even integer.
- A zero input gives a zero, `NaN` gives `NaN`, and an infinity gives itself.

## Examples

### Basic Examples

```ts
round_f64(2.5); // => 3
round_f64(-2.5); // => -3
round_f64(-2.4); // => -2
```

## See Also

[floor_f64](../d-l/floor_f64.md), [ceil_f64](../c-1/ceil_f64.md) and [trunc_f64](trunc_f64.md) round in one direction.
