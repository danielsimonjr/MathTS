# floorDivide

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/rounding-modular.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/rounding-modular.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
floorDivide(args_0: BigNumber, args_1: BigNumber): BigNumber
floorDivide(args_0: Float64Array<ArrayBufferLike>, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
floorDivide(args_0: Float64Array<ArrayBufferLike>, args_1: number): Float64Array<ArrayBufferLike>
floorDivide(args_0: Fraction, args_1: Fraction): Fraction
floorDivide(args_0: bigint, args_1: bigint): bigint
floorDivide(args_0: bigint, args_1: number): number | bigint
floorDivide(args_0: number, args_1: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
floorDivide(args_0: number, args_1: bigint): number | bigint
floorDivide(args_0: number, args_1: number): number
floorDivide(...args: unknown[]): unknown
```

**See Also:** [`ceil`](ceil.md) · [`fix`](fix.md) · [`floor`](floor.md) · [`gcd`](gcd.md) · [`lcm`](lcm.md) · [`mod`](../m-s/mod.md) · [`norm`](../m-s/norm.md) · [`round`](../m-s/round.md)
<!-- END GENERATED -->

Floored integer division.

## Details

- `floorDivide(a, b)` returns the largest integer `q` with `q * b <= a` for `b > 0`.
- The identity `a = floorDivide(a, b) * b + mod(a, b)` holds with the floored `mod`.
- A zero divisor gives `RangeError` for `bigint` and `Infinity`/`NaN` for numbers.
- Collections broadcast element-wise.

## Examples

### Basic Examples

```ts
floorDivide(7, 2); // => 3
floorDivide(-7, 2); // => -4
```

### Scope

```ts
floorDivide([7, -7], 2); // => [3, -4]
```

### Properties and Relations

```ts
floorDivide(7n, 2n); // => 3n
```

## See Also

[`idivide`](../../ufuncs/f-n/idivide.md), [`mod`](../m-s/mod.md), [`quotient`](../../ufuncs/p-s/quotient.md), and [`divide`](divide.md).
