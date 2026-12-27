# modf

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/ufuncs/float-bits.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/ufuncs/float-bits.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
modf(args_0: Float64Array<ArrayBufferLike>): [Float64Array<ArrayBufferLike>, Float64Array<ArrayBufferLike>]
modf(args_0: number): [number, number]
modf(...args: unknown[]): [unknown, unknown] | [number, number] | [unknown[], unknown[]] | [Float64Array<ArrayBufferLike>, Float64Array<ArrayBufferLike>]
```

**See Also:** [`copysign`](../a-e/copysign.md) · [`frexp`](frexp.md) · [`ldexp`](ldexp.md) · [`nextafter`](nextafter.md) · [`signbit`](../p-s/signbit.md) · [`spacing`](../p-s/spacing.md)
<!-- END GENERATED -->

Split a float into fractional and integral parts.

## Details

- `modf(x)` returns `[fractional, integral]` in the C/NumPy order.
- Both parts carry the sign of `x`; an integral result preserves signed zero.
- `Float64Array` inputs return two typed arrays; arrays and matrices return two matching containers.

## Examples

### Basic Examples

```ts
modf(2.5); // => [0.5, 2]
modf(-2.5); // => [-0.5, -2]
```

### Scope

```ts
modf([2.5, -2.5]); // => [[0.5, -0.5], [2, -2]]
```

### Properties and Relations

```ts
const [f, i] = modf(3.75);
f + i; // => 3.75
```

## See Also

[`fractionalPart`](fractionalPart.md), [`integerPart`](integerPart.md), and [`mixedFractionParts`](mixedFractionParts.md).
