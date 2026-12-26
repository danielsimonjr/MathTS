# floatPower

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/exp-power-real.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/exp-power-real.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
floatPower(args_0: BigNumber, args_1: BigNumber): number
floatPower(args_0: Complex, args_1: Complex): Complex
floatPower(args_0: Complex, args_1: number): Complex
floatPower(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
floatPower(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
floatPower(args_0: Fraction, args_1: Fraction): number
floatPower(args_0: bigint, args_1: bigint): number
floatPower(args_0: number, args_1: Complex): Complex
floatPower(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
floatPower(args_0: number, args_1: number): number
floatPower(...args: unknown[]): unknown
```

**See Also:** [`absArg`](../a-e/absArg.md) · [`angle`](../a-e/angle.md) · [`exp2`](../a-e/exp2.md) · [`fabs`](fabs.md) · [`hypotElementwise`](hypotElementwise.md) · [`i0`](i0.md) · [`ln0`](ln0.md) · [`logaddexp`](logaddexp.md)
<!-- END GENERATED -->

Element-wise IEEE-754 power `x1 ** x2` with broadcasting.

## Details

- `floatPower(x1, x2)` computes `x1 ** x2` in binary64 for real inputs.
- A real negative base with a non-integer exponent returns `NaN` rather than promoting to `Complex`.
- `Complex` arguments use complex exponentiation; collections broadcast element-wise.

## Examples

### Basic Examples

```ts
floatPower(2, 10); // => 1024
floatPower(-2, 0.5); // => NaN
```

### Scope

```ts
floatPower([2, 3], [2, 3]); // => [4, 27]
```

### Properties and Relations

```ts
floatPower(2, -1); // => 0.5
```

## See Also

[`pow`](../../arith-dispatch/m-s/pow.md), [`realpow`](../p-s/realpow.md), and [`floatPower`](floatPower.md).
