# erfcScalar

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-core`](https://www.npmjs.com/package/@danielsimonjr/mathts-core)

**Source:** [`core/src/special-functions/log-gamma-dd.ts`](https://github.com/danielsimonjr/MathTS/blob/main/core/src/special-functions/log-gamma-dd.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
erfcScalar(x: f64): f64
```

<!-- END GENERATED -->

Complementary error function `erfcScalar(x) = 1 - erf(x)`.

## Details

- For nonnegative inputs below 1.5 the kernel uses a series. Above that range it evaluates the tail directly with a continued fraction. This avoids cancellation when `erf(x)` is very close to 1. A sufficiently small tail can still round to zero.

- A negative argument uses `erfc(x) = 2 - erfc(-x)`.
- `NaN` returns `NaN`; `+Infinity` returns `0`; `-Infinity` returns `2`.
- The kernel is self-contained (`Math` only) so a WebWorker script can serialize it.

## Examples

### Basic Examples

```ts
erfcScalar(0); // => 1
erfcScalar(1); // => 0.15729920705028522
```

### Scope

```ts
erfcScalar(5); // => 1.537459794428035e-12
erfcScalar(8) > 0; // => true
1 - erfcScalar(8); // => 1
erfcScalar(-1); // => 1.8427007929497148
```

### Properties and Relations

```ts
erfcScalar(Infinity); // => 0
erfcScalar(-Infinity); // => 2
```

## See Also

[`lgamma`](../../../statistics/probability-laws/b-w/lgamma.md), and the statistics distributions that build on the normal CDF.
