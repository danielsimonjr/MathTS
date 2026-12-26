# fmod

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/division-rounding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/division-rounding.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
fmod(args_0: BigNumber, args_1: BigNumber): BigNumber
fmod(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
fmod(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
fmod(args_0: Fraction, args_1: Fraction): Fraction
fmod(args_0: bigint, args_1: bigint): bigint
fmod(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
fmod(args_0: number, args_1: number): number
fmod(...args: unknown[]): unknown
```

**See Also:** [`around`](../a-e/around.md) · [`ceilTo`](../a-e/ceilTo.md) · [`divmod`](../a-e/divmod.md) · [`floorTo`](floorTo.md) · [`fractionalPart`](fractionalPart.md) · [`idivide`](idivide.md) · [`integerPart`](integerPart.md) · [`mixedFractionParts`](mixedFractionParts.md)
<!-- END GENERATED -->

Remainder of division toward zero, with the sign of the dividend.

## Details

- `fmod(x1, x2)` returns `x1 - trunc(x1 / x2) * x2`, the C/NumPy `fmod` convention.
- The result has the same sign as `x1`.
- `bigint` division by zero throws `RangeError`; `BigNumber` division by zero returns `NaN`.
- Collections broadcast element-wise.

## Examples

### Basic Examples

```ts
fmod(-7, 3); // => -1
fmod(7, -3); // => 1
```

### Scope

```ts
fmod([-7, 7], 3); // => [-1, 1]
```

### Properties and Relations

```ts
fmod(-7n, 3n); // => -1n
```

## See Also

[`rem`](../p-s/rem.md), [`mod`](../../arith-dispatch/m-s/mod.md), [`divmod`](../a-e/divmod.md), and [`quotient`](../p-s/quotient.md).
