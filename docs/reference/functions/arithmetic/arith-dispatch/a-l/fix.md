# fix

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/rounding-modular.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/rounding-modular.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
fix(args_0: BigNumber): BigNumber
fix(args_0: Complex): Complex
fix(args_0: Complex, args_1: BigNumber): Complex
fix(args_0: Complex, args_1: number): Complex
fix(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
fix(args_0: Fraction): Fraction
fix(args_0: bigint): bigint
fix(args_0: bigint, args_1: number | BigNumber): bigint
fix(args_0: number): number
fix(args_0: number, args_1: number): number
fix(...args: unknown[]): unknown
```

**See Also:** [`ceil`](ceil.md) · [`floor`](floor.md) · [`floorDivide`](floorDivide.md) · [`gcd`](gcd.md) · [`lcm`](lcm.md) · [`mod`](../m-s/mod.md) · [`norm`](../m-s/norm.md) · [`round`](../m-s/round.md)
<!-- END GENERATED -->

Round a value toward zero.

## Details

- `fix(x)` returns the integer part of `x`, rounding toward zero.
- `fix(x, n)` rounds toward zero to `n` decimal places; a `Unit` can be rounded with a valueless target unit.
- Arrays and matrices map element-wise.

## Examples

### Basic Examples

```ts
fix(3.8); // => 3
fix(-4.7); // => -4
```

### Scope

```ts
fix([-3.7, 3.7]); // => [-3, 3]
```

### Properties and Relations

```ts
fix(3.212, 2); // => 3.21
```

## See Also

[`floor`](floor.md), [`ceil`](ceil.md), [`round`](../m-s/round.md), and [`trunc`](../../ufuncs/t-v/trunc.md).
