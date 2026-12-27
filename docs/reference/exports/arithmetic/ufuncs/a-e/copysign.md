# copysign

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/float-bits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/float-bits.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
copysign(args_0: BigNumber, args_1: BigNumber): BigNumber
copysign(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
copysign(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
copysign(args_0: Fraction, args_1: Fraction): Fraction
copysign(args_0: bigint, args_1: bigint): bigint
copysign(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
copysign(args_0: number, args_1: number): number
copysign(...args: unknown[]): unknown
```

**See Also:** [`frexp`](../f-n/frexp.md) · [`ldexp`](../f-n/ldexp.md) · [`modf`](../f-n/modf.md) · [`nextafter`](../f-n/nextafter.md) · [`signbit`](../p-s/signbit.md) · [`spacing`](../p-s/spacing.md)
<!-- END GENERATED -->

Copy the sign of one value onto the magnitude of another.

## Details

- `copysign(x1, x2)` returns a value with the magnitude of `x1` and the sign of `x2`.
- Signed zero is preserved, and `NaN` operands use the raw IEEE-754 sign bit.
- `bigint`, `BigNumber`, `Fraction`, and collection inputs follow the same sign rule.

## Examples

### Basic Examples

```ts
copysign(-3, 2); // => 3
copysign(1, -0); // => -1
```

### Scope

```ts
copysign([-1, 2], -1); // => [-1, -2]
```

### Properties and Relations

```ts
Object.is(copysign(0, -1), -0); // => true
```

## See Also

[`signbit`](../p-s/signbit.md), [`abs`](../../arith-dispatch/a-l/abs.md), and [`realSign`](../p-s/realSign.md).
