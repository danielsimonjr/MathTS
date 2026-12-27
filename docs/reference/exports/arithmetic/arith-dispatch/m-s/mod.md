# mod

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/rounding-modular.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/rounding-modular.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
mod(args_0: BigNumber, args_1: BigNumber): BigNumber
mod(args_0: Fraction, args_1: Fraction): Fraction
mod(args_0: bigint, args_1: bigint): bigint
mod(args_0: bigint, args_1: number): number | bigint
mod(args_0: number, args_1: bigint): number | bigint
mod(args_0: number, args_1: number): number
mod(...args: unknown[]): unknown
```

**See Also:** [`ceil`](../a-l/ceil.md) · [`fix`](../a-l/fix.md) · [`floor`](../a-l/floor.md) · [`floorDivide`](../a-l/floorDivide.md) · [`gcd`](../a-l/gcd.md) · [`lcm`](../a-l/lcm.md) · [`norm`](norm.md) · [`round`](round.md)
<!-- END GENERATED -->

Floored modulo with the sign of the divisor.

## Details

- `mod(a, b)` returns `a - b * floor(a / b)`, so the result has the sign of `b`.
- A zero divisor returns the dividend, matching mathjs.
- Arrays and matrices apply the rule element-wise without broadcasting; mismatched shapes throw.
- Two compatible `Unit` values give a result in the dividend's unit.

## Examples

### Basic Examples

```ts
mod(8, 3); // => 2
mod(-8, 3); // => 1
```

### Scope

```ts
mod([10, 20], 0); // => [10, 20]
```

### Properties and Relations

```ts
mod(8, -3); // => -1
```

## See Also

[`fmod`](../../ufuncs/f-n/fmod.md), [`rem`](../../ufuncs/p-s/rem.md), [`floorDivide`](../a-l/floorDivide.md), and [`quotient`](../../ufuncs/p-s/quotient.md).
