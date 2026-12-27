# around

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/division-rounding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/division-rounding.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
around(args_0: BigNumber): BigNumber
around(args_0: BigNumber, args_1: number): BigNumber
around(args_0: Complex): Complex
around(args_0: Complex, args_1: number): Complex
around(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
around(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
around(args_0: Fraction): Fraction
around(args_0: Fraction, args_1: number): Fraction
around(args_0: bigint): bigint
around(args_0: bigint, args_1: number): bigint
around(args_0: number): number
around(args_0: number, args_1: number): number
around(...args: unknown[]): unknown
```

**See Also:** [`ceilTo`](ceilTo.md) · [`divmod`](divmod.md) · [`floorTo`](../f-n/floorTo.md) · [`fmod`](../f-n/fmod.md) · [`fractionalPart`](../f-n/fractionalPart.md) · [`idivide`](../f-n/idivide.md) · [`integerPart`](../f-n/integerPart.md) · [`mixedFractionParts`](../f-n/mixedFractionParts.md)
<!-- END GENERATED -->

Round to a given number of decimal places with ties to even.

## Details

- `around(x)` rounds to the nearest integer with half-to-even ties.
- `around(x, decimals)` rounds to `decimals` places; negative values round to tens, hundreds, and so on.
- A non-integer `decimals` throws `TypeError`; collections map element-wise.

## Examples

### Basic Examples

```ts
around(3.14159, 2); // => 3.14
around(125, -1); // => 120
```

### Scope

```ts
around([1.5, 2.5]); // => [2, 2]
```

### Properties and Relations

```ts
around(2.5) === rint(2.5); // => true
```

## See Also

[`rint`](../p-s/rint.md), [`round`](../../arith-dispatch/m-s/round.md), [`floor`](../../arith-dispatch/a-l/floor.md), and [`ceil`](../../arith-dispatch/a-l/ceil.md).
