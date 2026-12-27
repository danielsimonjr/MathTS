# logaddexp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/exp-power-real.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/exp-power-real.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
logaddexp(args_0: BigNumber, args_1: BigNumber): BigNumber
logaddexp(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
logaddexp(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
logaddexp(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
logaddexp(args_0: number, args_1: number): number
logaddexp(...args: unknown[]): unknown
```

**See Also:** [`absArg`](../a-e/absArg.md) · [`angle`](../a-e/angle.md) · [`exp2`](../a-e/exp2.md) · [`fabs`](fabs.md) · [`floatPower`](floatPower.md) · [`hypotElementwise`](hypotElementwise.md) · [`i0`](i0.md) · [`ln0`](ln0.md)
<!-- END GENERATED -->

Compute `ln(exp(x1) + exp(x2))` without overflow or underflow.

## Details

- `logaddexp(x1, x2)` uses the stable form `max + log1p(exp(min - max))`, so large finite inputs do not overflow.
- Equal finite inputs return `x + ln(2)`; equal infinite inputs return the input.
- `BigNumber` and collection inputs use the same algorithm element-wise with broadcasting.

## Examples

### Basic Examples

```ts
logaddexp(0, 0); // => 0.6931471805599453
logaddexp(1, 2); // => 2.313261687518223
```

### Scope

```ts
logaddexp([0, 1], [0, 1]); // => [0.6931471805599453, 1.6931471805599454]
```

### Properties and Relations

```ts
logaddexp(1000, 1000) === 1000 + Math.LN2; // => true
```

## See Also

[`logaddexp2`](logaddexp2.md), [`exp`](../../arith-dispatch/a-l/exp.md), and [`log1p`](../../arith-dispatch/a-l/log1p.md).
