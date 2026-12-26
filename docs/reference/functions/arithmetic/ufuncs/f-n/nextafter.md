# nextafter

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/float-bits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/float-bits.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
nextafter(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
nextafter(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
nextafter(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
nextafter(args_0: number, args_1: number): number
nextafter(...args: unknown[]): unknown
```

**See Also:** [`copysign`](../a-e/copysign.md) · [`frexp`](frexp.md) · [`ldexp`](ldexp.md) · [`modf`](modf.md) · [`signbit`](../p-s/signbit.md) · [`spacing`](../p-s/spacing.md)
<!-- END GENERATED -->

Return the next representable float after `x1` toward `x2`.

## Details

- `nextafter(x1, x2)` moves one IEEE-754 binary64 value from `x1` toward `x2`.
- Equal operands return `x2`; a zero start returns the smallest subnormal in the direction of `x2`.
- `NaN` operands return `NaN`; collections map element-wise.

## Examples

### Basic Examples

```ts
nextafter(1, 2); // => 1.0000000000000002
nextafter(0, 1); // => 5e-324
```

### Scope

```ts
nextafter([1, 2], 3); // => [1.0000000000000002, 2.0000000000000004]
```

### Properties and Relations

```ts
nextafter(1, 2) - 1 === Number.EPSILON; // => true
```

## See Also

[`spacing`](../p-s/spacing.md), [`ldexp`](ldexp.md), and [`frexp`](frexp.md).
