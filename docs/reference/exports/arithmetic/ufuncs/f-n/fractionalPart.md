# fractionalPart

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/division-rounding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/division-rounding.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
fractionalPart(args_0: BigNumber): BigNumber
fractionalPart(args_0: Complex): Complex
fractionalPart(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
fractionalPart(args_0: Fraction): Fraction
fractionalPart(args_0: bigint): bigint
fractionalPart(args_0: number): number
fractionalPart(...args: unknown[]): unknown
```

**See Also:** [`around`](../a-e/around.md) · [`ceilTo`](../a-e/ceilTo.md) · [`divmod`](../a-e/divmod.md) · [`floorTo`](floorTo.md) · [`fmod`](fmod.md) · [`idivide`](idivide.md) · [`integerPart`](integerPart.md) · [`mixedFractionParts`](mixedFractionParts.md)
<!-- END GENERATED -->

Fractional part `x - integerPart(x)`, preserving the sign of `x`.

## Details

- `fractionalPart(x)` returns `x - trunc(x)` for a real number.
- The result carries the sign of `x`; `Complex` inputs apply the rule to both parts.
- Non-finite numbers return `0` for the fractional part of an infinity; `NaN` stays `NaN`.

## Examples

### Basic Examples

```ts
fractionalPart(-2.4); // => -0.3999999999999999
fractionalPart(2.75); // => 0.75
```

### Scope

```ts
fractionalPart([-2.4, 2.75]); // => [-0.3999999999999999, 0.75]
```

### Properties and Relations

```ts
fractionalPart(5n); // => 0n
```

## See Also

[`integerPart`](integerPart.md), [`mixedFractionParts`](mixedFractionParts.md), [`modf`](modf.md), and [`trunc`](../t-v/trunc.md).
