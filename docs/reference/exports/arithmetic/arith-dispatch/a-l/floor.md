# floor

<!-- BEGIN GENERATED (tools/function-pages/generate-function-pages.mjs) -->

**Package:** [`@danielsimonjr/mathts-arithmetic`](https://www.npmjs.com/package/@danielsimonjr/mathts-arithmetic)

**Source:** [`arithmetic/src/arith-dispatch/rounding-modular.ts`](https://github.com/danielsimonjr/MathTS/blob/main/arithmetic/src/arith-dispatch/rounding-modular.ts)

**Surfaces:** functions export · expression scope

**Usage**

```ts
floor(args_0: BigNumber): BigNumber
floor(args_0: Complex): Complex
floor(args_0: Complex, args_1: BigNumber): Complex
floor(args_0: Complex, args_1: number): Complex
floor(args_0: Float64Array<ArrayBufferLike>): Float64Array<ArrayBufferLike>
floor(args_0: Fraction): Fraction
floor(args_0: bigint): bigint
floor(args_0: bigint, args_1: number | BigNumber): bigint
floor(args_0: number): number
floor(args_0: number, args_1: number): number
floor(...args: unknown[]): unknown
```

**See Also:** [`ceil`](ceil.md) · [`fix`](fix.md) · [`floorDivide`](floorDivide.md) · [`gcd`](gcd.md) · [`lcm`](lcm.md) · [`mod`](../m-s/mod.md) · [`norm`](../m-s/norm.md) · [`round`](../m-s/round.md)
<!-- END GENERATED -->

Round a value toward negative infinity.

## Details

- `floor(x)` returns the largest integer less than or equal to `x`.
- `floor(x, n)` rounds down to `n` decimal places; a `Unit` can be rounded with a valueless target unit.
- Numbers snap to a nearby integer within the active tolerance before rounding, matching mathjs.
- Arrays and matrices map element-wise.

## Examples

### Basic Examples

```ts
floor(3.8); // => 3
floor(-4.2); // => -5
```

### Scope

```ts
floor([3.2, 3.8, -4.7]); // => [3, 3, -5]
```

### Properties and Relations

```ts
floor(3.288, 2); // => 3.28
```

## See Also

[`ceil`](ceil.md), [`fix`](fix.md), [`round`](../m-s/round.md), and [`floorTo`](../../ufuncs/f-n/floorTo.md).
