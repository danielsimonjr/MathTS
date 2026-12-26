# expm1

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/exp-log.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/exp-log.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
expm1(args_0: BigNumber): BigNumber
expm1(args_0: Complex): Complex
expm1(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
expm1(args_0: number): number
expm1(...args: unknown[]): unknown
```

**See Also:** [`exp`](exp.md) · [`log10`](log10.md) · [`log1p`](log1p.md) · [`log2`](log2.md)
<!-- END GENERATED -->

Compute `exp(x) - 1` with higher precision near zero.

## Details

- `expm1(x)` uses the dedicated `expm1` algorithm, which preserves small results that `exp(x) - 1` rounds away.
- `Complex` inputs use `exp(z) - 1`; `BigNumber` uses its `expm1` method.
- Collections map element-wise.

## Examples

### Basic Examples

```ts
expm1(2); // => 6.38905609893065
expm1(1e-8); // => 1.0000000050000001e-8
```

### Scope

```ts
expm1([0, 1]); // => [0, 1.718281828459045]
```

### Properties and Relations

```ts
expm1(0); // => 0
```

## See Also

[`exp`](exp.md), [`log1p`](log1p.md), and [`pow`](../m-s/pow.md).
