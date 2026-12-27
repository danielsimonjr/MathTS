# signbit

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/float-bits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/float-bits.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
signbit(args_0: BigNumber): boolean
signbit(args_0: Float64Array<ArrayBufferLike>): boolean[]
signbit(args_0: Fraction): boolean
signbit(args_0: bigint): boolean
signbit(args_0: number): boolean
signbit(...args: unknown[]): unknown
```

**See Also:** [`copysign`](../a-e/copysign.md) · [`frexp`](../f-n/frexp.md) · [`ldexp`](../f-n/ldexp.md) · [`modf`](../f-n/modf.md) · [`nextafter`](../f-n/nextafter.md) · [`spacing`](spacing.md)
<!-- END GENERATED -->

Test the IEEE-754 sign bit of a real value.

## Details

- `signbit(x)` returns `true` when the sign bit is set, including for `-0` and `-Infinity`.
- `bigint`, `BigNumber`, and `Fraction` inputs report whether the value is negative.
- `Float64Array` inputs return a boolean array; nested arrays and matrices return the same shape.

## Examples

### Basic Examples

```ts
signbit(-0); // => true
signbit(0); // => false
```

### Scope

```ts
signbit([0, -1]); // => [false, true]
```

### Properties and Relations

```ts
signbit(-3.5); // => true
```

## See Also

[`copysign`](../a-e/copysign.md), [`realSign`](realSign.md), and [`fabs`](../f-n/fabs.md).
