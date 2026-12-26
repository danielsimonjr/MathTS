# truncTo

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/division-rounding.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/division-rounding.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
truncTo(args_0: BigNumber): BigNumber
truncTo(args_0: BigNumber, args_1: BigNumber): BigNumber
truncTo(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
truncTo(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
truncTo(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
truncTo(args_0: Fraction): Fraction
truncTo(args_0: Fraction, args_1: Fraction): Fraction
truncTo(args_0: number): number
truncTo(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
truncTo(args_0: number, args_1: number): number
truncTo(...args: unknown[]): unknown
```

**See Also:** [`around`](../a-e/around.md) · [`ceilTo`](../a-e/ceilTo.md) · [`divmod`](../a-e/divmod.md) · [`floorTo`](../f-n/floorTo.md) · [`fmod`](../f-n/fmod.md) · [`fractionalPart`](../f-n/fractionalPart.md) · [`idivide`](../f-n/idivide.md) · [`integerPart`](../f-n/integerPart.md)
<!-- END GENERATED -->

Truncate a value toward zero to a multiple of a step.

## Details

- `truncTo(x)` truncates toward zero to an integer; `truncTo(x, step)` truncates to a multiple of `step`.
- A zero step returns `NaN` for numbers.
- `Unit` inputs accept a numeric step or a compatible step unit.

## Examples

### Basic Examples

```ts
truncTo(-5.7, 0.5); // => -5.5
```

### Scope

```ts
truncTo([-1.8, 1.8], 1); // => [-1, 1]
```

### Properties and Relations

```ts
truncTo(5.7) === Math.trunc(5.7); // => true
```

## See Also

[`roundTo`](../p-s/roundTo.md), [`floorTo`](../f-n/floorTo.md), [`ceilTo`](../a-e/ceilTo.md), and [`fix`](../../arith-dispatch/a-l/fix.md).
