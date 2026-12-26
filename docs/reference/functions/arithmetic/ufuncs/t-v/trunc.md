# trunc

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/division-rounding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/division-rounding.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
trunc(args_0: BigNumber): BigNumber
trunc(args_0: Complex): Complex
trunc(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
trunc(args_0: Fraction): Fraction
trunc(args_0: bigint): bigint
trunc(args_0: number): number
trunc(...args: unknown[]): unknown
```

**See Also:** [`around`](../a-e/around.md) · [`ceilTo`](../a-e/ceilTo.md) · [`divmod`](../a-e/divmod.md) · [`floorTo`](../f-n/floorTo.md) · [`fmod`](../f-n/fmod.md) · [`fractionalPart`](../f-n/fractionalPart.md) · [`idivide`](../f-n/idivide.md) · [`integerPart`](../f-n/integerPart.md)
<!-- END GENERATED -->

Truncate values toward zero, element-wise.

## Details

- `trunc(x)` removes the fractional part toward zero for a real number.
- `Complex` inputs truncate the real and imaginary parts independently.
- `bigint`, `BigNumber`, `Fraction`, and collection inputs follow the same rule.

## Examples

### Basic Examples

```ts
trunc(3.7); // => 3
trunc(-3.7); // => -3
```

### Scope

```ts
trunc([-3.7, 3.7]); // => [-3, 3]
```

### Properties and Relations

```ts
trunc(new Complex(1.9, -1.9)).toString(); // => '1 - i'
```

## See Also

[`fix`](../../arith-dispatch/a-l/fix.md), [`integerPart`](../f-n/integerPart.md), [`floor`](../../arith-dispatch/a-l/floor.md), and [`ceil`](../../arith-dispatch/a-l/ceil.md).
