# round

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/rounding-modular.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/rounding-modular.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
round(args_0: BigNumber): BigNumber
round(args_0: BigNumber, args_1: BigNumber): BigNumber
round(args_0: BigNumber, args_1: number): BigNumber
round(args_0: Complex): Complex
round(args_0: Complex, args_1: BigNumber): Complex
round(args_0: Complex, args_1: number): Complex
round(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
round(args_0: Fraction): Fraction
round(args_0: Fraction, args_1: BigNumber): Fraction
round(args_0: Fraction, args_1: number): Fraction
round(args_0: bigint): bigint
round(args_0: bigint, args_1: number | bigint | BigNumber): bigint
round(args_0: number): number
round(args_0: number, args_1: BigNumber): BigNumber
round(args_0: number, args_1: number): number
round(...args: unknown[]): unknown
```

**See Also:** [`ceil`](../a-l/ceil.md) · [`fix`](../a-l/fix.md) · [`floor`](../a-l/floor.md) · [`floorDivide`](../a-l/floorDivide.md) · [`gcd`](../a-l/gcd.md) · [`lcm`](../a-l/lcm.md) · [`mod`](mod.md) · [`norm`](norm.md)
<!-- END GENERATED -->

Round to a decimal count with half-away-from-zero ties.

## Details

- `round(x)` rounds to an integer; `round(x, n)` rounds to `n` decimal places.
- Numbers and `BigNumber`s snap to the active `relTol` and then round a tie away from zero.
- `Fraction` and `Complex` inputs use their own exact or component-wise rounding.
- A `Unit` can be rounded with a valueless target unit; arrays and matrices map element-wise.

## Examples

### Basic Examples

```ts
round(3.22); // => 3
round(3.82); // => 4
```

### Scope

```ts
round([3.2, 3.8, -4.7]); // => [3, 4, -5]
```

### Properties and Relations

```ts
round(Math.PI, 3); // => 3.142
```

## See Also

[`floor`](../a-l/floor.md), [`ceil`](../a-l/ceil.md), [`fix`](../a-l/fix.md), and [`rint`](../../ufuncs/p-s/rint.md).
