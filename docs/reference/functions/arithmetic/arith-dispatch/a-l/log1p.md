# log1p

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/exp-log.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/exp-log.ts)

**Surfaces:** functions export · expression scope

**Optional dispatch:** WASM (`array_log1p_ptr`). Availability depends on the input and runtime policy.

**Usage**

```ts
log1p(args_0: BigNumber): BigNumber | Complex
log1p(args_0: Complex): Complex
log1p(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
log1p(args_0: number): number | Complex
log1p(...args: unknown[]): unknown
```

**See Also:** [`exp`](exp.md) · [`expm1`](expm1.md) · [`log10`](log10.md) · [`log2`](log2.md)
<!-- END GENERATED -->

Compute `log(1 + x)` with higher precision near zero.

## Details

- `log1p(x)` is the natural logarithm of `1 + x`, accurate for small `x`.
- The real domain is `x >= -1`; values below `-1` promote to `Complex` unless `predictable` is enabled.
- A second argument computes the logarithm in that base: `log1p(x, base) = log1p(x) / log(base)`.

## Examples

### Basic Examples

```ts
log1p(2.5); // => 1.252762968495368
log1p(1e-8); // => 9.999999950000001e-9
```

### Scope

```ts
log1p([0, 1]); // => [0, 0.6931471805599453]
```

### Properties and Relations

```ts
log1p(0); // => 0
```

## See Also

[`log`](<../../../matrix/(root)/d-l/log.md>), [`expm1`](expm1.md), [`log10`](log10.md), and [`log2`](log2.md).
