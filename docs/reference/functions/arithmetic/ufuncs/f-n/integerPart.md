# integerPart

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/division-rounding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/division-rounding.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
integerPart(args_0: BigNumber): BigNumber
integerPart(args_0: Complex): Complex
integerPart(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
integerPart(args_0: Fraction): Fraction
integerPart(args_0: bigint): bigint
integerPart(args_0: number): number
integerPart(...args: unknown[]): unknown
```

**See Also:** [`around`](../a-e/around.md) · [`ceilTo`](../a-e/ceilTo.md) · [`divmod`](../a-e/divmod.md) · [`floorTo`](floorTo.md) · [`fmod`](fmod.md) · [`fractionalPart`](fractionalPart.md) · [`idivide`](idivide.md) · [`mixedFractionParts`](mixedFractionParts.md)
<!-- END GENERATED -->

Integer part of a value, truncated toward zero.

## Details

- `integerPart(x)` returns the truncation of `x` toward zero.
- `Complex` inputs truncate the real and imaginary parts independently.
- `BigNumber` and `Fraction` inputs keep their type; collections map element-wise.

## Examples

### Basic Examples

```ts
integerPart(-2.4); // => -2
integerPart(2.9); // => 2
```

### Scope

```ts
integerPart([-2.4, 2.9]); // => [-2, 2]
```

### Properties and Relations

```ts
integerPart(new Fraction(7, 3)).toString(); // => '2'
```

## See Also

[`fractionalPart`](fractionalPart.md), [`mixedFractionParts`](mixedFractionParts.md), [`trunc`](../t-v/trunc.md), and [`fix`](../../arith-dispatch/a-l/fix.md).
