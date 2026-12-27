# roundTo

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/division-rounding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/division-rounding.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
roundTo(args_0: BigNumber): BigNumber
roundTo(args_0: BigNumber, args_1: BigNumber): BigNumber
roundTo(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
roundTo(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
roundTo(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
roundTo(args_0: Fraction): Fraction
roundTo(args_0: Fraction, args_1: Fraction): Fraction
roundTo(args_0: number): number
roundTo(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
roundTo(args_0: number, args_1: number): number
roundTo(...args: unknown[]): unknown
```

**See Also:** [`around`](../a-e/around.md) · [`ceilTo`](../a-e/ceilTo.md) · [`divmod`](../a-e/divmod.md) · [`floorTo`](../f-n/floorTo.md) · [`fmod`](../f-n/fmod.md) · [`fractionalPart`](../f-n/fractionalPart.md) · [`idivide`](../f-n/idivide.md) · [`integerPart`](../f-n/integerPart.md)
<!-- END GENERATED -->

Round a value to the nearest multiple of a step.

## Details

- `roundTo(x)` rounds to the nearest integer; `roundTo(x, step)` rounds to the nearest multiple of `step`.
- Ties round away from zero; a zero step returns `NaN` for numbers.
- `Unit` inputs accept a numeric step or a compatible step unit.

## Examples

### Basic Examples

```ts
roundTo(5.7); // => 6
roundTo(5.7, 0.5); // => 5.5
```

### Scope

```ts
roundTo([1.2, 1.8], 1); // => [1, 2]
```

### Properties and Relations

```ts
roundTo(-5.7, 0.5); // => -5.5
```

## See Also

[`floorTo`](../f-n/floorTo.md), [`ceilTo`](../a-e/ceilTo.md), [`truncTo`](../t-v/truncTo.md), and [`round`](../../arith-dispatch/m-s/round.md).
