# divide

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/multiply-divide-unary.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/multiply-divide-unary.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
divide(args_0: BigNumber, args_1: BigNumber): BigNumber
divide(args_0: BigNumber, args_1: number): BigNumber
divide(args_0: Complex, args_1: Complex): Complex
divide(args_0: Complex, args_1: number): Complex
divide(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
divide(args_0: Fraction, args_1: Fraction): Fraction
divide(args_0: Fraction, args_1: number): Fraction
divide(args_0: bigint, args_1: bigint): Fraction
divide(args_0: bigint, args_1: number): number
divide(args_0: number, args_1: BigNumber): BigNumber
divide(args_0: number, args_1: Complex): Complex
divide(args_0: number, args_1: Fraction): Fraction
divide(args_0: number, args_1: bigint): number
divide(args_0: number, args_1: number): number
divide(...args: unknown[]): unknown
```

**See Also:** [`abs`](abs.md) · [`multiply`](../m-s/multiply.md) · [`sign`](../m-s/sign.md) · [`unaryMinus`](../t-v/unaryMinus.md) · [`unaryPlus`](../t-v/unaryPlus.md)
<!-- END GENERATED -->

Polymorphic division for scalars, matrices, and collections.

## Details

- `divide(a, b)` returns `a / b` for numbers, `Complex`, `Fraction`, `BigNumber`, `Unit`, and `Dual` operands.
- Two `bigint` operands return an exact `Fraction`; a `bigint` mixed with a `number` returns a `number`.
- A collection divided by a collection returns `a * inv(b)`; a collection divided by a scalar maps element-wise.

## Examples

### Basic Examples

```ts
divide(2, 3); // => 0.6666666666666666
```

### Scope

```ts
divide([1, 2], 2); // => [0.5, 1]
```

### Properties and Relations

```ts
divide(3n, 2n).toString(); // => '1.5'
```

## See Also

[`multiply`](../m-s/multiply.md), [`floorDivide`](floorDivide.md), [`inv`](../../../functions/factories/i-l/inv.md), and [`quotient`](../../ufuncs/p-s/quotient.md).
