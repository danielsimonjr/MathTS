# idivide

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/division-rounding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/division-rounding.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
idivide(args_0: BigNumber, args_1: BigNumber): BigNumber
idivide(args_0: BigNumber, args_1: BigNumber, args_2: string): BigNumber
idivide(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
idivide(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>, args_2: string): Float64Array<ArrayBufferLike>
idivide(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
idivide(args_0: Float64Array<ArrayBufferLike>, args_1: number, args_2: string): Float64Array<ArrayBufferLike>
idivide(args_0: Fraction, args_1: Fraction): Fraction
idivide(args_0: Fraction, args_1: Fraction, args_2: string): Fraction
idivide(args_0: bigint, args_1: bigint): bigint
idivide(args_0: bigint, args_1: bigint, args_2: string): bigint
idivide(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
idivide(args_0: number, args_1: Float64Array<ArrayBufferLike>, args_2: string): Float64Array<ArrayBufferLike>
idivide(args_0: number, args_1: number): number
idivide(args_0: number, args_1: number, args_2: string): number
idivide(...args: unknown[]): unknown
```

**See Also:** [`around`](../a-e/around.md) · [`ceilTo`](../a-e/ceilTo.md) · [`divmod`](../a-e/divmod.md) · [`floorTo`](floorTo.md) · [`fmod`](fmod.md) · [`fractionalPart`](fractionalPart.md) · [`integerPart`](integerPart.md) · [`mixedFractionParts`](mixedFractionParts.md)
<!-- END GENERATED -->

Integer division with an explicit rounding mode.

## Details

- `idivide(a, b)` defaults to `'fix'`, rounding toward zero.
- The third argument selects `'fix'`, `'floor'`, `'ceil'`, or `'round'`; `'round'` rounds ties away from zero.
- An invalid mode throws `RangeError`; `bigint` and `Fraction` division by zero throws.

## Examples

### Basic Examples

```ts
idivide(7, 2); // => 3
idivide(7, 2, 'ceil'); // => 4
```

### Scope

```ts
idivide(-7, 2, 'floor'); // => -4
idivide(-7, 2, 'round'); // => -4
idivide(5, 2, 'round'); // => 3
```

### Properties and Relations

```ts
idivide(7n, 2n, 'ceil'); // => 4n
```

## See Also

[`floorDivide`](../../arith-dispatch/a-l/floorDivide.md), [`quotient`](../p-s/quotient.md), [`trunc`](../t-v/trunc.md), and [`round`](../../arith-dispatch/m-s/round.md).
