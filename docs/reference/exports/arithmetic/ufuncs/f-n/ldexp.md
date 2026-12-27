# ldexp

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/float-bits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/float-bits.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
ldexp(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
ldexp(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
ldexp(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
ldexp(args_0: number, args_1: bigint): number
ldexp(args_0: number, args_1: number): number
ldexp(...args: unknown[]): unknown
```

**See Also:** [`copysign`](../a-e/copysign.md) · [`frexp`](frexp.md) · [`modf`](modf.md) · [`nextafter`](nextafter.md) · [`signbit`](../p-s/signbit.md) · [`spacing`](../p-s/spacing.md)
<!-- END GENERATED -->

Multiply a value by an exact power of two: `x * 2^i`.

## Details

- `ldexp(x, i)` scales `x` by `2^i` across normal and subnormal ranges.
- The exponent must be an integer; a non-integer exponent throws `RangeError`.
- Extreme exponents saturate to `Infinity`, zero, or signed zero without premature overflow.

## Examples

### Basic Examples

```ts
ldexp(0.5, 4); // => 8
```

### Scope

```ts
ldexp([1, 2], 3); // => [8, 16]
```

### Properties and Relations

```ts
ldexp(1, -3); // => 0.125
```

## See Also

[`frexp`](frexp.md), [`exp2`](../a-e/exp2.md), and [`pow`](../../arith-dispatch/m-s/pow.md).
