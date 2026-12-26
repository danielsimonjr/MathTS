# divmod

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/division-rounding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/division-rounding.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
divmod(args_0: BigNumber, args_1: BigNumber): [BigNumber, BigNumber]
divmod(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): [Float64Array<ArrayBufferLike>, Float64Array<ArrayBufferLike>]
divmod(args_0: Float64Array<ArrayBufferLike>, args_1: number): [Float64Array<ArrayBufferLike>, Float64Array<ArrayBufferLike>]
divmod(args_0: Fraction, args_1: Fraction): [Fraction, Fraction]
divmod(args_0: bigint, args_1: bigint): [bigint, bigint]
divmod(args_0: number, args_1: Float64Array<ArrayBufferLike>): [Float64Array<ArrayBufferLike>, Float64Array<ArrayBufferLike>]
divmod(args_0: number, args_1: number): [number, number]
divmod(...args: unknown[]): [unknown, unknown] | [number, number] | [bigint, bigint] | [BigNumber, BigNumber] | [Float64Array<ArrayBufferLike>, Float64Array<ArrayBufferLike>] | [Fraction, Fraction]
```

**See Also:** [`around`](around.md) · [`ceilTo`](ceilTo.md) · [`floorTo`](../f-n/floorTo.md) · [`fmod`](../f-n/fmod.md) · [`fractionalPart`](../f-n/fractionalPart.md) · [`idivide`](../f-n/idivide.md) · [`integerPart`](../f-n/integerPart.md) · [`mixedFractionParts`](../f-n/mixedFractionParts.md)
<!-- END GENERATED -->

Return the floored quotient and remainder of two values.

## Details

- `divmod(x1, x2)` returns `[q, r]` with `x1 = q * x2 + r`.
- For a nonzero divisor, a nonzero remainder has the sign of `x2`. The quotient rounds toward negative infinity.
- `bigint` and `Fraction` division by zero throws `RangeError`; collections broadcast element-wise.

## Examples

### Basic Examples

```ts
divmod(-7, 2); // => [-4, 1]
divmod(7, -2); // => [-4, -1]
```

### Scope

```ts
divmod([7, -7], 2); // => [[3, -4], [1, 1]]
```

### Properties and Relations

```ts
divmod(-7n, 2n); // => [-4n, 1n]
```

### Applications

```ts
const [week, day] = divmod(-1, 7);
week; // => -1
day; // => 6
7 * week + day; // => -1
```

## See Also

[`quotient`](../p-s/quotient.md), [`floorDivide`](../../arith-dispatch/a-l/floorDivide.md), [`mod`](../../arith-dispatch/m-s/mod.md), and [`fmod`](../f-n/fmod.md).
