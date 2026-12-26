# realpow

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/exp-power-real.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/exp-power-real.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
realpow(args_0: BigNumber, args_1: BigNumber): BigNumber
realpow(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
realpow(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
realpow(args_0: Fraction, args_1: Fraction): number
realpow(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
realpow(args_0: number, args_1: number): number
realpow(...args: unknown[]): unknown
```

**See Also:** [`absArg`](../a-e/absArg.md) · [`angle`](../a-e/angle.md) · [`exp2`](../a-e/exp2.md) · [`fabs`](../f-n/fabs.md) · [`floatPower`](../f-n/floatPower.md) · [`hypotElementwise`](../f-n/hypotElementwise.md) · [`i0`](../f-n/i0.md) · [`ln0`](../f-n/ln0.md)
<!-- END GENERATED -->

Real power `x^y` that throws when the result would be complex.

## Details

- `realpow(x, y)` returns `x ** y` when the result is real.
- A negative base with a finite non-integer exponent throws `RangeError`.
- `Fraction` and `BigNumber` inputs follow the same rule; collections broadcast element-wise.

## Examples

### Basic Examples

```ts
realpow(4, 0.5); // => 2
realpow(-2, 3); // => -8
```

### Scope

```ts
realpow([2, -2], 3); // => [8, -8]
```

### Properties and Relations

```ts
realpow(2, 0.5) === Math.SQRT2; // => true
```

## See Also

[`pow`](../../arith-dispatch/m-s/pow.md), [`floatPower`](../f-n/floatPower.md), and [`realsqrt`](realsqrt.md).
