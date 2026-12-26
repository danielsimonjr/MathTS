# rem

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/division-rounding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/division-rounding.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
rem(args_0: BigNumber, args_1: BigNumber): BigNumber
rem(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
rem(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
rem(args_0: Fraction, args_1: Fraction): Fraction
rem(args_0: bigint, args_1: bigint): bigint
rem(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
rem(args_0: number, args_1: number): number
rem(...args: unknown[]): unknown
```

**See Also:** [`around`](../a-e/around.md) · [`ceilTo`](../a-e/ceilTo.md) · [`divmod`](../a-e/divmod.md) · [`floorTo`](../f-n/floorTo.md) · [`fmod`](../f-n/fmod.md) · [`fractionalPart`](../f-n/fractionalPart.md) · [`idivide`](../f-n/idivide.md) · [`integerPart`](../f-n/integerPart.md)
<!-- END GENERATED -->

Remainder after division toward zero, with the sign of the dividend.

## Details

- `rem(a, b)` returns `a - trunc(a / b) * b`, the MATLAB `rem` convention.
- The result has the same sign as `a`; a zero remainder is normalized to positive zero for numbers.
- `bigint` division by zero throws `RangeError`; collections broadcast element-wise.

## Examples

### Basic Examples

```ts
rem(7, -3); // => 1
rem(-7, 3); // => -1
```

### Scope

```ts
rem([7, -7], [3, -3]); // => [1, -1]
```

### Properties and Relations

```ts
rem(7n, -3n); // => 1n
```

## See Also

[`fmod`](../f-n/fmod.md), [`mod`](../../arith-dispatch/m-s/mod.md), and [`divmod`](../a-e/divmod.md).
