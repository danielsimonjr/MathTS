# floorTo

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/division-rounding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/division-rounding.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
floorTo(args_0: BigNumber): BigNumber
floorTo(args_0: BigNumber, args_1: BigNumber): BigNumber
floorTo(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
floorTo(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
floorTo(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
floorTo(args_0: Fraction): Fraction
floorTo(args_0: Fraction, args_1: Fraction): Fraction
floorTo(args_0: number): number
floorTo(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
floorTo(args_0: number, args_1: number): number
floorTo(...args: unknown[]): unknown
```

**See Also:** [`around`](../a-e/around.md) · [`ceilTo`](../a-e/ceilTo.md) · [`divmod`](../a-e/divmod.md) · [`fmod`](fmod.md) · [`fractionalPart`](fractionalPart.md) · [`idivide`](idivide.md) · [`integerPart`](integerPart.md) · [`mixedFractionParts`](mixedFractionParts.md)
<!-- END GENERATED -->

Round a value down to a multiple of a step.

## Details

- `floorTo(x)` rounds down to an integer; `floorTo(x, step)` returns the largest multiple of `step` that is at most `x`.
- A zero step returns `NaN` for numbers.
- `Unit` inputs accept a numeric step or a compatible step unit.

## Examples

### Basic Examples

```ts
floorTo(5.7, 0.5); // => 5.5
floorTo(-5.6, 0.5); // => -6
```

### Scope

```ts
floorTo([1.2, 1.8], 1); // => [1, 1]
```

### Properties and Relations

```ts
floorTo(5.7) === Math.floor(5.7); // => true
```

## See Also

[`ceilTo`](../a-e/ceilTo.md), [`roundTo`](../p-s/roundTo.md), [`truncTo`](../t-v/truncTo.md), and [`floor`](../../arith-dispatch/a-l/floor.md).
