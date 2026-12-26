# quotient

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/division-rounding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/division-rounding.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
quotient(args_0: BigNumber, args_1: BigNumber): BigNumber
quotient(args_0: BigNumber, args_1: BigNumber, args_2: BigNumber): BigNumber
quotient(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
quotient(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
quotient(args_0: Fraction, args_1: Fraction): Fraction
quotient(args_0: Fraction, args_1: Fraction, args_2: Fraction): Fraction
quotient(args_0: bigint, args_1: bigint): bigint
quotient(args_0: bigint, args_1: bigint, args_2: bigint): bigint
quotient(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
quotient(args_0: number, args_1: number): number
quotient(args_0: number, args_1: number, args_2: number): number
quotient(...args: unknown[]): unknown
```

**See Also:** [`around`](../a-e/around.md) · [`ceilTo`](../a-e/ceilTo.md) · [`divmod`](../a-e/divmod.md) · [`floorTo`](../f-n/floorTo.md) · [`fmod`](../f-n/fmod.md) · [`fractionalPart`](../f-n/fractionalPart.md) · [`idivide`](../f-n/idivide.md) · [`integerPart`](../f-n/integerPart.md)
<!-- END GENERATED -->

Integer quotient `floor((m - d) / n)` with an optional offset.

## Details

- `quotient(m, n)` returns the floored integer quotient of `m` by `n`.
- `quotient(m, n, d)` subtracts the offset `d` before dividing.
- `bigint` division by zero throws `RangeError`; collections broadcast element-wise.

## Examples

### Basic Examples

```ts
quotient(17, 5); // => 3
quotient(17, 5, 3); // => 2
```

### Scope

```ts
quotient(-17, 5); // => -4
```

### Properties and Relations

```ts
quotient(17n, 5n, 3n); // => 2n
```

## See Also

[`floorDivide`](../../arith-dispatch/a-l/floorDivide.md), [`idivide`](../f-n/idivide.md), [`divmod`](../a-e/divmod.md), and [`gcd`](../../arith-dispatch/a-l/gcd.md).
