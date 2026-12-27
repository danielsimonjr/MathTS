# log2

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/exp-log.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/exp-log.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
log2(args_0: BigNumber): BigNumber | Complex
log2(args_0: Complex): Complex
log2(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
log2(args_0: number): number | Complex
log2(...args: unknown[]): unknown
```

**See Also:** [`exp`](exp.md) · [`expm1`](expm1.md) · [`log10`](log10.md) · [`log1p`](log1p.md)
<!-- END GENERATED -->

Base-2 logarithm.

## Details

- `log2(x)` returns `log2(x)` for non-negative numbers and `NaN` for `NaN`.
- A negative real promotes to `Complex` unless `predictable` is enabled.
- `BigNumber`, `Complex`, `Unit`, and collection inputs have dedicated rows.

## Examples

### Basic Examples

```ts
log2(16); // => 4
```

### Scope

```ts
log2([1, 8]); // => [0, 3]
```

### Properties and Relations

```ts
log2(0.5); // => -1
```

## See Also

[`log`](<../../../matrix/(root)/d-l/log.md>), [`log10`](log10.md), [`log1p`](log1p.md), and [`exp2`](../../ufuncs/a-e/exp2.md).
