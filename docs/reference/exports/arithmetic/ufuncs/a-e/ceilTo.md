# ceilTo

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/division-rounding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/division-rounding.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ceilTo(args_0: BigNumber): BigNumber
ceilTo(args_0: BigNumber, args_1: BigNumber): BigNumber
ceilTo(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
ceilTo(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
ceilTo(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
ceilTo(args_0: Fraction): Fraction
ceilTo(args_0: Fraction, args_1: Fraction): Fraction
ceilTo(args_0: number): number
ceilTo(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
ceilTo(args_0: number, args_1: number): number
ceilTo(...args: unknown[]): unknown
```

**See Also:** [`around`](around.md) · [`divmod`](divmod.md) · [`floorTo`](../f-n/floorTo.md) · [`fmod`](../f-n/fmod.md) · [`fractionalPart`](../f-n/fractionalPart.md) · [`idivide`](../f-n/idivide.md) · [`integerPart`](../f-n/integerPart.md) · [`mixedFractionParts`](../f-n/mixedFractionParts.md)
<!-- END GENERATED -->

Round a value up to a multiple of a step.

## Details

- `ceilTo(x)` rounds up to an integer; `ceilTo(x, step)` returns the smallest multiple of `step` that is at least `x`.
- A zero step returns `NaN` for numbers.
- `Unit` inputs accept a numeric step or a compatible step unit.

## Examples

### Basic Examples

```ts
ceilTo(5.6, 0.5); // => 6
```

### Scope

```ts
ceilTo([1.2, 1.8], 1); // => [2, 2]
```

### Properties and Relations

```ts
ceilTo(5.2) === Math.ceil(5.2); // => true
```

## See Also

[`floorTo`](../f-n/floorTo.md), [`roundTo`](../p-s/roundTo.md), [`truncTo`](../t-v/truncTo.md), and [`ceil`](../../arith-dispatch/a-l/ceil.md).
